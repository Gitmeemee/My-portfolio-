import test from 'node:test';
import assert from 'node:assert/strict';
import { initialData } from '../src/lib/seed';
import { categories, type Category, type Project } from '../src/lib/types';
import { applyProjectOrder, getProjectCategories, orderedProjects, prepareProjectOrganization } from '../src/lib/project-organization';
import { projectReorderSchema, projectSchema } from '../src/lib/validation';

const ai: Category = 'AI Video Production';
const editing: Category = 'Video Editing';
const films: Category = 'Cinematic Films';
function project(id: string, order: number, selected: Category[] = [ai]): Project {
  return { ...initialData().projects[0], id, slug: id, title: id, category: selected[0], categories: selected, order };
}
const ids = (projects: readonly Project[]) => projects.map(project => project.id);

test('legacy single-category records retain their category and global display order', () => {
  const legacy = { ...project('dog', 3), categories: undefined };
  assert.deepEqual(getProjectCategories(legacy), [ai]);
  assert.deepEqual(ids(orderedProjects([legacy, project('first', 0)])), ['first', 'dog']);
  assert.deepEqual(ids(orderedProjects([legacy], editing)), []);
  const presented = getProjectCategories(legacy);
  presented.push(editing);
  assert.deepEqual(getProjectCategories(legacy), [ai]);
});

test('one video belongs to multiple categories without duplicating it in All Projects', () => {
  const dog = project('dog', 2, [ai, editing]);
  const items = [dog, project('advert', 0), project('film', 1, [films])];
  assert.deepEqual(ids(orderedProjects(items)), ['advert', 'film', 'dog']);
  assert.deepEqual(ids(orderedProjects(items, ai)), ['advert', 'dog']);
  assert.deepEqual(ids(orderedProjects(items, editing)), ['dog']);
  assert.deepEqual(items.map(item => item.id), ['dog', 'advert', 'film']);
});

test('changing one category order preserves global and other-category positions', () => {
  const original = [project('a', 0, [ai, editing]), project('b', 1, [ai, editing]), project('film', 2, [films])];
  const editingOrder = applyProjectOrder(original, ['b', 'a'], editing);
  assert.deepEqual(ids(orderedProjects(editingOrder, editing)), ['b', 'a']);
  assert.deepEqual(ids(orderedProjects(editingOrder, ai)), ['a', 'b']);
  assert.deepEqual(ids(orderedProjects(editingOrder)), ['a', 'b', 'film']);
  assert.equal(editingOrder[2], original[2]);
  assert.equal(original[0].categoryOrder, undefined);
  const bothOrders = applyProjectOrder(editingOrder, ['a', 'b'], ai);
  const globalOrder = applyProjectOrder(bothOrders, ['film', 'b', 'a']);
  assert.deepEqual(ids(orderedProjects(globalOrder)), ['film', 'b', 'a']);
  assert.deepEqual(ids(orderedProjects(globalOrder, editing)), ['b', 'a']);
  assert.deepEqual(ids(orderedProjects(globalOrder, ai)), ['a', 'b']);
});

test('global reordering preserves category arrangements of legacy and unranked projects', () => {
  const legacyAI = { ...project('legacy-ai', 0), categories: undefined };
  const shared = project('shared', 1, [ai, editing]);
  const legacyEditing = { ...project('legacy-editing', 2, [editing]), categories: undefined };
  const film = project('film', 3, [films]);
  const original = [legacyAI, shared, legacyEditing, film];
  const snapshot = structuredClone(original);
  const reordered = applyProjectOrder(original, ['film', 'legacy-editing', 'shared', 'legacy-ai']);
  assert.deepEqual(ids(orderedProjects(reordered)), ['film', 'legacy-editing', 'shared', 'legacy-ai']);
  assert.deepEqual(ids(orderedProjects(reordered, ai)), ['legacy-ai', 'shared']);
  assert.deepEqual(ids(orderedProjects(reordered, editing)), ['shared', 'legacy-editing']);
  assert.deepEqual(ids(orderedProjects(reordered, films)), ['film']);
  assert.deepEqual(reordered[0].categoryOrder, { [ai]: 0 });
  assert.deepEqual(reordered[1].categoryOrder, { [ai]: 1, [editing]: 0 });
  assert.deepEqual(reordered[2].categoryOrder, { [editing]: 1 });
  assert.deepEqual(original, snapshot);
});

