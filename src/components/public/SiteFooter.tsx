import Link from 'next/link';
import type { Profile } from '@/lib/types';

export function SiteFooter({ profile }: { profile: Profile }) {
  return <footer className="site-footer">
    <div className="public-shell footer-top">
      <div><p className="eyebrow light">Have a project in mind?</p><h2>Let’s make it happen.</h2><a className="footer-email" href={`mailto:${profile.email}`}>{profile.email}</a></div>
      <div className="footer-contact"><p>{profile.location}</p><a href={profile.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a><a href={`https://wa.me/${profile.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>{profile.cv && <a href={profile.cv.url} download>Download CV</a>}</div>
    </div>
    <div className="public-shell footer-bottom"><span>© {new Date().getFullYear()} {profile.name}</span><span>AI Creative Producer & Filmmaker</span><Link href="/contact">Start a conversation</Link></div>
  </footer>;
}
