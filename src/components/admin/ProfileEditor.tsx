'use client';

import { useCallback, useState } from 'react';
import { LoaderCircle, Plus, Save, X } from 'lucide-react';
import type { Profile, Project, UploadStorage } from '@/lib/types';
import { Field, UploadField } from './Fields';
import type { UploadLimits } from '@/lib/upload-policy';

export default function ProfileEditor({ profile, projects, storage, uploadLimits, onSave }: { profile: Profile; projects: Project[]; storage: UploadStorage; uploadLimits?: UploadLimits; onSave: (profile: Profile) => Promise<void> }) {
  const [draft, setDraft] = useState<Profile>(structuredClone(profile));
  const [skills, setSkills] = useState(profile.skills.join(', '));
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [error, setError] = useState('');
  const uploadBusy = useCallback((value: boolean) => setUploads(count => Math.max(0, count + (value ? 1 : -1))), []);
  function update<K extends keyof Profile>(key: K, value: Profile[K]) { setDraft(current => ({ ...current, [key]: value })); }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setBusy(true);
    try { await onSave({ ...draft, skills: skills.split(',').map(skill => skill.trim()).filter(Boolean), tools: draft.tools.map(group => ({ ...group, items: group.items.map(item => item.trim()).filter(Boolean) })) }); }
    catch (e) { setError(e instanceof Error ? e.message : 'Your profile could not be saved.'); }
    finally { setBusy(false); }
  }
  return <section className="admin-panel admin-editor">
    <div className="admin-panel-heading"><div><p className="admin-eyebrow">PUBLIC PROFILE</p><h2>Your professional profile</h2><p className="admin-section-description">Keep your introduction, qualifications and contact details up to date.</p></div></div>
    <form onSubmit={submit}>
      <fieldset disabled={busy}>
        <div className="admin-form-grid">
          <Field label="Professional name"><input value={draft.name} onChange={event => update('name', event.target.value)} maxLength={100} required /></Field>
          <Field label="Professional title"><input value={draft.title} onChange={event => update('title', event.target.value)} maxLength={160} required /></Field>
          <div className="admin-span-full"><Field label="Homepage headline"><input value={draft.headline} onChange={event => update('headline', event.target.value)} maxLength={240} required /></Field></div>
          <div className="admin-span-full"><Field label="Short introduction"><textarea rows={3} value={draft.intro} onChange={event => update('intro', event.target.value)} maxLength={1000} /></Field></div>
          <div className="admin-span-full"><Field label="About me" hint="Use a blank line between paragraphs."><textarea rows={8} value={draft.about} onChange={event => update('about', event.target.value)} maxLength={10000} /></Field></div>
          <Field label="Location"><input value={draft.location} onChange={event => update('location', event.target.value)} maxLength={150} /></Field>
          <Field label="Homepage showreel" hint="Only published projects with a video can be a public showreel."><select value={draft.showreelProjectId || ''} onChange={event => update('showreelProjectId', event.target.value || null)}><option value="">No showreel selected</option>{projects.filter(project => project.published && project.video).map(project => <option key={project.id} value={project.id}>{project.title}</option>)}</select></Field>
          <UploadField label="Profile photograph" purpose="photo" value={draft.photo} onChange={media => update('photo', media)} storage={storage} uploadLimits={uploadLimits} onBusyChange={uploadBusy} />
          <UploadField label="Downloadable CV" purpose="cv" value={draft.cv} onChange={media => update('cv', media)} storage={storage} uploadLimits={uploadLimits} onBusyChange={uploadBusy} />
        </div>
        <div className="admin-form-section"><h3>Experience</h3><p className="admin-section-description">Include confirmed organisations, dates and responsibilities.</p>
          {draft.experience.map((item, index) => <div className="admin-repeat-item" key={index}><div className="admin-repeat-heading"><span>Experience {index + 1}</span><button type="button" className="admin-text-button admin-danger-text" onClick={() => update('experience', draft.experience.filter((_, itemIndex) => itemIndex !== index))}><X size={15} />Remove</button></div><div className="admin-form-grid"><Field label="Organisation"><input value={item.organisation} onChange={event => update('experience', draft.experience.map((entry, itemIndex) => itemIndex === index ? { ...entry, organisation: event.target.value } : entry))} maxLength={160} required /></Field><Field label="Period"><input value={item.period} onChange={event => update('experience', draft.experience.map((entry, itemIndex) => itemIndex === index ? { ...entry, period: event.target.value } : entry))} maxLength={80} placeholder="2024–2025" /></Field><div className="admin-span-full"><Field label="Description (optional)"><textarea rows={3} value={item.description} onChange={event => update('experience', draft.experience.map((entry, itemIndex) => itemIndex === index ? { ...entry, description: event.target.value } : entry))} maxLength={4000} /></Field></div></div></div>)}
          <button type="button" className="admin-button admin-button-secondary" onClick={() => update('experience', [...draft.experience, { organisation: '', period: '', description: '' }])}><Plus size={16} />Add experience</button>
        </div>
        <div className="admin-form-section"><h3>Education</h3>
          {draft.education.map((item, index) => <div className="admin-repeat-item" key={index}><div className="admin-repeat-heading"><span>Qualification {index + 1}</span><button type="button" className="admin-text-button admin-danger-text" onClick={() => update('education', draft.education.filter((_, itemIndex) => itemIndex !== index))}><X size={15} />Remove</button></div><div className="admin-form-grid"><div className="admin-span-full"><Field label="Qualification"><input value={item.qualification} onChange={event => update('education', draft.education.map((entry, itemIndex) => itemIndex === index ? { ...entry, qualification: event.target.value } : entry))} maxLength={200} required /></Field></div><Field label="Institution"><input value={item.institution} onChange={event => update('education', draft.education.map((entry, itemIndex) => itemIndex === index ? { ...entry, institution: event.target.value } : entry))} maxLength={160} required /></Field><Field label="Year"><input value={item.year} onChange={event => update('education', draft.education.map((entry, itemIndex) => itemIndex === index ? { ...entry, year: event.target.value } : entry))} maxLength={40} /></Field></div></div>)}
          <button type="button" className="admin-button admin-button-secondary" onClick={() => update('education', [...draft.education, { qualification: '', institution: '', year: '' }])}><Plus size={16} />Add qualification</button>
        </div>
        <div className="admin-form-section"><h3>Skills & tools</h3><Field label="Professional skills" hint="Separate skills with commas."><textarea rows={3} value={skills} onChange={event => setSkills(event.target.value)} maxLength={5000} /></Field>
          {draft.tools.map((item, index) => <div className="admin-repeat-item" key={index}><div className="admin-repeat-heading"><span>Tool group {index + 1}</span><button type="button" className="admin-text-button admin-danger-text" onClick={() => update('tools', draft.tools.filter((_, itemIndex) => itemIndex !== index))}><X size={15} />Remove</button></div><div className="admin-form-grid"><Field label="Group name"><input value={item.group} onChange={event => update('tools', draft.tools.map((entry, itemIndex) => itemIndex === index ? { ...entry, group: event.target.value } : entry))} maxLength={120} required /></Field><Field label="Tools" hint="Separate names with commas."><input value={item.items.join(', ')} onChange={event => update('tools', draft.tools.map((entry, itemIndex) => itemIndex === index ? { ...entry, items: event.target.value.split(',').map(tool => tool.trimStart()) } : entry))} maxLength={2000} /></Field></div></div>)}
          <button type="button" className="admin-button admin-button-secondary" onClick={() => update('tools', [...draft.tools, { group: '', items: [] }])}><Plus size={16} />Add tool group</button>
        </div>
        <div className="admin-form-section"><h3>Contact & availability</h3><div className="admin-form-grid">
          <Field label="Email address"><input type="email" value={draft.email} onChange={event => update('email', event.target.value)} maxLength={200} required /></Field>
          <Field label="WhatsApp number" hint="Include the country code, for example +234."><input type="tel" value={draft.whatsapp} onChange={event => update('whatsapp', event.target.value)} maxLength={30} /></Field>
          <div className="admin-span-full"><Field label="LinkedIn URL"><input type="url" value={draft.linkedin} onChange={event => update('linkedin', event.target.value)} maxLength={500} /></Field></div>
          <div className="admin-span-full"><Field label="Availability message"><textarea rows={3} value={draft.availability} onChange={event => update('availability', event.target.value)} maxLength={500} /></Field></div>
          <div className="admin-span-full"><label className="admin-checkbox"><input type="checkbox" checked={draft.available} onChange={event => update('available', event.target.checked)} /><span><strong>Available for new opportunities</strong><small>Show availability on your public portfolio.</small></span></label></div>
        </div></div>
      </fieldset>
      {error && <div className="admin-alert admin-alert-error" role="alert">{error}</div>}
      <div className="admin-editor-actions"><p className="admin-hint">Saved changes appear on your public website.</p><button type="submit" className="admin-button admin-button-primary" disabled={busy || uploads > 0}>{busy ? <LoaderCircle size={16} className="admin-spin" /> : <Save size={16} />}{busy ? 'Saving…' : 'Save profile'}</button></div>
    </form>
  </section>;
}
