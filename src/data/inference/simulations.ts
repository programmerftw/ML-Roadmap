// A 32-layer example with 8 KV heads, 128 channels, no paging or prefix sharing.
export function cacheGiB(tokens: number, sequences: number, bits: number) {
  return 2 * 32 * 8 * 128 * (bits / 8) * tokens * sequences / 2 ** 30;
}

export function sampleWeights(logits: number[], temperature: number, topP: number) {
  const maximum = Math.max(...logits);
  const values = logits.map(logit => Math.exp((logit - maximum) / temperature));
  const total = values.reduce((sum, value) => sum + value, 0);
  const kept = new Set<number>();
  let mass = 0;
  for (const i of values.map((_, i) => i).sort((a, b) => values[b] - values[a])) {
    kept.add(i);
    mass += values[i];
    if (mass >= topP * total) break;
  }
  return values.map((value, i) => kept.has(i) ? value / mass : 0);
}

// All requests wait at tick zero. Each active request emits one token per tick.
export function schedule(lengths: number[], slots: number, continuous: boolean) {
  const remaining = [...lengths];
  const ticks: number[][] = [];
  let next = 0;
  let live: number[] = [];
  while (live.length || next < lengths.length) {
    if (continuous || !live.length) {
      while (live.length < slots && next < lengths.length) live.push(next++);
    }
    ticks.push([...live]);
    live = live.filter(i => --remaining[i] > 0);
  }
  return ticks;
}
