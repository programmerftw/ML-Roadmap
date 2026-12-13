import { memo } from 'react';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const plane = 'M-177 -5  -10 -85 Q0 -90 10 -85 L177 -5 Q187 0 177 5 L10 85 Q0 90 -10 85 L-177 5 Q-187 0 -177 -5Z';
const rim = 'M-182 0Q-182 2 -177 5L-10 85Q0 90 10 85L177 5Q182 2 182 0V10Q182 13 177 15L10 95Q0 100 -10 95L-177 15Q-182 13 -182 10Z';

// Sample the surface back to front so its nearer ridges hide the far grid lines.
function surfacePoint(i: number, j: number) {
  const u = i / 48, v = j / 48;
  const peak = (x: number, y: number, width: number) =>
    Math.exp(-((u - x) ** 2 + (v - y) ** 2) / width);
  const height = 118 * peak(.59, .38, .045) + 66 * peak(.23, .64, .038) + 43 * peak(.8, .78, .036);
  return `${((u - v) * 174).toFixed(1)},${((u + v - 1) * 83 - height).toFixed(1)}`;
}

function Landscape() {
  const rows = range(49).map(j => range(49).map(i => surfacePoint(i, j)));
  return (
    <g strokeWidth=".85" strokeLinejoin="round">
      {rows.slice(1).map((points, j) => (
        <g key={j}>
          <path d={`M${rows[j].join(' ')}L${[...points].reverse().join(' ')}Z`} fill="url(#terrain)" stroke="#ff722c" />
          <path d={points.map((point, i) => `M${rows[j][i]}L${point}`).join('')} stroke="#fff2d9" opacity=".8" />
          <polyline points={points.join(' ')} stroke="#fff6e0" fill="none" opacity=".8" />
        </g>
      ))}
    </g>
  );
}

function NeuralNet() {
  const columns = [4, 6, 7, 6, 4].map((size, i) => range(size).map(j => {
    const u = (i - 2) * 36, v = (j / (size - 1) - .5) * 142;
    return { x: u - v, y: (u + v) * .48 };
  }));
  return (
    <g>
      {columns.slice(1).map((col, i) => <path key={i} stroke="#242527" opacity=".66" strokeWidth=".72"
        d={col.map(to => columns[i].map(from => `M${from.x} ${from.y}L${to.x} ${to.y}`).join('')).join('')} />)}
      {columns.flat().map(({ x, y }, i) =>
        <circle key={i} cx={x} cy={y} r="4.2" fill={i % 4 === 1 ? '#ff5b15' : '#262628'} stroke="white" strokeWidth=".9" />)}
    </g>
  );
}

function DataPlane() {
  return (
    <g>
      <path d={plane} fill="url(#grid)" />
      {range(13).map(j => range(13).map(i => {
        const x = (i - j) * 12, y = (i + j - 12) * 5.75;
        const n = (i * 43 + j * 19 + i * j * 7) % 23;
        if (n < 10) return null;
        return <path key={`${i}-${j}`} d={`M${x - 3} ${y}l3 -1.5 3 1.5 -3 1.5Z`}
          fill={n > 17 ? '#ff6d2e' : '#fff'} opacity={n > 14 ? 1 : .45} />;
      }))}
    </g>
  );
}

function ModelStack() {
  return (
    <div className="diagram" aria-hidden="true">
      <svg viewBox="0 0 620 470" fill="none">
        <defs>
          <linearGradient id="carbon" x2=".4" y2="1"><stop stopColor="#161616"/><stop offset="1" stopColor="#383838"/></linearGradient>
          <linearGradient id="glass" x2=".5" y2="1"><stop stopColor="#f0ece8"/><stop offset="1" stopColor="#fff" stopOpacity=".88"/></linearGradient>
          <linearGradient id="glass-edge"><stop stopColor="#bcbab6"/><stop offset=".49" stopColor="#f7f6f3"/><stop offset=".53" stopColor="#c2bfbb"/><stop offset="1" stopColor="#e9e8e4"/></linearGradient>
          <linearGradient id="orange-edge"><stop stopColor="#ff8547"/><stop offset=".49" stopColor="#ff5715"/><stop offset=".52" stopColor="#e73e00"/><stop offset="1" stopColor="#ff6a20"/></linearGradient>
          <linearGradient id="terrain" x1="0" x2=".15" y1="0" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#ffab65"/><stop offset=".47" stopColor="#ff6019"/><stop offset="1" stopColor="#ff4800"/>
          </linearGradient>
          <pattern id="grid" patternUnits="userSpaceOnUse" width="24" height="11.5">
            <path d="M0 0L24 11.5M0 11.5L24 0" stroke="#fff" strokeOpacity=".35" strokeWidth=".65"/>
          </pattern>
          <filter id="shadow" x="-50%" y="-80%" width="200%" height="260%"><feGaussianBlur stdDeviation="13"/></filter>
        </defs>

        <g transform="translate(268 0)">
          <g stroke="currentColor" strokeWidth=".8" opacity=".48" strokeDasharray="4 5">
            <path d="M-181 152V342 M181 152V342 M0 70V340 M-236 314L66 459 M-235 372L65 228 M-84 467L236 314 M-238 125L70 273 M-238 180L65 35 M-64 270L236 126" />
          </g>
          <path d="M-220 73h12m-6-6v12 M180 38h12m-6-6v12 M-217 402h12m-6-6v12 M187 404h12m-6-6v12" stroke="currentColor" opacity=".55"/>
          <g transform="translate(0 342)">
            <path d={plane} transform="translate(0 23)" filter="url(#shadow)" fill="#211c15" opacity=".23"/>
            <path d={rim} fill="#141416" stroke="#090909"/>
            <path d={plane} fill="url(#carbon)" stroke="#555"/>
            <DataPlane />
          </g>
          <g transform="translate(0 247)">
            <path d={plane} transform="translate(0 29)" fill="#0a0807" filter="url(#shadow)" opacity=".25"/>
            <path d={rim} fill="url(#glass-edge)" stroke="#73716e" strokeWidth=".85"/>
            <path d={plane} fill="url(#glass)" stroke="#959390" />
            <path d={plane} fill="url(#grid)" opacity=".5"/>
            <NeuralNet />
          </g>
          <g transform="translate(0 152)">
            <path d={plane} transform="translate(0 28)" fill="#ef5012" opacity=".22" filter="url(#shadow)"/>
            <path d={rim} fill="url(#orange-edge)" stroke="#ec4905" />
            <path d={plane} fill="#ff7025" stroke="#ff5000"/>
            <Landscape />
          </g>
          <path d="M0 249v94" stroke="#959391" strokeDasharray="4 5" />
        </g>
        {['LLMs', 'Neural nets', 'Data'].map((text, i) => (
          <g key={text} transform={`translate(435 ${166 + i * 95})`} className={i === 0 ? 'accent' : ''}>
            <path d="M0 0h25l23 -23h25" stroke="currentColor" opacity=".7" strokeWidth="1"/>
            <circle r="3" fill="currentColor"/><circle r="2" cx="73" cy="-23" fill="currentColor"/>
            <text x="83" y="-19" fill="currentColor" fontSize="13" fontWeight="500" fontFamily="var(--mono)">{text}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default memo(ModelStack);
