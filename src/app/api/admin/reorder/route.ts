import { requireAdmin } from '@/lib/auth';
import { activity, changeData } from '@/lib/repository';
import { failure, HttpError, json, readJson, sameOrigin } from '@/lib/http';
export async function POST(request: Request) {
  try {
    sameOrigin(request); await requireAdmin(request); const { ids } = await readJson(request);
    if (!Array.isArray(ids) || ids.length > 150 || ids.some(i => typeof i !== 'string')) throw new HttpError(400, 'Invalid project order.');
    await changeData(data => {
      if (ids.length !== data.projects.length || new Set(ids).size !== ids.length || data.projects.some(p => !ids.includes(p.id))) throw new HttpError(400, 'Refresh your projects and try again.');
      return activity({ ...data, projects: data.projects.map(p => ({ ...p, order: ids.indexOf(p.id) })) }, 'Updated project order');
    });
    return json({ ok: true });
  } catch (error) { return failure(error); }
}
