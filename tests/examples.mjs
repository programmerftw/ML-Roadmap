import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { examples } from '../src/data/examples/index.ts';
import { track } from '../src/data/inference/index.ts';

const programs = [
  ...Object.entries(examples),
  ...track.map(phase => [`${phase.id}-lab`, phase.lab]),
];
for (const [name, { python, output }] of programs) {
  const run = spawnSync('python3', ['-I', '-'], { input: python, encoding: 'utf8', timeout: 5000 });
  if (run.error) throw run.error;
  assert.equal(run.status, 0, `${name}: ${run.stderr}`);
  assert.equal(run.stdout.trimEnd(), output.trimEnd(), `Output mismatch in ${name}`);
}
console.log(`Verified ${programs.length} Python examples and labs.`);
