'use client';

function waitForVideo(video: HTMLVideoElement, event: 'loadedmetadata' | 'seeked' | 'loadeddata', signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException('Thumbnail creation cancelled.', 'AbortError')); return; }
    const finish = (error?: Error) => {
      window.clearTimeout(timer);
      video.removeEventListener(event, ready);
      video.removeEventListener('error', failed);
      signal.removeEventListener('abort', cancelled);
      if (error) reject(error); else resolve();
    };
    const ready = () => finish();
    const failed = () => finish(new Error('The browser could not read this video.'));
    const cancelled = () => finish(new DOMException('Thumbnail creation cancelled.', 'AbortError'));
    const timer = window.setTimeout(() => finish(new Error('The video frame took too long to load.')), 25000);
    video.addEventListener(event, ready, { once: true });
    video.addEventListener('error', failed, { once: true });
    signal.addEventListener('abort', cancelled, { once: true });
  });
}

export async function createVideoThumbnail(url: string, signal: AbortSignal): Promise<File> {
  const source = new URL(url, window.location.origin);
  if (source.origin !== window.location.origin || !source.pathname.startsWith('/api/media/')) throw new Error('Use an uploaded project video to create a thumbnail.');
  const video = document.createElement('video');
  video.preload = 'metadata';
  video.muted = true;
  video.playsInline = true;
  let canvas: HTMLCanvasElement | null = null;
  try {
    const metadata = waitForVideo(video, 'loadedmetadata', signal);
    video.src = source.href;
    video.load();
    await metadata;
    if (!Number.isFinite(video.duration) || video.duration <= 0 || !video.videoWidth || !video.videoHeight) throw new Error('This video does not contain a supported video frame.');
    const seek = waitForVideo(video, 'seeked', signal);
    video.currentTime = Math.min(1, video.duration / 2);
    await seek;
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) await waitForVideo(video, 'loadeddata', signal);
    if (signal.aborted) throw new DOMException('Thumbnail creation cancelled.', 'AbortError');
    canvas = document.createElement('canvas');
    const scale = Math.min(1, 1280 / video.videoWidth);
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser cannot create a thumbnail.');
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => canvas!.toBlob(value => value ? resolve(value) : reject(new Error('The video frame could not be saved.')), 'image/jpeg', .88));
    if (signal.aborted) throw new DOMException('Thumbnail creation cancelled.', 'AbortError');
    return new File([blob], 'thumbnail.jpg', { type: 'image/jpeg' });
  } finally {
    video.removeAttribute('src');
    video.load();
    video.remove();
    if (canvas) { canvas.width = 0; canvas.height = 0; canvas.remove(); }
  }
}
