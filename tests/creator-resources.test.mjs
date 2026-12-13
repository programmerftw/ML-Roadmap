import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { avbVideos } from '../src/data/avbVideos.ts';
import { avbCompanions } from '../src/data/avbCompanions.ts';
import { creatorGroups, creatorResources, resourcesForLesson } from '../src/data/creatorResources.ts';
import { bookmarkUrls, findResources } from '../src/data/resourceLibrary.ts';
import { resourceStructuredData } from '../src/data/resourceSeo.ts';
import { units } from '../src/data/roadmapData.ts';
import { trackUnits } from '../src/data/inference/index.ts';

const audit = JSON.parse(readFileSync(new URL('../docs/avb-public-sources.json', import.meta.url), 'utf8'));
const sourceById = new Map(audit.publicVideos.map(item => [item.id, item]));

test('every added video has public playback evidence and retains the original metadata', () => {
  for (const [id, metadata] of Object.entries(avbVideos)) {
    const source = sourceById.get(id);
    assert.ok(source, `No public evidence for ${id}`);
    assert.equal(source.access, 'public');
    assert.equal(source.playerStatus, 'OK');
    assert.equal(metadata.title, source.title);
    assert.equal(metadata.seconds, source.durationSeconds);
  }
  const videos = creatorResources.filter(item => item.format === 'Video');
  for (const item of videos) {
    const url = new URL(item.url);
    const source = sourceById.get(url.searchParams.get('v'));
    assert.ok(source?.includedInCurriculum, `Unverified or excluded video: ${item.url}`);
    assert.equal(item.url, source.url);
    assert.equal(item.title, source.title);
  }
  assert.deepEqual(videos.map(item => item.url).sort(),
    audit.publicVideos.filter(item => item.includedInCurriculum).map(item => item.url).sort());
});

test('resources have unique anchors, public source URLs and existing curriculum destinations', () => {
  const routes = new Set([...units, ...trackUnits].map(unit => unit.path));
  const groups = new Set(creatorGroups.map(group => group.id));
  assert.equal(groups.size, creatorGroups.length);
  assert.equal(new Set(creatorResources.map(item => item.id)).size, creatorResources.length);
  assert.equal(new Set(creatorResources.map(item => item.url)).size, creatorResources.length);
  for (const group of creatorGroups) {
    assert.ok(group.items.length && routes.has(group.href), group.id);
  }
  for (const item of creatorResources) {
    const url = new URL(item.url);
    assert.equal(url.protocol, 'https:');
    assert.ok(['www.youtube.com', 'github.com', 'mechinterp.neuralavb.com', 'vision.neuralavb.com'].includes(url.hostname));
    assert.ok(item.focus && item.prerequisites && item.author, item.id);
    assert.ok(bookmarkUrls.includes(item.url), `Bookmark would be dropped on reload: ${item.id}`);
    assert.ok(item.lessons.every(path => routes.has(path)), item.id);
  }
  for (const companion of avbCompanions) {
    assert.ok(groups.has(companion.group));
    assert.ok(creatorGroups.find(group => group.id === companion.group).items.includes(companion));
    const source = audit.publicCompanions.find(item => item.id === companion.id);
    assert.ok(source?.evidence, `No public source evidence for ${companion.id}`);
    assert.equal(source.access, 'public');
    assert.equal(source.url, companion.url);
  }
});

test('prerequisites and series retain their order in the curation and lesson recommendations', () => {
  const ids = creatorResources.map(item => item.id);
  const sequence = ['Qpx6WD0qekQ', 'B8Ur62D3J3U', 'gvZIUEL6Ruc', 'qQwg2nFtZ1Y', 'kxypcfrkUBI'];
  for (let i = 1; i < sequence.length; i++) {
    assert.ok(ids.indexOf(`avb-${sequence[i - 1]}`) < ids.indexOf(`avb-${sequence[i]}`));
  }
  const grpo = resourcesForLesson('/journey/fine-tuning/grpo').map(item => item.id);
  assert.ok(grpo.indexOf('avb-Qpx6WD0qekQ') < grpo.indexOf('avb-kxypcfrkUBI'));
  assert.deepEqual(resourcesForLesson('/inference/pytorch/eager-dispatch'), []);
  assert.deepEqual(resourcesForLesson('/journey/foundations/python'), []);
});

test('creator searches support handles, multiple words, phase filtering and saved resources', () => {
  for (const query of ['avb_fj', 'neural_avb', 'Avishek Biswas']) {
    const matches = findResources(new URLSearchParams({ q: query, creator: 'avb' }), []);
    assert.equal(matches.length, creatorResources.length);
  }
  const attention = findResources(new URLSearchParams({ q: 'AVB attention', format: 'Video', phase: 'transformers' }), []);
  assert.ok(attention.length > 0);
  assert.ok(attention.every(item => item.creator === 'avb' && item.key === 'transformers' && item.format === 'Video'));
  const pytorch = creatorResources.find(item => item.id === 'avb-_fZwxh2aro8');
  const saved = findResources(new URLSearchParams('saved=1&creator=avb'), [pytorch.url, 'https://unlisted.example']);
  assert.deepEqual(saved.map(item => item.url), [pytorch.url]);
  assert.deepEqual(findResources(new URLSearchParams('saved=1&creator=avb'), []), []);
  const inference = findResources(new URLSearchParams('creator=avb&phase=inference'), []);
  assert.ok(inference.length > 0 && inference.every(item => item.key.startsWith('inference-')));
  const exploration = findResources(new URLSearchParams('creator=avb&phase=exploration'), []);
  assert.ok(exploration.length > 0 && exploration.every(item => item.lessons.length === 0));
});

test('library browses in curriculum order and boosts recommendations within relevant topics', () => {
  const all = findResources(new URLSearchParams(), []);
  assert.equal(new Set(all.map(item => item.url)).size, all.length);
  assert.equal(all[0].key, 'foundations');
  const deepLearning = findResources(new URLSearchParams('phase=deep-learning'), []);
  assert.equal(deepLearning[0].priority, 2);
  const attentionUrl = 'https://www.youtube.com/watch?v=frosrL1CEhw';
  for (const phase of ['transformers', 'inference-transformers']) {
    const matches = findResources(new URLSearchParams({ phase }), []);
    assert.equal(matches.filter(item => item.url === attentionUrl).length, 1);
  }
  assert.equal(findResources(new URLSearchParams('q=KV%20cache'), [])[0].title.toLowerCase().includes('kv cache'), true);
});

test('search-engine collection describes the whole library with accurate source attribution', () => {
  const items = findResources(new URLSearchParams(), []);
  const structured = resourceStructuredData('https://study.example');
  assert.equal(structured.url, 'https://study.example/resources');
  assert.equal(structured.mainEntity.numberOfItems, items.length);
  assert.ok(items.length > creatorResources.length);
  assert.deepEqual(structured.mainEntity.itemListElement.map(item => item.item.url), items.map(item => item.url));
  for (const [index, entry] of structured.mainEntity.itemListElement.entries()) {
    assert.equal(entry.position, index + 1);
    assert.equal(entry.item.name, items[index].title);
    assert.equal(entry.item.creditText, items[index].author);
    if (items[index].creator === 'avb') {
      assert.equal(entry.item.author.name, 'Avishek Biswas');
      assert.equal(entry.item.isAccessibleForFree, true);
    }
  }
  assert.equal(resourceStructuredData('').url, undefined);
  const matches = findResources(new URLSearchParams('q=attention&format=Video'), []);
  assert.deepEqual(resourceStructuredData('', matches).mainEntity.itemListElement.map(item => item.item.url), matches.map(item => item.url));
});
