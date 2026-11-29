import { getPublicData } from '@/lib/repository';
import { failure, json } from '@/lib/http';
export const dynamic = 'force-dynamic';
export async function GET() {
  try { return json(await getPublicData()); } catch (error) { return failure(error); }
}
