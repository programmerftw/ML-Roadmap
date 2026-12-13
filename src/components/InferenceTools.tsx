import { useState } from 'react';
import { ArrowUpRight, Cpu, RotateCcw } from 'lucide-react';
import { engineGuide, metricsGuide } from '../data/inference/reference';
import { cacheGiB, sampleWeights, schedule } from '../data/inference/simulations';

export function CacheEstimator() {
  const [length, setLength] = useState(12);
  const [batch, setBatch] = useState(8);
  const [bits, setBits] = useState(16);
  const tokens = 2 ** length;
  const gib = cacheGiB(tokens, batch, bits);
  return <section className="memory-panel">
    <div className="flex-line">
      <h2><Cpu size={18} /> KV cache estimator</h2>
      <button aria-label="Reset cache estimator" className="icon" onClick={() => {
        setLength(12); setBatch(8); setBits(16);
      }}><RotateCcw /></button>
    </div>
    <div className="flex-line memory-output">
      <output aria-live="polite">{Number(gib.toFixed(3))} <span>GiB</span></output>
      <select aria-label="KV precision" value={bits} onChange={event => setBits(Number(event.target.value))}>
        {[16, 8, 4].map(n => <option key={n} value={n}>{n}-bit KV</option>)}
      </select>
    </div>
    <div className="memory-blocks" aria-hidden="true">
      {Array.from({ length: 32 }, (_, i) =>
        <i key={i} style={{ opacity: i < batch ? 1 : .12, height: `${12 + length * 2 + (bits / 2)}px` }} />)}
    </div>
    <label><span>Tokens per sequence <b>{tokens.toLocaleString('en-US')}</b></span>
      <input type="range" min="8" max="16" aria-valuetext={`${tokens} tokens`} value={length} onChange={event => setLength(Number(event.target.value))} />
    </label>
    <label><span>Active sequences <b>{batch}</b></span>
      <input type="range" min="1" max="32" value={batch} onChange={event => setBatch(Number(event.target.value))} />
    </label>
    <details>
      <summary>How the estimate works</summary>
      <p>Each bar represents one sequence. Count 2 tensors (K and V) × 32 layers × 8 KV heads × 128 channels × tokens × sequences × bits / 8. Divide bytes by 2³⁰ for GiB.</p>
      <p>This example excludes weights, scales, allocator overhead and prefix sharing. It estimates storage, not speed.</p>
    </details>
  </section>;
}

function Sampling() {
  const [temperature, changeTemperature] = useState(1);
  const [p, changeP] = useState(.9);
  const weights = sampleWeights([3, 2.6, 1.7, .8, .2], temperature, p);
  return <section className="interactive">
    <h2>Which tokens survive?</h2>
    <p>Use the same five logits [3, 2.6, 1.7, 0.8, 0.2]. Adjust temperature before applying top-p. The bars show probabilities after renormalizing.</p>
    <label><span>Temperature <b>{temperature.toFixed(1)}</b></span><input type="range" min=".1" max="2" step=".1" value={temperature} onChange={e => changeTemperature(+e.target.value)} /></label>
    <label><span>Top-p <b>{p.toFixed(2)}</b></span><input type="range" min=".05" max="1" step=".05" value={p} onChange={e => changeP(+e.target.value)} /></label>
    {weights.map((weight, i) => <div key={i} className="chance">
      {'ABCDE'[i]}<i style={{ width: `${100 * weight}%` }} /><b>{(weight * 100).toFixed(1)}%</b>
    </div>)}
  </section>;
}

function Batching() {
  const [slots, setSlots] = useState(2);
  const lengths = [2, 7, 3, 4, 1, 3];
  return <section className="interactive">
    <h2>Watch the slots refill</h2>
    <p>Six requests arrive together. Each row is one request; each square is one token step. Ignore prefill, memory limits and scheduling overhead.</p>
    <label><span>Batch slots <b>{slots}</b></span><input type="range" min="1" max="6" value={slots} onChange={e => setSlots(+e.target.value)} /></label>
    {[false, true].map(continuous => {
      const ticks = schedule(lengths, slots, continuous);
      return <div className="timeline" key={String(continuous)}>
        <div className="flex-line"><strong>{continuous ? 'Continuous' : 'Static'}</strong>{ticks.length} steps</div>
        {lengths.map((length, i) => <div key={i} aria-label={`Request ${i + 1}, ${length} tokens, starts at step ${ticks.findIndex(tick => tick.includes(i)) + 1}`}>
          {Array.from({ length: 20 }, (_, j) => <i key={j} className={ticks[j]?.includes(i) ? 'lit' : ''} />)}
        </div>)}
      </div>;
    })}
    <p>Both emit 20 tokens. Empty slots cost time when a static group waits for its longest request. These steps model occupancy, not elapsed seconds.</p>
  </section>;
}

function Reference({ engines }: { engines: boolean }) {
  const rows = engines ? engineGuide : metricsGuide;
  return <section className="reference">
    <h2>{engines ? 'Compare inference engines' : 'Metrics cheat sheet'}</h2>
    <div tabIndex={0} role="region" aria-label={engines ? 'Inference engine comparison' : 'Metrics cheat sheet'}>
      <table>
        <thead><tr>{(engines ? ['Engine', 'Architecture & strength', 'When to try it'] : ['Metric', 'Definition', 'Why it matters']).map(col => <th key={col}>{col}</th>)}</tr></thead>
        <tbody>{rows.map(([name, mechanism, use, link]) => <tr key={name}>
          <th scope="row">{link ? <a className="text-link" target="_blank" rel="noreferrer" href={link}>{name} <ArrowUpRight size={13} /></a> : name}</th>
          <td>{mechanism}</td><td>{use}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </section>;
}

export function InferenceTool({ id }: { id: string }) {
  switch (id) {
    case 'kv-cache': return <CacheEstimator />;
    case 'nucleus-filter': return <Sampling />;
    case 'batch-boundaries': return <Batching />;
    case 'service-contract': return <Reference engines />;
    case 'stream-clock': return <Reference engines={false} />;
    default: return null;
  }
}
