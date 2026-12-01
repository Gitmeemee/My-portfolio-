'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Play } from 'lucide-react';
import { categories, type Category, type Project } from '@/lib/types';
import { getProjectCategories, orderedProjects } from '@/lib/project-organization';
import type { SiteContent } from '@/lib/site-content';

export function ProjectCards({ projects }: { projects: Project[] }) {
  return <div className="project-grid">{projects.map(project => {
    const cover = project.thumbnail || project.image;
    return <article className="project-card" key={project.id}>
      <Link href={`/portfolio/${project.slug}`} className={`project-art ${!cover ? 'project-art-typographic' : ''}`} aria-label={`View ${project.title}`}>
        {cover ? <img src={cover.url} alt="" loading="lazy"/> : <span className="project-art-title">{project.title}</span>}
        <span className="project-play">{project.video && <Play size={18} fill="currentColor"/>}<span>{project.video ? 'Watch project' : 'View project'}</span></span>
      </Link>
      <div className="project-meta"><span className="project-categories">{getProjectCategories(project).join(' · ')}</span>{project.date && <span className="project-year">{project.date.slice(0,4)}</span>}</div>
      <h3><Link href={`/portfolio/${project.slug}`}>{project.title}</Link></h3>
      {project.description && <p>{project.description}</p>}
    </article>;
  })}</div>;
}
export function ProjectGallery({ projects, content, name }: { projects: Project[]; content: SiteContent['portfolio']; name: string }) {
  const [category, setCategory] = useState<Category | 'All Projects'>('All Projects');
  const visible = orderedProjects(projects, category === 'All Projects' ? undefined : category);
  return <>
    <div className="portfolio-filters" role="group" aria-label="Filter projects by category">{(['All Projects', ...categories] as const).map(item => <button key={item} type="button" className={category === item ? 'active' : ''} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}</div>
    <div aria-live="polite" className="sr-only">{visible.length} {visible.length === 1 ? 'project' : 'projects'} shown</div>
    {visible.length ? <ProjectCards projects={visible}/> : <div className="work-empty"><span className="eyebrow">{content.emptyEyebrow}</span><h2>{projects.length ? content.emptyCategoryHeading : content.emptyHeading}</h2><p>{projects.length ? content.emptyCategoryDescription : content.emptyDescription}</p><Link href="/contact" className="text-link">Contact {name}</Link></div>}
  </>;
}
