'use client';
import { useState } from 'react';
import type { FormEvent } from 'react';

export function ContactForm() {
  const [startedAt] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string; mailTo?: string } | null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true); setResult(null);
    const data = Object.fromEntries(new FormData(form));
    try {
      const response = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, startedAt }) });
      const json = await response.json();
      setResult({ ok: Boolean(response.ok && json.ok), message: json.message || json.error || (response.ok ? 'Your enquiry has been received.' : 'Your enquiry could not be sent. Please email me directly.'), mailTo: json.mailTo });
      if (response.ok && json.ok && !json.mailTo) form.reset();
    } catch { setResult({ ok: false, message: 'Your enquiry could not be sent. Please use the email link alongside this form.' }); }
    finally { setBusy(false); }
  }
  return <form className="contact-form" onSubmit={submit}>
    <div className="form-pair"><div><label htmlFor="contact-name">Name</label><input id="contact-name" name="name" autoComplete="name" required minLength={2} maxLength={100} placeholder="Your name"/></div><div><label htmlFor="contact-email">Email</label><input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@company.com"/></div></div>
    <div><label htmlFor="contact-subject">What are you working on?</label><input id="contact-subject" name="subject" required minLength={3} maxLength={160} placeholder="A campaign, a film, a creative opportunity…"/></div>
    <div><label htmlFor="contact-message">Your message</label><textarea id="contact-message" name="message" required minLength={20} maxLength={5000} rows={6} placeholder="Tell me about your brief, timeline and what you have in mind."/></div>
    <div className="contact-honeypot" aria-hidden="true"><label htmlFor="contact-website">Website</label><input id="contact-website" name="website" tabIndex={-1} autoComplete="off"/></div>
    <button className="button primary" disabled={busy} type="submit">{busy ? 'Sending…' : 'Send enquiry'}</button>
    <p className="form-footnote">Your details are used only to respond to your enquiry.</p>
    {result && <div className={`form-result ${result.ok ? 'success' : 'error'}`} role="status"><p>{result.message}</p>{result.mailTo && <a href={result.mailTo} className="text-link">Continue in your email app</a>}</div>}
  </form>;
}
