import { requireAdmin } from '@/lib/auth';
import { activity, changeData, verifyMedia } from '@/lib/repository';
import { projectSchema } from '@/lib/validation';
import { failure, HttpError, json, readJson, sameOrigin } from '@/lib/http';
export async function POST(request: Request) {
  try {
    sameOrigin(request); await requireAdmin(request);
    const project = projectSchema.parse(await readJson(request));
    await verifyMedia(project.video, 'video'); await verifyMedia(project.image, 'image'); await verifyMedia(project.thumbnail, 'thumbnail');
    await changeData(data => {
      if (data.projects.length >= 150) throw new HttpError(400, 'This installation currently supports up to 150 projects.');
      if (data.projects.some(p => p.id === project.id || p.slug === project.slug)) throw new HttpError(409, 'A project with this address already exists.');
      const at = new Date().toISOString();
      return activity({ ...data, projects: [...data.projects, { ...project, order: data.projects.length, createdAt: at, updatedAt: at }] }, `Created ${project.title}`);
    });
    return json({ ok: true }, 201);
  } catch (error) { return failure(error); }
}
