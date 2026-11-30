import { getPublicData } from '@/lib/repository';
import { getSiteContent } from '@/lib/site-content';
export async function generateMetadata() {
  const { profile } = await getPublicData();
  return { title: `Expertise | ${profile.name}` };
}
export default async function ExpertisePage() {
  const { profile } = await getPublicData();
  const { expertise } = getSiteContent(profile);
  return <main id="main-content"><section className="public-shell page-intro"><p className="eyebrow">{expertise.eyebrow}</p><h1>{expertise.heading}</h1><p className="page-deck">{expertise.description}</p></section>
    <section className="public-shell expertise-services service-list">{expertise.services.map((service,index) => <div className="service-row" key={index}><h2>{service.title}</h2><p>{service.description}</p></div>)}</section>
    <section className="public-shell public-section skill-section"><div><p className="eyebrow">{expertise.skillsEyebrow}</p><h2>{expertise.skillsHeading}</h2></div><ul className="skills-list">{profile.skills.map((skill,index) => <li key={index}>{skill}</li>)}</ul></section>
    <section className="public-shell public-section"><div className="section-heading"><div><p className="eyebrow">{expertise.toolsEyebrow}</p><h2>{expertise.toolsHeading}</h2></div><p className="section-aside">{expertise.toolsDescription}</p></div><div className="tools-grid">{profile.tools.map((group,index) => <div className="tool-group" key={index}><h3>{group.group}</h3><ul>{group.items.map((item,itemIndex) => <li key={itemIndex}>{item}</li>)}</ul></div>)}</div></section>
  </main>;
}
