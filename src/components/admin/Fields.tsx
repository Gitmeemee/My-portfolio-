'use client';

import { useId, useRef, useState } from 'react';
import { FileText, ImagePlus, LoaderCircle, Upload, X } from 'lucide-react';
import type { Media, UploadStorage } from '@/lib/types';
import { uploadLimitLabel } from '@/lib/upload-policy';
import { uploadFile, type UploadPurpose } from './api';

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <label className="admin-field"><span className="admin-field-label">{label}</span>{children}{hint && <span className="admin-hint">{hint}</span>}</label>;
}

export function UploadField({ label, purpose, value, onChange, storage, onBusyChange, disabled = false }: { label: string; purpose: UploadPurpose; value: Media | null; onChange: (media: Media | null) => void; storage: UploadStorage; onBusyChange?: (busy: boolean) => void; disabled?: boolean }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [filename, setFilename] = useState('');
  const accept = purpose === 'video' ? 'video/mp4,.mp4' : purpose === 'cv' ? 'application/pdf,.pdf' : 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';
  async function handleFile(file?: File) {
    if (!file) return;
    setError(''); setProgress(0); setBusy(true); onBusyChange?.(true);
    try { const media = await uploadFile(file, purpose, storage, setProgress); onChange(media); setFilename(file.name); }
    catch (e) { setError(e instanceof Error ? e.message : 'The file could not be uploaded.'); }
    finally { setBusy(false); onBusyChange?.(false); if (input.current) input.current.value = ''; }
  }
  return <div className="admin-upload-field">
    <div className="admin-field-label" id={`${id}-label`}>{label}</div>
    {value && <div className="admin-upload-preview">
      {(purpose === 'image' || purpose === 'photo' || purpose === 'thumbnail') ? <img src={value.url} alt={`${label} preview`} /> : purpose === 'video' ? <video src={value.url} controls preload="metadata" /> : <a href={value.url} target="_blank" rel="noreferrer"><FileText size={20} /> View current PDF</a>}
      {filename && <span className="admin-hint">{filename}</span>}
      <button type="button" className="admin-text-button admin-danger-text" onClick={() => { onChange(null); setFilename(''); }} disabled={busy || disabled}><X size={15} /> Remove {purpose === 'cv' ? 'CV' : 'file'}</button>
    </div>}
    <input ref={input} id={id} type="file" accept={accept} disabled={busy || disabled || storage === 'unconfigured'} className="admin-file-input" onChange={event => void handleFile(event.target.files?.[0])} aria-labelledby={`${id}-label`} />
    <button type="button" className="admin-button admin-button-secondary admin-upload-button" disabled={busy || disabled || storage === 'unconfigured'} onClick={() => input.current?.click()}>
      {busy ? <LoaderCircle size={17} className="admin-spin" /> : purpose === 'image' || purpose === 'thumbnail' || purpose === 'photo' ? <ImagePlus size={17} /> : <Upload size={17} />}
      {busy ? progress === 100 ? 'Finishing upload…' : `Uploading ${progress}%` : value ? 'Replace file' : 'Choose file'}
    </button>
    {busy && <progress className="admin-progress" value={progress} max={100} aria-label={`${label} upload progress`}>{progress}%</progress>}
    <p className="admin-hint">{purpose === 'video' ? 'MP4' : purpose === 'cv' ? 'PDF' : 'JPG, PNG or WebP'} · up to {uploadLimitLabel(purpose, storage)}</p>
    {purpose === 'video' && storage === 'blob' && <p className="admin-hint">This limit is per video. Your total storage allowance is shared by all uploaded files.</p>}
    {storage === 'unconfigured' && <p className="admin-hint">File uploads are not connected yet. Complete the storage setup before adding files.</p>}
    {error && <p className="admin-inline-error" role="alert">{error}</p>}
  </div>;
}
