import type { Media, Project } from './types';

type ProjectMedia = Pick<Project, 'published' | 'video'> & { image?: Media | null; thumbnail?: Media | null };

export function isPublicProject(project: ProjectMedia): boolean {
  return project.published && Boolean(project.video || project.image);
}

export function projectHasPublicMediaReference(project: ProjectMedia, matches: (media: Media | null) => boolean): boolean {
  return isPublicProject(project) && [project.video, project.image ?? null, project.thumbnail ?? null].some(matches);
}
