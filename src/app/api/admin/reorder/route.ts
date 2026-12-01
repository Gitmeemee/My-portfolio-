import { requireAdmin } from '@/lib/auth';
import { activity, changeData } from '@/lib/repository';
import { failure, HttpError, json, readJson, sameOrigin } from '@/lib/http';
import { projectReorderSchema } from '@/lib/validation';
import { applyProjectOrder, ProjectOrganizationError } from '@/lib/project-organization';
export async function POST(request: Request) {
  try {
    sameOrigin(request); await requireAdmin(request);
    const { ids, category } = projectReorderSchema.parse(await readJson(request));
    await changeData(data => {
      try {
        return activity({ ...data, projects: applyProjectOrder(data.projects, ids, category) }, category ? `Updated project order in ${category}` : 'Updated project order');
      } catch (error) { if (error instanceof ProjectOrganizationError) throw new HttpError(400, error.message); throw error; }
    });
    return json({ ok: true });
  } catch (error) { return failure(error); }
}
