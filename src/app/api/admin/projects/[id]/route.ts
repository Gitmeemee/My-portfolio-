import { requireAdmin } from '@/lib/auth';
import { activity, changeData, verifyMedia } from '@/lib/repository';
import { projectSchema } from '@/lib/validation';
import { failure, HttpError, json, readJson, sameOrigin } from '@/lib/http';
import { prepareProjectOrganization, ProjectOrganizationError } from '@/lib/project-organization';
type Context = { params: Promise<{ id: string }> };
export async function PATCH(request: Request, context: Context) {
  try {
    sameOrigin(request); await requireAdmin(request); const { id } = await context.params;
    const project = projectSchema.parse(await readJson(request));
    if (project.id !== id) throw new HttpError(400, 'The project ID does not match.');
    await verifyMedia(project.video, 'video'); await verifyMedia(project.image, 'image'); await verifyMedia(project.thumbnail, 'thumbnail');
    await changeData(data => {
      const existing = data.projects.find(p => p.id === id);
      if (!existing) throw new HttpError(404, 'This project was not found.');
      if (data.projects.some(p => p.id !== id && p.slug === project.slug)) throw new HttpError(409, 'Another project uses this address.');
      let organized;
      try { organized = prepareProjectOrganization(project, existing, data.projects); }
      catch (error) { if (error instanceof ProjectOrganizationError) throw new HttpError(400, error.message); throw error; }
      const updated = { ...organized, createdAt: existing.createdAt, updatedAt: new Date().toISOString() };
      return activity({ ...data, projects: data.projects.map(p => p.id === id ? updated : p), profile: { ...data.profile, showreelProjectId: (!project.published || !project.video) && data.profile.showreelProjectId === id ? null : data.profile.showreelProjectId } }, `${project.published ? 'Published' : 'Saved draft'}: ${project.title}`);
    });
    return json({ ok: true });
  } catch (error) { return failure(error); }
}
export async function DELETE(request: Request, context: Context) {
  try {
    sameOrigin(request); await requireAdmin(request); const { id } = await context.params;
    await changeData(data => {
      const project = data.projects.find(p => p.id === id);
      if (!project) throw new HttpError(404, 'This project was not found.');
      return activity({ ...data, projects: data.projects.filter(p => p.id !== id), profile: { ...data.profile, showreelProjectId: data.profile.showreelProjectId === id ? null : data.profile.showreelProjectId } }, `Removed ${project.title}`);
    });
    return json({ ok: true });
  } catch (error) { return failure(error); }
}
