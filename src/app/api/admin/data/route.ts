import { requireAdmin } from '@/lib/auth';
import { getAdminData } from '@/lib/repository';
import { failure, json } from '@/lib/http';
export async function GET(request: Request) {
  try { await requireAdmin(request); return json(await getAdminData()); } catch (error) { return failure(error); }
}
