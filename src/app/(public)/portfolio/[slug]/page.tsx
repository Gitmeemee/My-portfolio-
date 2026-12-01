import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPublicData } from '@/lib/repository';
import { MediaPlayer } from '@/components/public/MediaPlayer';
import { getProjectCategories } from '@/lib/project-organization';
export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { projects } = await getPublicData();
  const project = projects.find(item => item.slug === slug);
  if (!project || (!project.video && !project.image)) notFound();
  return <main id="main-content">
    <section className="public-shell project-heading"><Link href="/portfolio" className="text-link">All projects</Link><p className="eyebrow project-categories">{getProjectCategories(project).join(' · ')}</p><h1>{project.title}</h1>{project.description && <p className="page-deck">{project.description}</p>}</section>
    <section className="public-shell project-detail">
      {project.video && <MediaPlayer media={project.video} title={project.title} poster={project.thumbnail?.url || project.image?.url}/>}
      {project.image && <figure className="project-image-view"><a href={project.image.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${project.title} image at full size`}><img src={project.image.url} alt={project.title}/></a><figcaption><a href={project.image.url} target="_blank" rel="noopener noreferrer" className="text-link">Open full-size image</a></figcaption></figure>}
      <dl className="project-facts">{project.client && <div><dt>Client / brand</dt><dd>{project.client}</dd></div>}{project.date && <div><dt>Project date</dt><dd>{project.date}</dd></div>}{project.tools.length > 0 && <div><dt>Tools</dt><dd>{project.tools.join(', ')}</dd></div>}{project.credits && <div><dt>Credits</dt><dd>{project.credits}</dd></div>}</dl>
    </section>
  </main>;
}
