import Link from 'next/link';
import { getPublicData } from '@/lib/repository';
import { ProjectCards } from '@/components/public/ProjectGallery';
import { MediaPlayer } from '@/components/public/MediaPlayer';
import { getSiteContent } from '@/lib/site-content';
import type { CSSProperties } from 'react';

export async function generateMetadata() {
  const { profile } = await getPublicData();
  return { title: `${profile.name} | ${profile.title}`, description: profile.intro };
}

export default async function HomePage() {
  const { profile, projects } = await getPublicData();
  const { home } = getSiteContent(profile);
  const artworkScale = Math.min(1, 7 / Math.max(home.artWordOne.length, home.artWordTwo.length, home.artWordThree.length));
  const selected = projects.filter(p => p.featured).slice(0,4);
  const reel = projects.find(p => p.id === profile.showreelProjectId && p.video);
  const work = selected.length ? selected : projects.slice(0,4);
  return <main id="main-content">
    <section className="public-shell hero">
      <div className="hero-copy"><p className="eyebrow">{profile.title}</p><h1>{profile.headline}</h1><p className="hero-intro">{profile.intro}</p><div className="hero-actions"><Link href="/portfolio" className="button primary">View my work</Link><Link href="/contact" className="button secondary">Let’s work together</Link>{profile.cv && <a href={profile.cv.url} className="text-link" download>Download CV</a>}</div></div>
      <div className="hero-composition" aria-label={`${home.artWordOne} ${home.artWordTwo} ${home.artWordThree}`}>
        <div className="composition-label"><span>{profile.name}</span><span>{home.artLabel}</span></div>
        <div className="composition-words" style={{ '--art-word-scale': artworkScale } as CSSProperties}><span>{home.artWordOne}</span><span className="blue-word">{home.artWordTwo}</span><span>{home.artWordThree}</span></div>
        <div className="composition-line"/><p>{home.artCaption}</p>
        <div className="composition-bottom"><span>{home.artStages}</span><span>{home.reachLabel}</span></div>
      </div>
    </section>
    <div className="public-shell hero-baseline"><span>{profile.location}</span><span>{home.specialisms}</span>{profile.available && <span className="availability"><i aria-hidden="true"/>{home.availabilityLabel}</span>}</div>
    {reel?.video && <section className="public-shell public-section showreel-section"><div className="section-heading"><div><p className="eyebrow">{home.showreelEyebrow}</p><h2>{home.showreelHeading}</h2></div><Link href={`/portfolio/${reel.slug}`} className="text-link">About this project</Link></div><MediaPlayer media={reel.video} title={reel.title} poster={reel.thumbnail?.url || reel.image?.url}/></section>}
    <section className="public-shell public-section home-work"><div className="section-heading"><div><p className="eyebrow">{home.workEyebrow}</p><h2>{home.workHeading}</h2></div><Link href="/portfolio" className="text-link">Explore portfolio</Link></div>{work.length ? <ProjectCards projects={work}/> : <div className="home-work-note"><p>{home.workEmptyHeading}</p><div><p>{home.workEmptyDescription}</p><Link className="text-link" href="/contact">Request work samples</Link></div></div>}</section>
    <section className="home-about"><div className="public-shell home-about-inner"><p className="eyebrow">{home.approachEyebrow}</p><div><h2>{home.approachHeading}</h2><p>{home.approachDescription}</p><Link className="text-link" href="/about">Meet {profile.name}</Link></div></div></section>
    <section className="public-shell public-section"><div className="section-heading"><div><p className="eyebrow">{home.servicesEyebrow}</p><h2>{home.servicesHeading}</h2></div><Link href="/expertise" className="text-link">Explore expertise</Link></div><div className="service-list">{home.services.map((service, index) => <div className="service-row" key={index}><h3>{service.title}</h3><p>{service.description}</p></div>)}</div></section>
  </main>;
}
