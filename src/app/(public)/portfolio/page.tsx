import { getPublicData } from '@/lib/repository';
import { ProjectGallery } from '@/components/public/ProjectGallery';
import { getSiteContent } from '@/lib/site-content';
export async function generateMetadata() {
  const { profile } = await getPublicData();
  return { title: `Portfolio | ${profile.name}` };
}
export default async function PortfolioPage() {
  const { profile, projects } = await getPublicData();
  const { portfolio } = getSiteContent(profile);
  return <main id="main-content"><section className="public-shell page-intro"><p className="eyebrow">{portfolio.eyebrow}</p><h1>{portfolio.heading}</h1><p className="page-deck">{portfolio.description}</p></section><section className="public-shell portfolio-content"><ProjectGallery projects={projects} content={portfolio} name={profile.name}/></section></main>;
}
