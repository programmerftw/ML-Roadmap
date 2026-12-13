import assert from 'node:assert/strict';
import test from 'node:test';
import { resources, phases } from '../src/data/roadmapData.ts';
import { examples, lectures } from '../src/data/examples/index.ts';
import { track, trackUnits, nextStep, pathFor, topics } from '../src/data/inference/index.ts';
import { questions, engineGuide, metricsGuide } from '../src/data/inference/reference.ts';
import { cacheGiB, sampleWeights, schedule } from '../src/data/inference/simulations.ts';

test('each core lesson has a worked example and each phase has a video', () => {
  assert.deepEqual(Object.keys(examples).sort(), resources.map(r => r.lesson.id).sort());
  assert.deepEqual(lectures.map(video => video.phase.id), phases.map(p => p.id));
});

test('every phase has a watch guide, exercises, worked solutions and stable navigation', () => {
  assert.equal(track.length, 12);
  assert.equal(topics.length, track.length);
  const paths = new Set(trackUnits.map(unit => unit.path));
  assert.equal(paths.size, trackUnits.length);
  for (const phase of track) {
    assert.ok(phase.sources.some(source => source.format === 'Video'));
    assert.ok(phase.sources.every(source => new URL(source.url).protocol === 'https:' && source.focus));
    assert.ok(phase.lessons.every(lesson => lesson.body.length >= 2 && lesson.example && lesson.question && lesson.answer));
    assert.ok(paths.has(pathFor(phase, 'lab')) && phase.lab.steps.length >= 2);
  }
  for (const [, slug] of questions) assert.ok(paths.has(`/inference/${slug}`), slug);
  assert.equal(engineGuide.length, 8);
  assert.equal(metricsGuide.length, 9);
});

test('resume skips completed work, wraps to gaps and stops at completion', () => {
  const paths = trackUnits.map(unit => unit.path);
  assert.equal(nextStep([], '')?.path, paths[0]);
  assert.equal(nextStep([paths[5]], paths[5])?.path, paths[6]);
  assert.equal(nextStep(paths.slice(1), paths.at(-1))?.path, paths[0]);
  assert.equal(nextStep(paths, paths.at(-1)), undefined);
});

test('KV cache counts both tensors, active sequences and precision', () => {
  assert.equal(cacheGiB(4096, 1, 16), .5);
  assert.equal(cacheGiB(4096, 8, 16), 4);
  assert.equal(cacheGiB(8192, 8, 4), 2);
});

test('top-p retains the boundary token and renormalizes after temperature scaling', () => {
  assert.deepEqual(sampleWeights([1, 3, 0], 1, .5), [0, 1, 0]);
  const result = sampleWeights([0, 0, 0, 0], 1, .5);
  assert.deepEqual(result, [.5, .5, 0, 0]);
  assert.ok(sampleWeights([0, 2], .3, 1)[1] > sampleWeights([0, 2], 1, 1)[1]);
});

test('continuous batches recycle slots early without dropping or duplicating tokens', () => {
  const lengths = [2, 7, 3, 4, 1, 3];
  const fixed = schedule(lengths, 2, false);
  const rolling = schedule(lengths, 2, true);
  assert.ok(rolling.length < fixed.length);
  for (const ticks of [fixed, rolling]) {
    assert.ok(ticks.every(tick => tick.length <= 2 && tick.length === new Set(tick).size));
    lengths.forEach((length, i) => assert.equal(ticks.filter(tick => tick.includes(i)).length, length));
  }
});