test('global reordering preserves category rank ties before changing their global tie-breaker', () => {
  const first = { ...project('first', 0, [ai, editing]), categoryOrder: { [ai]: 4, [editing]: 0 } };
  const second = { ...project('second', 1, [ai, editing]), categoryOrder: { [ai]: 4, [editing]: 0 } };
  const last = { ...project('last', 2, [ai]), categoryOrder: { [ai]: 8 } };
  const original = [first, second, last];
  const snapshot = structuredClone(original);
  const reordered = applyProjectOrder(original, ['last', 'second', 'first']);
  assert.deepEqual(ids(orderedProjects(reordered)), ['last', 'second', 'first']);
  assert.deepEqual(ids(orderedProjects(reordered, ai)), ['first', 'second', 'last']);
  assert.deepEqual(ids(orderedProjects(reordered, editing)), ['first', 'second']);
  assert.deepEqual(reordered.map(item => item.categoryOrder?.[ai]), [0, 1, 2]);
  assert.deepEqual(original, snapshot);
});

test('category ordering includes drafts and never changes publication or media', () => {
  const published = { ...project('published', 0), published: true, video: { kind: 'youtube' as const, url: 'https://youtu.be/dQw4w9WgXcQ' } };
  const draft = project('draft', 1);
  const reordered = applyProjectOrder([published, draft], ['draft', 'published'], ai);
  assert.equal(reordered[0].published, true);
  assert.equal(reordered[0].video, published.video);
  assert.equal(reordered[1].published, false);
  assert.throws(() => applyProjectOrder([published, draft], ['published'], ai), /Refresh your projects/);
});

test('reorder rejects duplicate, missing, unknown and out-of-category project IDs', () => {
  const items = [project('a', 0), project('b', 1), project('film', 2, [films])];
  for (const order of [['a', 'a'], ['a'], ['a', 'unknown'], ['a', 'film'], ['a', 'b', 'film']]) {
    assert.throws(() => applyProjectOrder(items, order, ai), /Refresh your projects/);
  }
  assert.throws(() => applyProjectOrder(items, ['a', 'b']), /Refresh your projects/);
  assert.throws(() => applyProjectOrder(items, ['a', 'b', 'film'], 'Unrecognised' as Category), /valid category/);
  assert.deepEqual(applyProjectOrder(items, [], editing), items);
});

test('ordinary edits preserve current server ranks despite stale or forged editor ranks', () => {
  const existing = { ...project('dog', 8, [ai, editing]), categoryOrder: { [ai]: 4, [editing]: 0 } };
  const staleEdit = { ...existing, title: 'Updated dog film', order: 0, categoryOrder: { [ai]: 0, [editing]: 10 } };
  const updated = prepareProjectOrganization(staleEdit, existing, [existing, project('other', 9)]);
  assert.equal(updated.title, 'Updated dog film');
  assert.equal(updated.order, 8);
  assert.deepEqual(updated.categoryOrder, { [ai]: 4, [editing]: 0 });
});

test('legacy PATCH payloads preserve existing multiple categories when the primary category is unchanged', () => {
  const existing = { ...project('dog', 2, [ai, editing]), categoryOrder: { [ai]: 3, [editing]: 1 } };
  const { categories: _categories, categoryOrder: _ranks, ...legacyPayload } = existing;
  const updated = prepareProjectOrganization({ ...legacyPayload, published: true }, existing, [existing]);
  assert.deepEqual(updated.categories, [ai, editing]);
  assert.deepEqual(updated.categoryOrder, existing.categoryOrder);
  const changed = prepareProjectOrganization({ ...legacyPayload, category: films }, existing, [existing]);
  assert.deepEqual(changed.categories, [films]);
  assert.deepEqual(changed.categoryOrder, { [films]: 0 });
});

