import { getPublicData } from '@/lib/repository';
export const metadata = { title: 'Expertise | Utibe Paul' };
export default async function ExpertisePage() {
  const { profile } = await getPublicData();
  return <main id="main-content"><section className="public-shell page-intro"><p className="eyebrow">Creative expertise</p><h1>A complete creative process.</h1><p className="page-deck">From the brief and the script to visual production and the final edit. A practical, adaptable approach to bringing ideas to screen.</p></section><section className="public-shell expertise-services service-list">{[
    ['Concept & story development', 'Creative concepts, scripts and visual plans built around the message, audience and production brief.'],
    ['AI video & cinematic production', 'Realistic AI video generation with attention to character consistency, framing and visual continuity.'],
    ['Commercial & brand content', 'Visual storytelling for advertisements, brand films and digital campaigns.'],
    ['Editing & post-production', 'Shaping the footage, pace, sound and final sequence into a coherent finished piece.']
  ].map(([title,description]) => <div className="service-row" key={title}><h2>{title}</h2><p>{description}</p></div>)}</section><section className="public-shell public-section skill-section"><div><p className="eyebrow">Capabilities</p><h2>The craft behind the work.</h2></div><ul className="skills-list">{profile.skills.map(skill => <li key={skill}>{skill}</li>)}</ul></section><section className="public-shell public-section"><div className="section-heading"><div><p className="eyebrow">Technical toolkit</p><h2>The right tools for the brief.</h2></div><p className="section-aside">Adaptable to client-preferred tools and production requirements.</p></div><div className="tools-grid">{profile.tools.map(group => <div className="tool-group" key={group.group}><h3>{group.group}</h3><ul>{group.items.map(item => <li key={item}>{item}</li>)}</ul></div>)}</div></section></main>;
}
