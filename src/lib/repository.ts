import 'server-only';
import { cache } from 'react';
import { createHash, randomUUID } from 'node:crypto';
import { database, firebaseConfigured } from './firebase-admin';
import { changeLocal, localEnabled, readLocal } from './local-store';
import { initialData } from './seed';
import type { Media, PortfolioData, Profile, Project, PublicData } from './types';
import { HttpError } from './http';
import { isPublicProject, projectHasPublicMediaReference } from './project-media';
import { getProjectCategories, orderedProjects } from './project-organization';
export function mediaKey(media: Media) { return createHash('sha256').update(media.publicId ?? media.url).digest('hex').slice(0, 40); }
export function presentMedia(media: Media | null): Media | null {
  return media?.kind === 'upload' ? { ...media, url: `/api/media/${mediaKey(media)}` } : media;
}
function presentProject(project: Project): Project {
  const categories = getProjectCategories(project);
  return { ...project, category: categories[0], categories, video: presentMedia(project.video), image: presentMedia(project.image ?? null), thumbnail: presentMedia(project.thumbnail) };
}
function presentProfile(profile: Profile): Profile { return { ...profile, cv: presentMedia(profile.cv), photo: presentMedia(profile.photo) }; }
export async function readData(): Promise<PortfolioData> {
  if (firebaseConfigured()) {
    const record = await database().doc('portfolio/site').get();
    return record.exists ? record.data() as PortfolioData : initialData();
  }
  if (localEnabled()) return readLocal('portfolio', initialData);
  return initialData();
}
export async function getAdminData(): Promise<PortfolioData> {
  const data = await readData();
  return { ...data, profile: presentProfile(data.profile), projects: data.projects.map(presentProject) };
}
export const getPublicData = cache(async (): Promise<PublicData> => {
  const data = await readData();
  const projects = orderedProjects(data.projects.filter(isPublicProject)).map(presentProject);
  const profile = presentProfile(data.profile);
  if (!projects.some(p => p.id === profile.showreelProjectId && p.video)) profile.showreelProjectId = null;
  return { profile, projects };
});
export async function getPublicProject(slug: string) { return (await getPublicData()).projects.find(p => p.slug === slug) ?? null; }
export async function changeData(change: (data: PortfolioData) => PortfolioData): Promise<PortfolioData> {
  if (firebaseConfigured()) {
    return database().runTransaction(async tx => {
      const ref = database().doc('portfolio/site');
      const snapshot = await tx.get(ref);
      const next = change(snapshot.exists ? snapshot.data() as PortfolioData : initialData());
      // A bounded document prevents unbounded payloads and Firestore's 1 MiB limit.
      if (Buffer.byteLength(JSON.stringify(next)) > 750_000) throw new HttpError(400, 'Your portfolio is approaching its current data limit. Reduce long descriptions before adding more projects.');
      tx.set(ref, next);
      return next;
    });
  }
  if (!localEnabled()) throw new HttpError(503, 'Connect Firebase before saving changes.');
  return changeLocal('portfolio', initialData, change);
}
export function activity(data: PortfolioData, message: string): PortfolioData {
  return { ...data, activity: [{ id: randomUUID(), message, at: new Date().toISOString() }, ...data.activity].slice(0, 60) };
}
export type UploadRecord = { media: Media; purpose: 'video'|'image'|'thumbnail'|'photo'|'cv'; mime: string; bytes: number; localPath?: string; createdAt: string };
export async function saveUpload(record: UploadRecord) {
  const id = mediaKey(record.media);
  if (firebaseConfigured()) await database().doc(`uploads/${id}`).set(record);
  else await changeLocal<Record<string, UploadRecord>>('uploads', () => ({}), data => ({ ...data, [id]: record }));
}
export async function getUpload(id: string): Promise<UploadRecord | null> {
  if (!/^[a-f0-9]{40}$/.test(id)) return null;
  if (firebaseConfigured()) { const record = await database().doc(`uploads/${id}`).get(); return record.exists ? record.data() as UploadRecord : null; }
  if (localEnabled()) return (await readLocal<Record<string, UploadRecord>>('uploads', () => ({})))[id] ?? null;
  return null;
}
export async function verifyMedia(media: Media | null, purpose: UploadRecord['purpose']) {
  if (!media) return;
  if (media.kind !== 'upload') { if (purpose !== 'video') throw new HttpError(400, 'Upload a file for this field.'); return; }
  const record = await getUpload(mediaKey(media));
  if (!record || record.media.publicId !== media.publicId || record.purpose !== purpose || record.media.storageProvider !== media.storageProvider) throw new HttpError(400, 'This upload could not be verified. Please upload the file again.');
}
export async function publiclyReferenced(id: string) {
  const { profile, projects } = await readData();
  const matches = (m: Media | null) => m?.kind === 'upload' && mediaKey(m) === id;
  return matches(profile.photo) || matches(profile.cv) || projects.some(p => projectHasPublicMediaReference(p, matches));
}
