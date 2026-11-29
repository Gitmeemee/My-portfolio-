import { SiteHeader } from '@/components/public/SiteHeader';
import { SiteFooter } from '@/components/public/SiteFooter';
import { getPublicData } from '@/lib/repository';

export const dynamic = 'force-dynamic';
export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await getPublicData();
  return <div className="public-site"><a className="skip-link" href="#main-content">Skip to content</a><SiteHeader name={profile.name}/>{children}<SiteFooter profile={profile}/></div>;
}