test('adding a category appends its project and removing a category removes only that rank', () => {
  const existing = { ...project('dog', 0), categoryOrder: { [ai]: 2 } };
  const editor = { ...existing, categories: [ai, editing], categoryOrder: { [ai]: 0, [editing]: 0 } };
  const members = [existing, { ...project('edit-first', 1, [editing]), categoryOrder: { [editing]: 5 } }];
  const added = prepareProjectOrganization(editor, existing, members);
  assert.deepEqual(added.categoryOrder, { [ai]: 2, [editing]: 6 });
  const removed = prepareProjectOrganization({ ...added, category: editing, categories: [editing] }, added, [added, members[1]]);
  assert.deepEqual(removed.categories, [editing]);
  assert.deepEqual(removed.categoryOrder, { [editing]: 6 });
  assert.equal(removed.order, 0);
});

test('new projects append after existing global and selected category orders', () => {
  const existing = { ...project('existing', 7, [ai, editing]), categoryOrder: { [ai]: 3, [editing]: 11 } };
  const created = prepareProjectOrganization({ ...project('new', 0, [ai, editing]), categoryOrder: { [ai]: 0, [editing]: 0 } }, undefined, [existing]);
  assert.equal(created.order, 8);
  assert.deepEqual(created.categoryOrder, { [ai]: 4, [editing]: 12 });
  assert.deepEqual(prepareProjectOrganization(project('first', 5), undefined, []).categoryOrder, { [ai]: 0 });
});

test('only own valid category ranks affect ordering', () => {
  const inherited = Object.create({ [ai]: 0 }) as Project['categoryOrder'];
  const dog = { ...project('dog', 5), categoryOrder: inherited };
  assert.deepEqual(ids(orderedProjects([dog, project('first', 1)], ai)), ['first', 'dog']);
  const invalid = { ...project('dog', 5), categoryOrder: { [ai]: -1 } };
  assert.deepEqual(ids(orderedProjects([invalid, project('first', 1)], ai)), ['first', 'dog']);
});

test('project schema accepts legacy and unique multiple categories with bounded known ranks', () => {
  const { categories: _categories, ...legacy } = project('legacy', 0);
  assert.equal(projectSchema.safeParse(legacy).success, true);
  assert.equal(projectSchema.safeParse({ ...project('dog', 0, [ai, editing]), categoryOrder: { [ai]: 2, [editing]: 0 } }).success, true);
  for (const changes of [
    { categories: [] }, { categories: [ai, ai] }, { categories: [editing, ai] }, { categories: ['Unrecognised'] },
    { categories: [...categories, ai] }, { categoryOrder: { Unknown: 0 } }, { categoryOrder: { [ai]: -1 } },
    { categoryOrder: { [ai]: 0.5 } }, { categoryOrder: { [ai]: 10001 } },
  ]) assert.equal(projectSchema.safeParse({ ...project('dog', 0), ...changes }).success, false, JSON.stringify(changes));
});

test('reorder payloads accept only bounded IDs and a known category', () => {
  assert.equal(projectReorderSchema.safeParse({ ids: ['dog'] }).success, true);
  assert.equal(projectReorderSchema.safeParse({ ids: ['dog'], category: editing }).success, true);
  for (const value of [
    { ids: ['dog'], category: 'all' }, { ids: ['../dog'] }, { ids: [1] },
    { ids: ['dog'], published: true }, { ids: Array.from({ length: 151 }, (_, index) => `p${index}`) },
  ]) assert.equal(projectReorderSchema.safeParse(value).success, false);
});
