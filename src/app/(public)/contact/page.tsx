import { getPublicData } from '@/lib/repository';
import { ContactForm } from '@/components/public/ContactForm';
import { getSiteContent } from '@/lib/site-content';
export async function generateMetadata() {
  const { profile } = await getPublicData();
  return { title: `Contact | ${profile.name}` };
}
export default async function ContactPage() {
  const { profile } = await getPublicData();
  const { contact } = getSiteContent(profile);
  return <main id="main-content"><section className="public-shell page-intro"><p className="eyebrow">{contact.eyebrow}</p><h1>{contact.heading}</h1><p className="page-deck">{profile.availability}</p></section><section className="public-shell contact-layout"><aside className="contact-details"><h2>{contact.detailsHeading}</h2><p>{contact.detailsDescription}</p><dl><div><dt>Email</dt><dd><a href={`mailto:${profile.email}`}>{profile.email}</a></dd></div><div><dt>WhatsApp</dt><dd><a href={`https://wa.me/${profile.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">{profile.whatsapp}</a></dd></div><div><dt>LinkedIn</dt><dd><a href={profile.linkedin} target="_blank" rel="noopener noreferrer">Connect with {profile.name}</a></dd></div><div><dt>Location</dt><dd>{profile.location}</dd></div></dl>{profile.cv && <a href={profile.cv.url} download className="button secondary">Download CV</a>}</aside><ContactForm/></section></main>;
}
