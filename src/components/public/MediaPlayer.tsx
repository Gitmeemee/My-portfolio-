'use client';
import { useRef, useState } from 'react';
import type { Media } from '@/lib/types';

function embedUrl(media: Media) {
  try {
    const url = new URL(media.url);
    if (media.kind === 'youtube') {
      const id = url.hostname === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v') || url.pathname.split('/').pop();
      return /^[\w-]{11}$/.test(id || '') ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    const id = url.pathname.split('/').filter(Boolean).pop();
    return /^\d+$/.test(id || '') ? `https://player.vimeo.com/video/${id}` : null;
  } catch { return null; }
}
function UploadedVideo({ media, title, poster }: { media: Media; title: string; poster?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  return <div><video ref={video} src={media.url} className="public-video" controls playsInline preload="metadata" poster={poster} aria-label={title} onLoadedMetadata={() => setUnavailable(false)} onError={() => setUnavailable(true)}><p>Your browser does not support this video. <a href={media.url}>Open video</a></p></video>{unavailable && <p role="alert">This video is temporarily unavailable. <button type="button" className="text-link" onClick={() => { setUnavailable(false); video.current?.load(); }}>Try again</button></p>}</div>;
}
export function MediaPlayer({ media, title, poster }: { media: Media; title: string; poster?: string }) {
  if (media.kind === 'upload') return <UploadedVideo key={media.url} media={media} title={title} poster={poster}/>;
  const embed = embedUrl(media);
  return embed ? <iframe className="public-video" src={embed} title={title} loading="lazy" allow="fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/> : <a href={media.url} target="_blank" rel="noopener noreferrer">Watch {title}</a>;
}
