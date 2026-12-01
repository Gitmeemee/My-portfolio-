import { categories, type Category, type Project } from './types';

const maximumPosition = 10_000;
type Membership = Pick<Project, 'category' | 'categories'>;

export function isProjectCategory(value: unknown): value is Category {
  return typeof value === 'string' && categories.some(category => category === value);
}

export function getProjectCategories(project: Membership): Category[] {
  const selected = Array.isArray(project.categories) ? [...new Set(project.categories.filter(isProjectCategory))] : [];
  return selected.length ? selected : [isProjectCategory(project.category) ? project.category : categories[0]];
}

function validPosition(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= maximumPosition;
}

function categoryPosition(project: Project, category: Category): number {
  const descriptor = project.categoryOrder && Object.getOwnPropertyDescriptor(project.categoryOrder, category);
  const value = descriptor && 'value' in descriptor ? descriptor.value : undefined;
  return validPosition(value) ? value : project.order;
}

export function orderedProjects(projects: readonly Project[], category?: Category): Project[] {
  const selected = category ? projects.filter(project => getProjectCategories(project).includes(category)) : [...projects];
  return selected.sort((a, b) => (category ? categoryPosition(a, category) - categoryPosition(b, category) : 0) || a.order - b.order);
}

export class ProjectOrganizationError extends Error {}

function nextPosition(positions: number[]): number {
  const position = positions.reduce((maximum, current) => Math.max(maximum, current), -1) + 1;
  if (!validPosition(position)) throw new ProjectOrganizationError('Reorder your projects before adding another position.');
  return position;
}

// The server computes these fields from its latest data, never from an editor's stale ranks.
export function prepareProjectOrganization(project: Project, existing: Project | undefined, projects: readonly Project[]): Project {
  const selected = existing && project.categories === undefined && project.category === existing.category
    ? getProjectCategories(existing) : getProjectCategories(project);
  const previous = existing ? getProjectCategories(existing) : [];
  const categoryOrder: Partial<Record<Category, number>> = {};
  for (const category of selected) {
    categoryOrder[category] = existing && previous.includes(category) ? categoryPosition(existing, category)
      : nextPosition(projects.filter(item => item.id !== project.id && getProjectCategories(item).includes(category)).map(item => categoryPosition(item, category)));
  }
  return {
    ...project, category: selected[0], categories: selected, categoryOrder,
    order: existing ? existing.order : nextPosition(projects.map(item => item.order)),
  };
}

export function applyProjectOrder(projects: readonly Project[], ids: readonly string[], category?: Category): Project[] {
  if (category !== undefined && !isProjectCategory(category)) throw new ProjectOrganizationError('Choose a valid category.');
  const members = category ? projects.filter(project => getProjectCategories(project).includes(category)) : projects;
  const ranks = new Map(ids.map((id, index) => [id, index]));
  if (ids.length > 150 || ids.some(id => typeof id !== 'string') || ids.length !== members.length || ranks.size !== ids.length || members.some(project => !ranks.has(project.id))) {
    throw new ProjectOrganizationError('Refresh your projects and try again.');
  }
  const categoryRanks = new Map<string, Partial<Record<Category, number>>>();
  if (!category) {
    // Capture each category before changing the global tie-breaker or legacy fallback.
    for (const selected of categories) {
      orderedProjects(projects, selected).forEach((project, index) => {
        const positions = categoryRanks.get(project.id) ?? {};
        positions[selected] = index;
        categoryRanks.set(project.id, positions);
      });
    }
  }
  return projects.map(project => {
    const rank = ranks.get(project.id);
    if (rank === undefined) return project;
    return category ? { ...project, categoryOrder: { ...project.categoryOrder, [category]: rank } }
      : { ...project, order: rank, categoryOrder: { ...project.categoryOrder, ...categoryRanks.get(project.id) } };
  });
}
