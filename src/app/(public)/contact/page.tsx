import { getPublicData } from '@/lib/repository';
import { ContactForm } from '@/components/public/ContactForm';
export const metadata = { title: 'Contact | Utibe Paul' };
export default async function ContactPage() {
  const { profile } = await getPublicData();
  return <main id="main-content"><section className="public-shell page-intro"><p className="eyebrow">Get in touch</p><h1>Let’s talk about<br/>your next project.</h1><p className="page-deck">{profile.availability}</p></section><section className="public-shell contact-layout"><aside className="contact-details"><h2>A direct conversation.</h2><p>For a creative brief, production enquiry or an opportunity to collaborate, reach me here.</p><dl><div><dt>Email</dt><dd><a href={`mailto:${profile.email}`}>{profile.email}</a></dd></div><div><dt>WhatsApp</dt><dd><a href={`https://wa.me/${profile.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">{profile.whatsapp}</a></dd></div><div><dt>LinkedIn</dt><dd><a href={profile.linkedin} target="_blank" rel="noopener noreferrer">Connect with {profile.name}</a></dd></div><div><dt>Location</dt><dd>{profile.location}</dd></div></dl>{profile.cv && <a href={profile.cv.url} download className="button secondary">Download CV</a>}</aside><ContactForm/></section></main>;
}
