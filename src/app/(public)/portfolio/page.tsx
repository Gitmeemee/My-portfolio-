import { getPublicData } from '@/lib/repository';
import { ProjectGallery } from '@/components/public/ProjectGallery';
export const metadata = { title: 'Portfolio | Utibe Paul' };
export default async function PortfolioPage() {
  const { projects } = await getPublicData();
  return <main id="main-content"><section className="public-shell page-intro"><p className="eyebrow">The portfolio</p><h1>Stories made visual.</h1><p className="page-deck">AI video, commercial storytelling and cinematic work.<br/>Explore the projects, the process and the final picture.</p></section><section className="public-shell portfolio-content"><ProjectGallery projects={projects}/></section></main>;
}
