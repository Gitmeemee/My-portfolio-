function parseSiteUrl(value: string | undefined): URL | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    return ['http:', 'https:'].includes(url.protocol) && url.hostname && !url.username && !url.password ? url : null;
  } catch { return null; }
}

export function siteUrl(): URL {
  const explicit = parseSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
  if (explicit) return explicit;
  const deploymentHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  const deployment = deploymentHost ? parseSiteUrl(`https://${deploymentHost}`) : null;
  return deployment || new URL('http://localhost:3000');
}
