import Link from 'next/link';
import { getPublicData } from '@/lib/repository';
import { getSiteContent } from '@/lib/site-content';
export async function generateMetadata() {
  const { profile } = await getPublicData();
  return { title: `About | ${profile.name}` };
}
export default async function AboutPage() {
  const { profile } = await getPublicData();
  const { about } = getSiteContent(profile);
  return <main id="main-content">
    <section className="public-shell page-intro"><p className="eyebrow">About {profile.name}</p><h1>{about.heading}</h1><p className="page-deck">{profile.title}<br/>Based in {profile.location}. {about.workingStatement}</p></section>
    <section className="public-shell about-body"><div className="about-identity">{profile.photo ? <img src={profile.photo.url} alt={profile.name} className="profile-portrait"/> : <div className="identity-panel"><span>{profile.name}</span><p>{about.identityCaption}</p></div>}<p className="caption">{about.specialisms}</p></div><div className="about-prose">{profile.about.split('\n\n').map((paragraph,i) => <p key={i}>{paragraph}</p>)}<Link href="/contact" className="button primary">Discuss a project</Link></div></section>
    <section className="public-shell public-section credentials"><div><p className="eyebrow">{about.experienceEyebrow}</p><h2>{about.experienceHeading}</h2></div><div>{profile.experience.map((item,i) => <div className="credential-row" key={i}><div><h3>{item.organisation}</h3>{item.description && <p>{item.description}</p>}</div><span>{item.period}</span></div>)}</div></section>
    <section className="public-shell public-section credentials"><div><p className="eyebrow">{about.educationEyebrow}</p><h2>{about.educationHeading}</h2></div><div>{profile.education.map((item,i) => <div className="credential-row" key={i}><div><h3>{item.qualification}</h3><p>{item.institution}</p></div><span>{item.year}</span></div>)}{profile.cv && <a href={profile.cv.url} className="text-link" download>Download full CV</a>}</div></section>
  </main>;
}
