import { useState } from 'react';
import { ChevronDown, Copy, Download } from 'lucide-react';

type Example = { python: string; output: string; takeaway: string };

export default function PythonExample({ example, name }: { example: Example; name: string }) {
  const [status, setStatus] = useState('Copy');
  async function copy() {
    try {
      await navigator.clipboard.writeText(example.python);
      setStatus('Copied');
    } catch {
      setStatus('Select code to copy');
    }
  }
  return <>
    <section className="lab-code">
      <div className="flex-line">
        <span>{name}.py</span>
        <button onClick={copy}><Copy size={15} />{status}</button>
        <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(example.python + '\n')}`} download={`${name}.py`} aria-label="Download Python example"><Download size={17} /></a>
      </div>
      <pre tabIndex={0}><code>{example.python}</code></pre>
    </section>
    <p>Run <code>python3 {name}.py</code> in the download directory. No extra packages or GPU needed. Predict the result first.</p>
    <details className="quiz">
      <summary>Expected output & explanation <ChevronDown size={18} /></summary>
      <pre>{example.output.trimEnd()}</pre><p>{example.takeaway}</p>
    </details>
  </>;
}
