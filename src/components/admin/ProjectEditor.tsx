'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ImagePlus, LoaderCircle, Save } from 'lucide-react';
import { categories, type Category, type Media, type Project, type UploadStorage } from '@/lib/types';
import { getProjectCategories } from '@/lib/project-organization';
import { Field, UploadField } from './Fields';
import { uploadFile } from './api';
import { createVideoThumbnail } from './video-thumbnail';
import type { UploadLimits } from '@/lib/upload-policy';

function linkedVideo(url: string): Media {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:') throw new Error('Use a secure https:// YouTube or Vimeo link.');
  if (['youtube.com', 'www.youtube.com', 'www.youtube-nocookie.com', 'youtu.be'].includes(parsed.hostname)) {
    const valid = parsed.hostname === 'youtu.be' ? /^\/[\w-]{11}$/.test(parsed.pathname) : /^[\w-]{11}$/.test(parsed.searchParams.get('v') || '') || /^\/embed\/[\w-]{11}$/.test(parsed.pathname) || /^\/shorts\/[\w-]{11}$/.test(parsed.pathname);
    if (valid) return { kind: 'youtube', url };
  }
  if (['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'].includes(parsed.hostname) && /\/(?:video\/)?\d+\/?$/.test(parsed.pathname)) return { kind: 'vimeo', url };
  throw new Error('Use a YouTube or Vimeo video link, or upload an MP4.');
}

