'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import { LoaderCircle, Save } from 'lucide-react';
import { type SiteContent } from '@/lib/site-content';
import { siteContentSchema } from '@/lib/site-content-schema';

const sections = [
  { key: 'home', title: 'Homepage', description: 'Hero artwork labels, selected work, creative approach and services.' },
  { key: 'about', title: 'About page', description: 'Page heading, identity panel and experience and education headings.' },
  { key: 'portfolio', title: 'Portfolio page', description: 'Introduction and the messages shown before projects are published.' },
  { key: 'expertise', title: 'Expertise page', description: 'Service descriptions, capabilities and technical toolkit headings.' },
  { key: 'contact', title: 'Contact page', description: 'Contact introduction and the text alongside the enquiry form.' },
  { key: 'footer', title: 'Website footer', description: 'The contact invitation at the bottom of every public page.' }
] as const;

const fieldLabels: Record<string, string> = {
  artLabel: 'Hero artwork label', artWordOne: 'Hero artwork word 1', artWordTwo: 'Hero artwork word 2', artWordThree: 'Hero artwork word 3',
  artCaption: 'Hero artwork caption', artStages: 'Production stages', reachLabel: 'Working reach', specialisms: 'Specialisms', availabilityLabel: 'Availability label',
  showreelEyebrow: 'Showreel section label', showreelHeading: 'Showreel heading', workEyebrow: 'Work section label', workHeading: 'Work heading',
  workEmptyHeading: 'Heading before work is published', workEmptyDescription: 'Description before work is published',
  approachEyebrow: 'Creative approach section label', approachHeading: 'Creative approach heading', approachDescription: 'Creative approach description',
  servicesEyebrow: 'Services section label', servicesHeading: 'Services heading', heading: 'Page heading',
  workingStatement: 'Working approach', identityCaption: 'Identity panel caption', experienceEyebrow: 'Experience section label', experienceHeading: 'Experience heading',
  educationEyebrow: 'Education section label', educationHeading: 'Education heading', eyebrow: 'Section label', description: 'Introduction',
  emptyEyebrow: 'Empty portfolio section label', emptyHeading: 'Empty portfolio heading', emptyDescription: 'Empty portfolio description',
  emptyCategoryHeading: 'Empty category heading', emptyCategoryDescription: 'Empty category description',
  skillsEyebrow: 'Skills section label', skillsHeading: 'Skills heading', toolsEyebrow: 'Tools section label', toolsHeading: 'Tools heading', toolsDescription: 'Tools description',
  detailsHeading: 'Contact details heading', detailsDescription: 'Contact details description', contactLabel: 'Contact link label'
};

function textLimit(key: string) {
  if (key.startsWith('artWord')) return 18;
  if (key.toLowerCase().includes('description') || key === 'workingStatement') return 2000;
  if (key.toLowerCase().includes('heading') || key === 'artCaption' || key === 'specialisms') return 240;
  return 120;
}

export default function SiteContentEditor({ value, onSave }: { value: SiteContent; onSave: (content: SiteContent) => Promise<void> }) {
  const [draft, setDraft] = useState<SiteContent>(() => structuredClone(value));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  function updateText(section: keyof SiteContent, key: string, text: string) {
    setSaved(false);
    setDraft(current => {
      const next = structuredClone(current);
      const fields = next[section] as unknown as Record<string, unknown>;
      if (typeof fields[key] === 'string') fields[key] = text;
      return next;
    });
  }
  function updateService(section: 'home' | 'expertise', index: number, field: 'title' | 'description', text: string) {
    setSaved(false);
    setDraft(current => {
      const next = structuredClone(current);
      next[section].services[index][field] = text;
      return next;
    });
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setSaved(false);
    const checked = siteContentSchema.safeParse(draft);
    if (!checked.success) {
      const issue = checked.error.issues[0];
      const sectionName = sections.find(section => section.key === issue.path[0])?.title || 'Website text';
      const fieldName = fieldLabels[String(issue.path[1])] || (issue.path[1] === 'services' ? 'Service wording' : 'Text');
      setError(`${sectionName} — ${fieldName}: ${issue.message}`);
      return;
    }
    setBusy(true);
    try { await onSave(checked.data); setDraft(checked.data); setSaved(true); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Your website text could not be saved.'); }
    finally { setBusy(false); }
  }

  return <section className="admin-panel admin-editor admin-site-text-editor">
    <div className="admin-panel-heading"><div><p className="admin-eyebrow">SITE TEXT</p><h2>Website headings & descriptions</h2><p className="admin-section-description">Correct the wording on your public pages without editing code. Your name, main headline, biography and contact details remain in Profile.</p></div></div>
    <form onSubmit={submit} noValidate>
      <fieldset disabled={busy}>
        {sections.map(section => <details className="admin-site-text-section" key={section.key} open={section.key === 'home'}>
          <summary><strong>{section.title}</strong><span>{section.description}</span></summary>
          <div className="admin-form-grid">
            {Object.entries(draft[section.key]).filter(([, text]) => typeof text === 'string').map(([key, text]) => {
              const id = `site-text-${section.key}-${key}`;
              const multiline = textLimit(key) > 120;
              return <div key={key} className={multiline ? 'admin-span-full' : undefined}><label className="admin-field" htmlFor={id}><span className="admin-field-label">{fieldLabels[key] || key}</span>{multiline ? <textarea id={id} value={text as string} onChange={event => updateText(section.key, key, event.target.value)} maxLength={textLimit(key)} rows={key.toLowerCase().includes('description') ? 4 : 2} required/> : <input id={id} value={text as string} onChange={event => updateText(section.key, key, event.target.value)} maxLength={textLimit(key)} required/>}</label></div>;
            })}
          </div>
          {(section.key === 'home' || section.key === 'expertise') && draft[section.key].services.map((service, index) => <div className="admin-repeat-item" key={index}><p className="admin-site-service-label">Service {index + 1}</p><div className="admin-form-grid"><div className="admin-span-full"><label className="admin-field" htmlFor={`site-service-${section.key}-${index}-title`}><span className="admin-field-label">Service heading</span><input id={`site-service-${section.key}-${index}-title`} value={service.title} onChange={event => updateService(section.key as 'home' | 'expertise', index, 'title', event.target.value)} maxLength={240} required/></label></div><div className="admin-span-full"><label className="admin-field" htmlFor={`site-service-${section.key}-${index}-description`}><span className="admin-field-label">Service description</span><textarea id={`site-service-${section.key}-${index}-description`} value={service.description} onChange={event => updateService(section.key as 'home' | 'expertise', index, 'description', event.target.value)} rows={3} maxLength={2000} required/></label></div></div></div>)}
        </details>)}
      </fieldset>
      {error && <div className="admin-alert admin-alert-error" role="alert">{error}</div>}
      {saved && <div className="admin-alert admin-alert-success" role="status">Website text saved. Your public pages now use this wording.</div>}
      <div className="admin-editor-actions"><p className="admin-hint">Line breaks in headings and descriptions are preserved. Changes appear after saving.</p><button type="submit" className="admin-button admin-button-primary" disabled={busy}>{busy ? <LoaderCircle size={16} className="admin-spin"/> : <Save size={16}/>} {busy ? 'Saving…' : 'Save website text'}</button></div>
    </form>
  </section>;
}
