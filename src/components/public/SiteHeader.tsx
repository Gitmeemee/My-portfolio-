'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';

const links = [['/', 'Home'], ['/about', 'About'], ['/portfolio', 'Portfolio'], ['/expertise', 'Expertise'], ['/contact', 'Contact']];

export function SiteHeader({ name }: { name: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return <header className="site-header">
    <div className="public-shell header-inner">
      <Link href="/" className="wordmark" onClick={() => setOpen(false)} aria-label={`${name}, homepage`}>
        <span>{name}</span><span className="wordmark-caption">Creative portfolio</span>
      </Link>
      <button className="mobile-menu" type="button" aria-expanded={open} aria-controls="primary-nav" aria-label={open ? 'Close navigation' : 'Open navigation'} onClick={() => setOpen(!open)}>{open ? <X size={24}/> : <Menu size={24}/>}</button>
      <nav id="primary-nav" className={`public-nav ${open ? 'is-open' : ''}`} aria-label="Main navigation">
        {links.map(([href,label]) => <Link href={href} key={href} aria-current={(href === '/' ? path === href : path.startsWith(href)) ? 'page' : undefined} onClick={() => setOpen(false)}>{label}</Link>)}
      </nav>
    </div>
  </header>;
}
