import Link from 'next/link';
import type { Profile } from '@/lib/types';
import { getSiteContent } from '@/lib/site-content';

export function SiteFooter({ profile }: { profile: Profile }) {
  const { footer } = getSiteContent(profile);
  return <footer className="site-footer">
    <div className="public-shell footer-top">
      <div><p className="eyebrow light">{footer.eyebrow}</p><h2>{footer.heading}</h2><a className="footer-email" href={`mailto:${profile.email}`}>{profile.email}</a></div>
      <div className="footer-contact"><p>{profile.location}</p><a href={profile.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a><a href={`https://wa.me/${profile.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>{profile.cv && <a href={profile.cv.url} download>Download CV</a>}</div>
    </div>
    <div className="public-shell footer-bottom"><span>© {new Date().getFullYear()} {profile.name}</span><span>{profile.title}</span><Link href="/contact">{footer.contactLabel}</Link></div>
  </footer>;
}
