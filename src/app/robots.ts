import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site-url';
export default function robots(): MetadataRoute.Robots {
  const base = siteUrl().toString().replace(/\/$/, '');
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/admin/', '/api/'] }], sitemap: `${base}/sitemap.xml` };
}
