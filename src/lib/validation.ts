import { z } from 'zod';
import { categories } from './types';
import { siteContentSchema } from './site-content-schema';
import { parseBlobPath } from './blob-validation';
import { parseCloudinaryPublicId } from './cloudinary-validation';
const text = (max: number) => z.string().trim().max(max);
const webUrl = z.string().url().max(2000).refine(value => new URL(value).protocol === 'https:', 'Use a secure HTTPS link.');
const position = z.number().int().min(0).max(10000);
const categoryOrderSchema = z.object({
  'AI Video Production': position.optional(), 'Commercial Advertising': position.optional(),
  'Cinematic Films': position.optional(), 'Brand Storytelling': position.optional(),
  'Video Editing': position.optional(), 'Documentaries': position.optional(), 'Images & Design': position.optional(),
}).strict();
export const projectReorderSchema = z.object({
  ids: z.array(text(100).regex(/^[\w-]+$/)).max(150), category: z.enum(categories).optional(),
}).strict();
export const mediaSchema = z.object({
  kind: z.enum(['upload', 'youtube', 'vimeo']), url: z.string().max(2000),
  publicId: z.string().max(300).optional(), resourceType: z.enum(['video','image','raw']).optional(),
  format: text(20).optional(), deliveryType: z.literal('authenticated').optional(), storageProvider: z.enum(['blob', 'cloudinary']).optional()
}).strict().superRefine((m, ctx) => {
  if (m.kind === 'upload') {
    if (!m.publicId) ctx.addIssue({ code: 'custom', message: 'Upload a file first.' });
    if (m.storageProvider === 'blob') { try { parseBlobPath(m.publicId); } catch { ctx.addIssue({ code: 'custom', message: 'The upload destination is invalid.' }); } }
    if (m.storageProvider === 'cloudinary') { try { parseCloudinaryPublicId(m.publicId); } catch { ctx.addIssue({ code: 'custom', message: 'The upload destination is invalid.' }); } }
    return;
  }
  if (m.storageProvider) ctx.addIssue({ code: 'custom', message: 'Only uploaded files can use private storage.' });
  try {
    const url = new URL(m.url);
    const hosts = m.kind === 'youtube' ? ['youtube.com','www.youtube.com','youtu.be','www.youtube-nocookie.com'] : ['vimeo.com','www.vimeo.com','player.vimeo.com'];
    if (url.protocol !== 'https:' || !hosts.includes(url.hostname)) throw new Error();
    const valid = m.kind === 'youtube' ? (url.hostname === 'youtu.be' ? /^\/[\w-]{11}$/.test(url.pathname) : /^[\w-]{11}$/.test(url.searchParams.get('v') ?? '') || /^\/embed\/[\w-]{11}$/.test(url.pathname) || /^\/shorts\/[\w-]{11}$/.test(url.pathname)) : /\/(?:video\/)?\d+\/?$/.test(url.pathname);
    if (!valid) throw new Error();
  } catch { ctx.addIssue({ code: 'custom', message: 'Use a valid YouTube or Vimeo video link.' }); }
});
export const projectSchema = z.object({
  id: text(100).regex(/^[\w-]+$/), title: text(160).min(1), slug: text(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: text(6000), category: z.enum(categories),
  categories: z.array(z.enum(categories)).min(1).max(categories.length).optional(), categoryOrder: categoryOrderSchema.optional(),
  tools: z.array(text(100).min(1)).max(40),
  date: text(30), client: text(160), credits: text(2000), video: mediaSchema.nullable(),
  image: mediaSchema.refine(m => m.kind === 'upload' && m.resourceType === 'image', 'Upload a project image.').nullable().default(null), thumbnail: mediaSchema.nullable(),
  published: z.boolean(), featured: z.boolean(), order: z.number().int().min(0).max(10000),
  createdAt: text(40), updatedAt: text(40)
}).strict().superRefine((p, ctx) => {
  if (p.categories && new Set(p.categories).size !== p.categories.length) ctx.addIssue({ code: 'custom', path: ['categories'], message: 'Select each category only once.' });
  if (p.categories && p.category !== p.categories[0]) ctx.addIssue({ code: 'custom', path: ['category'], message: 'The main category must match the first selected category.' });
  if (p.published && !p.video && !p.image) ctx.addIssue({ code: 'custom', path: ['video'], message: 'Add a video or image before publishing.' });
  if (p.video && p.image) ctx.addIssue({ code: 'custom', path: ['image'], message: 'Choose a video or an image for this project.' });
  if (p.video?.kind === 'upload' && p.video.resourceType !== 'video') ctx.addIssue({ code: 'custom', path: ['video'], message: 'Upload an MP4 video for this field.' });
});
export const profileSchema = z.object({
  name: text(100).min(1), title: text(160).min(1), headline: text(240).min(1), intro: text(1000), about: text(12000),
  location: text(150), email: z.string().email().max(254), whatsapp: text(30).regex(/^\+?[\d ()-]*$/),
  linkedin: z.union([z.literal(''), webUrl.refine(v => ['linkedin.com','www.linkedin.com'].includes(new URL(v).hostname), 'Use a LinkedIn URL.')]),
  availability: text(500), available: z.boolean(), photo: mediaSchema.nullable(), cv: mediaSchema.nullable(),
  experience: z.array(z.object({ organisation: text(160), period: text(80), description: text(2000) }).strict()).max(25),
  education: z.array(z.object({ qualification: text(200), institution: text(160), year: text(30) }).strict()).max(15),
  skills: z.array(text(100)).max(60), tools: z.array(z.object({ group: text(100), items: z.array(text(100)).max(40) }).strict()).max(20),
  showreelProjectId: text(100).nullable(), siteContent: siteContentSchema.optional()
}).strict();
export const contactSchema = z.object({
  name: text(120).min(2), email: z.string().email().max(254), subject: text(200).min(2),
  message: text(6000).min(20), website: text(500).optional(), startedAt: z.number().optional()
});
