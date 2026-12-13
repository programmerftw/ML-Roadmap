const ticks = (n: number) => Array.from({ length: n }, (_, i) => i);

function Cube() {
  return <>
    <path fill="var(--tint)" d="M50 6 92 27V73L50 95 8 73V27Z"/>
    <path fill="currentColor" opacity=".2" d="M50 48 92 27V73L50 95Z"/>
    <path d="M8 27 50 48 92 27 M50 48V95" />
    {ticks(3).map(i => <g key={i}>
      <path transform={`translate(${10.5 * (i + 1)} ${5.25 * (i + 1)})`} d="M8 73V27L50 6"/>
      <path transform={`translate(${-10.5 * (i + 1)} ${5.25 * (i + 1)})`} d="M92 73V27L50 6"/>
      <path transform={`translate(0 ${11.5 * (i + 1)})`} d="M8 27 50 48 92 27"/>
    </g>)}
  </>;
}

function Regression() {
  return <>
    <path d="M12 8V86H96M8 12 12 8 16 12M92 82 96 86 92 90"/>
    <path d="M12 67L90 9V36L12 85Z" fill="currentColor" stroke="none" opacity=".1"/>
    <path strokeWidth="2" d="M12 78 92 20"/>
    {ticks(26).map(i => {
      const x = 18 + (i * 19) % 73;
      const y = 83 - .7 * x + Math.sin(i * 12.9) * 14 + (i % 3) * 4 - 4;
      return <circle key={i} cx={x} cy={y} r={i % 3 ? 2.1 : 2.7} fill={i % 4 ? 'currentColor' : 'var(--surface)'} />;
    })}
  </>;
}

function Network() {
  const layers = [3, 5, 4, 2].map((n, i) => ticks(n).map(j => [10 + i * 27, 50 + (j - (n - 1) / 2) * 19]));
  return <>
    {layers.slice(1).map((layer, i) => <path key={i} opacity=".72" strokeWidth=".85"
      d={layer.map(point => layers[i].map(start => `M${start}L${point}`).join('')).join('')}/>)}
    {layers.flat().map(([x, y], i) =>
      <circle key={i} cx={x} cy={y} r="4.3" strokeWidth="1.5" fill={i % 3 ? 'var(--tint)' : 'currentColor'} />)}
  </>;
}

const illustrations = [
  <Cube />, <Regression />, <Network />,
  <>{ticks(6).map(i => <g key={i} transform={`translate(0 ${i * 9})`}>
    <path d="M8 29 50 7 92 29 50 51Z" fill="var(--tint)" />
    <path d="M28 29 50 18 72 29 50 40Z" fill="currentColor" opacity=".45" />
  </g>)}</>,
  <>{ticks(16).map(i => <ellipse key={i} rx="18" ry="44" cx="50" cy="50" transform={`rotate(${i * 11.25} 50 50)`} />)}</>,
  <>{ticks(4).map(i => <g key={i} transform={`translate(0 ${i * -16})`}>
    <path d="M14 62V78A36 13 0 0 0 86 78V62" fill="var(--tint)"/>
    <ellipse cx="50" cy="62" rx="36" ry="13" fill="var(--tint)"/>
    <circle cx="69" cy="80" r="2" fill="currentColor"/>
  </g>)}</>,
  <>{ticks(8).map(i => <g key={i} transform={`rotate(${i * 45} 50 50)`}>
    <path d="M50 50V12L77 23"/><circle cx="50" cy="12" r="5" fill="var(--tint)"/>
  </g>)}<circle cx="50" cy="50" r="12" fill="currentColor"/></>,
  <>{ticks(16).map(i => <path key={i} d={`M6 ${26 + i * 4}Q35 ${-24 + i * 7} 50 50T94 ${14 + i * 4}`}/>)}</>,
  <>{ticks(5).map(i => <g key={i} transform={`translate(${i * 15} ${i * -5})`}>
    <path d={`M9 78v-${22 + i * 7}l13 -6v${22 + i * 7}Z`} fill="var(--tint)" />
    <path d={`M22 72v-${22 + i * 7}l8 4v${22 + i * 7}Z`} fill="currentColor" opacity=".6"/>
  </g>)}</>,
];

export default function PhaseArt({ index }: { index: number }) {
  return <svg className="phase-art" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinejoin="round" aria-hidden="true">
    {illustrations[index]}
  </svg>;
}
