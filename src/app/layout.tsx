import type { Metadata } from 'next';
import { siteUrl } from '@/lib/site-url';
import { getPublicData } from '@/lib/repository';
import './globals.css';

function concise(value: string, limit: number) {
  const text = value.replace(/\s+/g, ' ').trim();
  return text.length > limit ? `${text.slice(0, limit - 1).trimEnd()}…` : text;
}

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = await getPublicData();
  const name = concise(profile.name, 100) || 'Creative portfolio';
  const role = concise(profile.title, 160);
  const title = concise([name, role].filter(Boolean).join(' | '), 160);
  const description = concise(profile.intro, 180) || `Explore the creative portfolio of ${name}.`;
  const siteName = `${name} — Creative Portfolio`;
  return {
    metadataBase: siteUrl(), title, description,
    applicationName: siteName,
    authors: [{ name }], creator: name,
    icons: { icon: '/favicon.svg' },
    openGraph: { type: 'website', locale: 'en_NG', siteName, title, description },
    twitter: { card: 'summary_large_image', title, description },
    robots: { index: true, follow: true }
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
