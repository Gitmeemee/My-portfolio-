import type { MetadataRoute } from 'next';
import { getPublicData } from '@/lib/repository';
import { siteUrl } from '@/lib/site-url';
export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl().toString().replace(/\/$/, '');
  const { projects } = await getPublicData();
  const pages: MetadataRoute.Sitemap = ['', '/about', '/portfolio', '/expertise', '/contact'].map(path => ({ url: `${base}${path}`, changeFrequency: 'monthly', priority: path === '' ? 1 : 0.7 }));
  return [...pages, ...projects.map(project => ({ url: `${base}/portfolio/${project.slug}`, lastModified: project.updatedAt, changeFrequency: 'monthly' as const, priority: 0.8 }))];
}
