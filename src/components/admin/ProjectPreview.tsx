'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { LoaderCircle, X } from 'lucide-react';
import type { Media, Project } from '@/lib/types';
import { getProjectCategories } from '@/lib/project-organization';

function embeddedVideo(media: Media): { url: string; provider: string } | null {
  try {
    const url = new URL(media.url);
    if (url.protocol !== 'https:') return null;
    if (media.kind === 'youtube' && ['youtube.com', 'www.youtube.com', 'www.youtube-nocookie.com', 'youtu.be'].includes(url.hostname)) {
      const id = url.hostname === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v') || url.pathname.split('/').filter(Boolean).pop();
      return /^[\w-]{11}$/.test(id || '') ? { url: `https://www.youtube-nocookie.com/embed/${id}`, provider: 'YouTube' } : null;
    }
    if (media.kind === 'vimeo' && ['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'].includes(url.hostname)) {
      const id = url.pathname.split('/').filter(Boolean).pop();
      return /^\d+$/.test(id || '') ? { url: `https://player.vimeo.com/video/${id}`, provider: 'Vimeo' } : null;
    }
  } catch { /* An invalid saved URL receives the normal fallback below. */ }
  return null;
}

function PreviewMedia({ project, kind }: { project: Project; kind: 'video' | 'image' }) {
  const media = kind === 'video' ? project.video : project.image;
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loading, setLoading] = useState(true);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const embed = media && kind === 'video' && media.kind !== 'upload' ? embeddedVideo(media) : null;
  const playable = kind === 'image' || media?.kind === 'upload' || Boolean(embed);

  useEffect(() => {
    if (!loading || !playable) return;
    const timer = window.setTimeout(() => setSlow(true), 20000);
    return () => window.clearTimeout(timer);
  }, [loading, attempt, playable]);
  useEffect(() => {
    const video = videoRef.current;
    return () => { if (video) { video.pause(); video.removeAttribute('src'); video.load(); } };
  }, [attempt]);

  function ready() { setLoading(false); setSlow(false); setError(''); }
  function retry() { setLoading(true); setSlow(false); setError(''); setAttempt(value => value + 1); }
  function videoError(video: HTMLVideoElement) {
    setLoading(false); setSlow(false);
    const code = video.error?.code;
    setError(code === 2 ? 'The video stopped loading. Check your connection and try again.' : code === 3 ? 'Your browser could not decode this video. Try opening the uploaded file, or upload an MP4 with H.264 video and AAC audio.' : 'This video could not be played here. Try again or open the uploaded file.');
  }

  if (!media) return <p className="admin-preview-unavailable">No {kind} has been added to this project yet.</p>;
  const fileLabel = kind === 'image' ? 'Open full-size image' : embed ? `Open on ${embed.provider}` : media.kind === 'upload' ? 'Open uploaded video' : 'Open video link';
  const safeExternal = media.kind === 'upload' || embed !== null;
  return <div className="admin-preview-media">
    <div className={`admin-preview-frame ${kind === 'image' ? 'admin-preview-frame-image' : ''}`} aria-busy={loading && playable}>
      {kind === 'image' ? <img key={attempt} src={media.url} alt={project.title} decoding="async" onLoad={ready} onError={() => { setLoading(false); setSlow(false); setError('This image could not be loaded. Try again or open the full-size image.'); }}/>
        : media.kind === 'upload' ? <video key={attempt} ref={videoRef} src={media.url} poster={project.thumbnail?.url} controls playsInline preload="metadata" aria-label={project.title} onLoadedMetadata={ready} onError={event => videoError(event.currentTarget)}><p>Your browser does not support video playback.</p></video>
          : embed ? <iframe key={attempt} src={embed.url} title={project.title} allow="fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" onLoad={ready} onError={() => { setLoading(false); setSlow(false); setError('The embedded player could not be loaded. Open the video on its original platform.'); }}/>
            : <p className="admin-preview-unavailable">This saved video link cannot be previewed. Check its URL in the project editor.</p>}
      {loading && (media.kind === 'upload' || embed) && <div className="admin-preview-loading" role="status"><LoaderCircle size={20} className="admin-spin"/><span>{slow ? 'Still loading. You can retry or open the original file below.' : `Loading ${kind}…`}</span></div>}
    </div>
    {error && <p className="admin-preview-error" role="alert">{error}</p>}
    <div className="admin-preview-media-actions">{(error || slow) && <button type="button" className="admin-button admin-button-secondary" onClick={retry}>Try again</button>}{safeExternal && <a className="admin-button admin-button-secondary" href={media.url} target="_blank" rel="noopener noreferrer">{fileLabel}</a>}</div>
    {embed && <p className="admin-hint">Playback is provided by {embed.provider}. If the player reports that the video is unavailable, open it on {embed.provider}.</p>}
  </div>;
}

export default function ProjectPreview({ project, onClose }: { project: Project; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [kind, setKind] = useState<'video' | 'image'>(project.video ? 'video' : 'image');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!dialog.open) dialog.showModal();
    closeRef.current?.focus();
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);

  return <dialog ref={dialogRef} className="admin-preview-dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId} onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => {
    if (event.target !== event.currentTarget) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
  }}>
    <header className="admin-preview-heading"><div><p className="admin-eyebrow">{project.published ? 'PUBLISHED PROJECT' : 'PRIVATE DRAFT PREVIEW'}</p><h2 id={titleId}>{project.title}</h2><p id={descriptionId} className="admin-hint">{getProjectCategories(project).join(' · ')}{project.published ? ' · Preview your published work.' : ' · Previewing does not publish this project.'}</p></div><button ref={closeRef} type="button" className="admin-preview-close" onClick={onClose} aria-label="Close project preview"><X size={23}/></button></header>
    <div className="admin-preview-body">
      {project.video && project.image && <div className="admin-source-options" role="group" aria-label="Preview media"><button type="button" className={kind === 'video' ? 'is-active' : ''} aria-pressed={kind === 'video'} onClick={() => setKind('video')}>Video</button><button type="button" className={kind === 'image' ? 'is-active' : ''} aria-pressed={kind === 'image'} onClick={() => setKind('image')}>Image</button></div>}
      <PreviewMedia key={`${project.id}-${kind}`} project={project} kind={kind}/>
      {project.description && <p className="admin-preview-description">{project.description}</p>}
    </div>
    <footer className="admin-preview-footer"><span className="admin-hint">{project.published ? 'This work is visible on your public portfolio.' : 'Only the owner can open unpublished work here.'}</span><button type="button" className="admin-button admin-button-primary" onClick={onClose}>Close preview</button></footer>
  </dialog>;
}
