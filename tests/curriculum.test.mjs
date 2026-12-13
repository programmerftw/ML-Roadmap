import assert from 'node:assert/strict';
import test from 'node:test';
import { checks } from '../src/data/checks.ts';
import { phases, resources, units } from '../src/data/roadmapData.ts';

test('each phase has unique lesson routes followed by one project', () => {
  assert.equal(new Set(units.map(unit => unit.path)).size, units.length);
  for (const phase of phases) {
    assert.ok(phase.lessons.length > 0);
    const paths = units.filter(unit => unit.phase === phase).map(unit => unit.path);
    assert.deepEqual(paths, [...phase.lessons.map(lesson => lesson.id), 'project']
      .map(id => `/journey/${phase.id}/${id}`));
    assert.ok(phase.project.goal && phase.project.steps.length);
  }
});

test('bookmark keys are distinct HTTPS URLs', () => {
  const urls = resources.map(resource => new URL(resource.url));
  assert.ok(urls.every(url => url.protocol === 'https:'));
  assert.equal(new Set(urls.map(url => url.href)).size, resources.length);
});

test('every lesson has its own exercise and answerable quick check', () => {
  assert.deepEqual(resources.map(item => item.lesson.id).sort(), Object.keys(checks).sort());
  for (const { lesson } of resources) {
    const { question, choices, correct, explanation } = checks[lesson.id];
    assert.ok(lesson.exercise && lesson.insight && question && explanation, lesson.id);
    assert.equal(new Set(choices).size, 3, lesson.id);
    assert.ok(choices[correct], lesson.id);
  }
});
