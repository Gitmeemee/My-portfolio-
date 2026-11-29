import type { Metadata } from 'next';
import { siteUrl } from '@/lib/site-url';
import './globals.css';

const description = 'Explore the creative portfolio of Utibe Paul, an AI Creative Producer and Filmmaker specialising in cinematic storytelling, commercial advertising, AI video production and professional video editing.';
export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: 'Utibe Paul | AI Creative Producer & Filmmaker',
  description,
  applicationName: 'Utibe Paul — Creative Portfolio',
  authors: [{ name: 'Utibe Paul' }],
  creator: 'Utibe Paul',
  icons: { icon: '/favicon.svg' },
  openGraph: {
    type: 'website', locale: 'en_NG', siteName: 'Utibe Paul — Creative Portfolio',
    title: 'Utibe Paul | AI Creative Producer & Filmmaker', description
  },
  twitter: { card: 'summary_large_image', title: 'Utibe Paul | AI Creative Producer & Filmmaker', description },
  robots: { index: true, follow: true }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
