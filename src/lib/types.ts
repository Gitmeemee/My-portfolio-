import type { SiteContent } from './site-content';
import type { UploadLimits } from './upload-policy';
export const categories = ['AI Video Production', 'Commercial Advertising', 'Cinematic Films', 'Brand Storytelling', 'Video Editing', 'Documentaries', 'Images & Design'] as const;
export type Category = typeof categories[number];
export type UploadStorage = 'blob' | 'cloudinary' | 'local' | 'unconfigured';
export type Media = {
  kind: 'upload' | 'youtube' | 'vimeo';
  url: string;
  publicId?: string;
  resourceType?: 'video' | 'image' | 'raw';
  format?: string;
  deliveryType?: 'authenticated';
  storageProvider?: 'blob' | 'cloudinary';
};
export type Project = {
  id: string; title: string; slug: string; description: string; category: Category;
  categories?: Category[]; categoryOrder?: Partial<Record<Category, number>>;
  tools: string[]; date: string; client: string; credits: string;
  video: Media | null; image: Media | null; thumbnail: Media | null;
  published: boolean; featured: boolean; order: number; createdAt: string; updatedAt: string;
};
export type Profile = {
  name: string; title: string; headline: string; intro: string; about: string;
  location: string; email: string; whatsapp: string; linkedin: string;
  availability: string; available: boolean; photo: Media | null; cv: Media | null;
  experience: { organisation: string; period: string; description: string }[];
  education: { qualification: string; institution: string; year: string }[];
  skills: string[]; tools: { group: string; items: string[] }[];
  showreelProjectId: string | null;
  siteContent?: SiteContent;
};
export type Activity = { id: string; message: string; at: string };
export type PortfolioData = { profile: Profile; projects: Project[]; activity: Activity[] };
export type PublicData = { profile: Profile; projects: Project[] };
export type AdminStatus = { authenticated: boolean; configured: boolean; mode: 'local' | 'firebase' | 'unconfigured'; cloudinary: boolean; storage?: UploadStorage; uploadLimits?: UploadLimits; firebase?: { apiKey: string; authDomain: string; projectId: string; appId: string } };
