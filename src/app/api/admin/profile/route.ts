import { requireAdmin } from '@/lib/auth';
import { activity, changeData, verifyMedia } from '@/lib/repository';
import { profileSchema } from '@/lib/validation';
import { failure, HttpError, json, readJson, sameOrigin } from '@/lib/http';
export async function PUT(request: Request) {
  try {
    sameOrigin(request); await requireAdmin(request); const profile = profileSchema.parse(await readJson(request));
    await verifyMedia(profile.photo, 'photo'); await verifyMedia(profile.cv, 'cv');
    await changeData(data => {
      if (profile.showreelProjectId && !data.projects.some(p => p.id === profile.showreelProjectId && p.published && p.video)) throw new HttpError(400, 'Choose a published video for the showreel.');
      return activity({ ...data, profile }, 'Updated professional profile');
    });
    return json({ ok: true });
  } catch (error) { return failure(error); }
}
