import Link from 'next/link';
import { getPublicData } from '@/lib/repository';
import { ProjectCards } from '@/components/public/ProjectGallery';
import { MediaPlayer } from '@/components/public/MediaPlayer';

export default async function HomePage() {
  const { profile, projects } = await getPublicData();
  const selected = projects.filter(p => p.featured).slice(0,4);
  const reel = projects.find(p => p.id === profile.showreelProjectId && p.video);
  const work = selected.length ? selected : projects.slice(0,4);
  return <main id="main-content">
    <section className="public-shell hero">
      <div className="hero-copy"><p className="eyebrow">{profile.title}</p><h1>{profile.headline}</h1><p className="hero-intro">{profile.intro}</p><div className="hero-actions"><Link href="/portfolio" className="button primary">View my work</Link><Link href="/contact" className="button secondary">Let’s work together</Link>{profile.cv && <a href={profile.cv.url} className="text-link" download>Download CV</a>}</div></div>
      <div className="hero-composition" aria-label="Story, image, sound — the elements of creative production">
        <div className="composition-label"><span>UTIBE PAUL</span><span>CREATIVE PRODUCTION</span></div>
        <div className="composition-words"><span>STORY.</span><span className="blue-word">IMAGE.</span><span>SOUND.</span></div>
        <div className="composition-line"/><p>From the first idea<br/>to the final frame.</p>
        <div className="composition-bottom"><span>CONCEPT · PRODUCTION · POST</span><span>ABUJA / WORLDWIDE</span></div>
      </div>
    </section>
    <div className="public-shell hero-baseline"><span>{profile.location}</span><span>AI video production · Advertising · Filmmaking</span>{profile.available && <span className="availability"><i aria-hidden="true"/>Open to creative opportunities</span>}</div>
    {reel?.video && <section className="public-shell public-section showreel-section"><div className="section-heading"><div><p className="eyebrow">A closer look</p><h2>Featured showreel.</h2></div><Link href={`/portfolio/${reel.slug}`} className="text-link">About this project</Link></div><MediaPlayer media={reel.video} title={reel.title} poster={reel.thumbnail?.url}/></section>}
    <section className="public-shell public-section home-work"><div className="section-heading"><div><p className="eyebrow">The portfolio</p><h2>Selected work.</h2></div><Link href="/portfolio" className="text-link">Explore portfolio</Link></div>{work.length ? <ProjectCards projects={work}/> : <div className="home-work-note"><p>Every project starts with a story worth telling.</p><div><p>My portfolio brings together AI video production, commercial work and cinematic storytelling. Project films will be added here as they are published.</p><Link className="text-link" href="/contact">Request work samples</Link></div></div>}</section>
    <section className="home-about"><div className="public-shell home-about-inner"><p className="eyebrow">The creative approach</p><div><h2>Story first.<br/>Every detail considered.</h2><p>I bring concept development, scriptwriting, visual production and editing into one creative process. The goal is clear: work that communicates an idea and holds an audience’s attention.</p><Link className="text-link" href="/about">Meet {profile.name}</Link></div></div></section>
    <section className="public-shell public-section"><div className="section-heading"><div><p className="eyebrow">What I do</p><h2>From concept to delivery.</h2></div><Link href="/expertise" className="text-link">Explore expertise</Link></div><div className="service-list">{[
      ['AI video production', 'Realistic visual generation, character consistency and carefully planned sequences.'],
      ['Commercial storytelling', 'Concepts and scripts that translate a brand’s message into engaging visual content.'],
      ['Filmmaking & post-production', 'Narrative development, visual continuity and editing that brings the story together.']
    ].map(([title,description]) => <div className="service-row" key={title}><h3>{title}</h3><p>{description}</p></div>)}</div></section>
  </main>;
}