export default function ProjectEditor({ project, isNew, storage, uploadLimits, onSave, onCancel }: { project: Project; isNew: boolean; storage: UploadStorage; uploadLimits?: UploadLimits; onSave: (project: Project) => Promise<void>; onCancel: () => void }) {
  const [draft, setDraft] = useState<Project>(() => ({ ...structuredClone(project), categories: getProjectCategories(project) }));
  const [mediaType, setMediaType] = useState<'video' | 'image'>(project.image && !project.video ? 'image' : 'video');
  const [source, setSource] = useState<'upload' | 'link'>(project.video && project.video.kind !== 'upload' ? 'link' : 'upload');
  const [link, setLink] = useState(project.video && project.video.kind !== 'upload' ? project.video.url : '');
  const [tools, setTools] = useState(project.tools.join(', '));
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [error, setError] = useState('');
  const [thumbnailBusy, setThumbnailBusy] = useState(false);
  const [thumbnailStage, setThumbnailStage] = useState<'frame' | 'upload'>('frame');
  const [thumbnailProgress, setThumbnailProgress] = useState(0);
  const [thumbnailMessage, setThumbnailMessage] = useState('');
  const [thumbnailError, setThumbnailError] = useState('');
  const thumbnailAbort = useRef<AbortController | null>(null);
  const uploadBusy = useCallback((value: boolean) => setUploads(count => Math.max(0, count + (value ? 1 : -1))), []);
  useEffect(() => () => thumbnailAbort.current?.abort(), []);
  function update<K extends keyof Project>(key: K, value: Project[K]) { setDraft(current => ({ ...current, [key]: value })); }
  function toggleCategory(category: Category) {
    setDraft(current => {
      const selected = current.categories ?? getProjectCategories(current);
      const next = selected.includes(category) ? selected.filter(item => item !== category) : [...selected, category];
      return { ...current, categories: next, category: next[0] ?? current.category };
    });
  }
  async function generateThumbnail() {
    if (!draft.video || draft.video.kind !== 'upload' || thumbnailBusy) return;
    const controller = new AbortController();
    thumbnailAbort.current = controller;
    setThumbnailBusy(true); uploadBusy(true); setThumbnailError(''); setThumbnailMessage(''); setThumbnailProgress(0); setThumbnailStage('frame');
    try {
      const file = await createVideoThumbnail(draft.video.url, controller.signal);
      setThumbnailStage('upload');
      const media = await uploadFile(file, 'thumbnail', storage, setThumbnailProgress, controller.signal, uploadLimits?.thumbnail);
      update('thumbnail', media); setThumbnailMessage('Thumbnail created from your video. Save the project to keep this change.');
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') setThumbnailMessage('Thumbnail creation cancelled.');
      else setThumbnailError('This browser could not create a thumbnail from the video. Upload a thumbnail instead.');
    } finally {
      if (thumbnailAbort.current === controller) thumbnailAbort.current = null;
      setThumbnailBusy(false); uploadBusy(false);
    }
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('');
    if (uploads) { setError('Wait for your files to finish uploading before saving.'); return; }
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const published = submitter?.value === 'publish';
    try {
      const video = mediaType === 'video' ? source === 'link' ? link.trim() ? linkedVideo(link.trim()) : null : draft.video?.kind === 'upload' ? draft.video : null : null;
      const image = mediaType === 'image' ? draft.image : null;
      if (published && !video && !image) throw new Error('Add a video or image before publishing this project.');
      if (!draft.title.trim()) throw new Error('Enter a project title.');
      if (!draft.categories?.length) throw new Error('Choose at least one category for this project.');
      setBusy(true);
      await onSave({ ...draft, title: draft.title.trim(), video, image, tools: tools.split(',').map(tool => tool.trim()).filter(Boolean), published });
    } catch (e) { setError(e instanceof Error ? e.message : 'This project could not be saved.'); }
    finally { setBusy(false); }
  }
  return <section className="admin-panel admin-editor">
    <div className="admin-panel-heading"><div><p className="admin-eyebrow">PROJECT DETAILS</p><h2>{isNew ? 'New project' : 'Edit project'}</h2></div><button type="button" className="admin-text-button" onClick={onCancel} disabled={busy || uploads > 0}>Close editor</button></div>
    <form onSubmit={submit}>
      <fieldset disabled={busy}>
        <div className="admin-form-grid">
          <div className="admin-span-full"><Field label="Project title"><input value={draft.title} onChange={event => update('title', event.target.value)} maxLength={160} required /></Field></div>
          <fieldset className="admin-category-picker admin-span-full" aria-describedby="project-categories-hint"><legend>Categories</legend><p id="project-categories-hint" className="admin-hint">Choose every category that applies. Your video or image is uploaded once and appears in each selected category.</p><div className="admin-category-options">{categories.map(category => <label key={category} className="admin-category-option"><input type="checkbox" checked={draft.categories?.includes(category) ?? false} onChange={() => toggleCategory(category)} /><span>{category}</span></label>)}</div></fieldset>
          <div className="admin-span-full"><Field label="Description" hint="Describe the idea, your creative contribution and the finished work."><textarea rows={5} value={draft.description} onChange={event => update('description', event.target.value)} maxLength={6000} /></Field></div>
          <Field label="Tools used" hint="Separate tool names with commas."><input value={tools} onChange={event => setTools(event.target.value)} maxLength={2000} placeholder="CapCut, Google Flow" /></Field>
          <Field label="Project date"><input type="date" value={draft.date} onChange={event => update('date', event.target.value)} /></Field>
          <Field label="Client or brand (optional)"><input value={draft.client} onChange={event => update('client', event.target.value)} maxLength={160} /></Field>
          <Field label="Project credits (optional)"><input value={draft.credits} onChange={event => update('credits', event.target.value)} maxLength={2000} /></Field>
        </div>
        <div className="admin-form-section">
          <h3>Project work</h3><p className="admin-section-description">Choose the type of work to display. Each project can feature a video or an image.</p>
          <div className="admin-source-options" role="group" aria-label="Project media type">
            <button type="button" className={mediaType === 'video' ? 'is-active' : ''} aria-pressed={mediaType === 'video'} onClick={() => setMediaType('video')} disabled={uploads > 0}>Video</button>
            <button type="button" className={mediaType === 'image' ? 'is-active' : ''} aria-pressed={mediaType === 'image'} onClick={() => { setMediaType('image'); setDraft(current => !current.video && current.categories?.length === 1 && current.categories[0] === 'AI Video Production' ? { ...current, category: 'Images & Design', categories: ['Images & Design'] } : current); }} disabled={uploads > 0}>Image</button>
          </div>
          {mediaType === 'video' ? <>
          <div className="admin-source-options admin-source-options-secondary" role="group" aria-label="Video source">
            <button type="button" className={source === 'upload' ? 'is-active' : ''} aria-pressed={source === 'upload'} onClick={() => setSource('upload')} disabled={uploads > 0}>Upload MP4</button>
            <button type="button" className={source === 'link' ? 'is-active' : ''} aria-pressed={source === 'link'} onClick={() => setSource('link')} disabled={uploads > 0}>YouTube or Vimeo</button>
          </div>
          {source === 'upload' ? <UploadField label="Project video" purpose="video" value={draft.video?.kind === 'upload' ? draft.video : null} onChange={media => update('video', media)} storage={storage} uploadLimits={uploadLimits} onBusyChange={uploadBusy} disabled={thumbnailBusy} /> : <Field label="Video URL"><input type="url" value={link} onChange={event => setLink(event.target.value)} maxLength={2000} placeholder="https://www.youtube.com/watch?v=…" /></Field>}
          </> : <UploadField label="Project image" purpose="image" value={draft.image} onChange={media => update('image', media)} storage={storage} uploadLimits={uploadLimits} onBusyChange={uploadBusy} />}
        </div>
        <div className="admin-form-section">
          <h3>Presentation</h3>
          <div className="admin-form-grid">
            <div>
              <UploadField label={mediaType === 'image' ? 'Cover image (optional)' : 'Project thumbnail (optional)'} purpose="thumbnail" value={draft.thumbnail} onChange={media => update('thumbnail', media)} storage={storage} uploadLimits={uploadLimits} onBusyChange={uploadBusy} disabled={thumbnailBusy} />
              {mediaType === 'image' && <p className="admin-hint">Your project image is used as its cover unless you upload a separate one.</p>}
              {mediaType === 'video' && source === 'upload' && draft.video?.kind === 'upload' && <div className="admin-thumbnail-generation">
                <button type="button" className="admin-button admin-button-secondary" onClick={() => void generateThumbnail()} disabled={thumbnailBusy || uploads > 0 || storage === 'unconfigured'}>
                  {thumbnailBusy ? <LoaderCircle size={16} className="admin-spin" /> : <ImagePlus size={16} />}
                  {thumbnailBusy ? thumbnailStage === 'frame' ? 'Creating a video frame…' : `Uploading thumbnail ${thumbnailProgress}%` : 'Create thumbnail from video'}
                </button>
                {thumbnailBusy && <button type="button" className="admin-text-button" onClick={() => thumbnailAbort.current?.abort()}>Cancel</button>}
                <p className="admin-hint">Optional. Use a still from your uploaded video or upload your own image.</p>
                {storage === 'unconfigured' && <p className="admin-hint">Connect file storage before saving a generated thumbnail.</p>}
                {thumbnailBusy && thumbnailStage === 'upload' && <progress className="admin-progress" value={thumbnailProgress} max={100} aria-label="Generated thumbnail upload progress">{thumbnailProgress}%</progress>}
                {thumbnailError && <p className="admin-inline-error" role="alert">{thumbnailError}</p>}
                {thumbnailMessage && <p className="admin-hint" role="status">{thumbnailMessage}</p>}
              </div>}
            </div>
            <div>
              <label className="admin-checkbox"><input type="checkbox" checked={draft.featured} onChange={event => update('featured', event.target.checked)} /><span><strong>Feature on the homepage</strong><small>Published featured projects appear in Selected work.</small></span></label>
              <p className="admin-hint">Draft projects stay private until you publish them.</p>
            </div>
          </div>
        </div>
      </fieldset>
      {error && <div className="admin-alert admin-alert-error" role="alert">{error}</div>}
      <div className="admin-editor-actions"><button type="button" className="admin-button admin-button-quiet" onClick={onCancel} disabled={busy || uploads > 0}>Cancel</button><div><button type="submit" value="draft" className="admin-button admin-button-secondary" disabled={busy || uploads > 0}><Save size={16} />Save as draft</button><button type="submit" value="publish" className="admin-button admin-button-primary" disabled={busy || uploads > 0}>{busy && <LoaderCircle className="admin-spin" size={16} />}{project.published ? 'Save and publish' : 'Publish project'}</button></div></div>
    </form>
  </section>;
}
