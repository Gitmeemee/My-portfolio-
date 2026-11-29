'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Play } from 'lucide-react';
import { categories, type Project } from '@/lib/types';

export function ProjectCards({ projects }: { projects: Project[] }) {
  return <div className="project-grid">{projects.map(project => <article className="project-card" key={project.id}>
    <Link href={`/portfolio/${project.slug}`} className={`project-art ${!project.thumbnail ? 'project-art-typographic' : ''}`} aria-label={`View ${project.title}`}>
      {project.thumbnail ? <img src={project.thumbnail.url} alt="" loading="lazy"/> : <span className="project-art-title">{project.title}</span>}
      <span className="project-play"><Play size={18} fill="currentColor"/><span>Watch project</span></span>
    </Link>
    <div className="project-meta"><span>{project.category}</span>{project.date && <span>{project.date.slice(0,4)}</span>}</div>
    <h3><Link href={`/portfolio/${project.slug}`}>{project.title}</Link></h3>
    {project.description && <p>{project.description}</p>}
  </article>)}</div>;
}
export function ProjectGallery({ projects }: { projects: Project[] }) {
  const [category, setCategory] = useState('All Projects');
  const visible = category === 'All Projects' ? projects : projects.filter(project => project.category === category);
  return <>
    <div className="portfolio-filters" role="group" aria-label="Filter projects by category">{['All Projects', ...categories].map(item => <button key={item} type="button" className={category === item ? 'active' : ''} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}</div>
    <div aria-live="polite" className="sr-only">{visible.length} {visible.length === 1 ? 'project' : 'projects'} shown</div>
    {visible.length ? <ProjectCards projects={visible}/> : <div className="work-empty"><span className="eyebrow">Selected work</span><h2>{projects.length ? 'More work to come.' : 'Good work deserves a proper introduction.'}</h2><p>{projects.length ? 'There are no published projects in this category yet. Browse all projects or get in touch to discuss your brief.' : 'Projects are being prepared for this portfolio. For work samples or a conversation about your next production, please get in touch.'}</p><Link href="/contact" className="text-link">Contact Utibe</Link></div>}
  </>;
}
