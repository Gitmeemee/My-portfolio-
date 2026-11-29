'use client';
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
export function MediaPlayer({ media, title, poster }: { media: Media; title: string; poster?: string }) {
  if (media.kind === 'upload') return <video className="public-video" controls playsInline preload="metadata" poster={poster} aria-label={title}><source src={media.url}/><p>Your browser does not support this video. <a href={media.url}>Open video</a></p></video>;
  const embed = embedUrl(media);
  return embed ? <iframe className="public-video" src={embed} title={title} loading="lazy" allow="fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/> : <a href={media.url} target="_blank" rel="noopener noreferrer">Watch {title}</a>;
}
