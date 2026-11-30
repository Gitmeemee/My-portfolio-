import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultSiteContent, getSiteContent } from '../src/lib/site-content';
import { siteContentSchema } from '../src/lib/site-content-schema';

test('the default wording is a complete valid site configuration', () => {
  assert.equal(siteContentSchema.safeParse(defaultSiteContent).success, true);
  assert.deepEqual(getSiteContent({}), defaultSiteContent);
});

test('site wording requires every section and field', () => {
  for (const value of [undefined, null, {}, { home: {} }, { ...defaultSiteContent, footer: undefined }, { ...defaultSiteContent, home: { ...defaultSiteContent.home, artCaption: undefined } }]) {
    assert.equal(siteContentSchema.safeParse(value).success, false);
  }
});

test('unknown fields are rejected at every editable nesting level', () => {
  for (const value of [
    { ...defaultSiteContent, administrator: true },
    { ...defaultSiteContent, footer: { ...defaultSiteContent.footer, redirectUrl: 'https://example.invalid' } },
    { ...defaultSiteContent, home: { ...defaultSiteContent.home, services: [{ ...defaultSiteContent.home.services[0], html: '<script>example</script>' }, ...defaultSiteContent.home.services.slice(1)] } }
  ]) assert.equal(siteContentSchema.safeParse(value).success, false);
});

test('blank, oversized and non-string wording is rejected', () => {
  for (const changes of [
    { artWordOne: 'a'.repeat(19) }, { artLabel: 'a'.repeat(121) },
    { workHeading: 'a'.repeat(241) }, { workEmptyDescription: 'a'.repeat(2001) },
    { workHeading: '   ' }, { workHeading: 123 }
  ]) assert.equal(siteContentSchema.safeParse({ ...defaultSiteContent, home: { ...defaultSiteContent.home, ...changes } }).success, false);
});

test('service lists have bounded counts and validated descriptions', () => {
  const home = defaultSiteContent.home;
  const expertise = defaultSiteContent.expertise;
  for (const services of [[], home.services.slice(0, 2), [...home.services, home.services[0]]]) {
    assert.equal(siteContentSchema.safeParse({ ...defaultSiteContent, home: { ...home, services } }).success, false);
  }
  assert.equal(siteContentSchema.safeParse({ ...defaultSiteContent, expertise: { ...expertise, services: expertise.services.slice(0, 3) } }).success, false);
  assert.equal(siteContentSchema.safeParse({ ...defaultSiteContent, home: { ...home, services: [{ ...home.services[0], description: 'a'.repeat(2001) }, ...home.services.slice(1)] } }).success, false);
});

test('invalid stored wording falls back to an independent copy of the defaults', () => {
  for (const siteContent of [null, { home: { artWordOne: 'Incomplete' } }, { ...defaultSiteContent, unrecognised: true }]) {
    const result = getSiteContent({ siteContent });
    assert.deepEqual(result, defaultSiteContent);
    assert.notEqual(result, defaultSiteContent);
    assert.notEqual(result.home.services, defaultSiteContent.home.services);
    result.home.services[0].title = 'Changed fallback';
    assert.notEqual(defaultSiteContent.home.services[0].title, 'Changed fallback');
  }
});

test('valid custom wording is retained and normalised without mutating stored input', () => {
  const custom = structuredClone(defaultSiteContent);
  custom.footer.heading = '  Discuss a new project.  ';
  const result = getSiteContent({ siteContent: custom });
  assert.equal(result.footer.heading, 'Discuss a new project.');
  assert.equal(custom.footer.heading, '  Discuss a new project.  ');
  assert.notEqual(result.footer.heading, defaultSiteContent.footer.heading);
});
