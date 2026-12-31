import { useEffect, useRef, useState } from 'react';
import { FiCheck, FiCode, FiPlay, FiRotateCcw, FiX } from 'react-icons/fi';

const workerProgram = String.raw`
self.onmessage = (event) => {
  const { code, functionName, testCases } = event.data;
  let solve;
  try {
    if (!/^[A-Za-z_$][\w$]*$/.test(functionName)) throw new Error('Invalid function name.');
    solve = new Function(code + '\n; return typeof ' + functionName + ' === "function" ? ' + functionName + ' : null;')();
    if (typeof solve !== 'function') throw new Error('Define the required function: ' + functionName + '.');
  } catch (error) {
    self.postMessage({ compileError: String(error?.message || error) });
    return;
  }
  const normalize = (value) => {
    if (Array.isArray(value)) return value.map(normalize);
    if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map((key) => [key, normalize(value[key])]));
    return value;
  };
  const results = [];
  for (const test of testCases) {
    try {
      const actual = solve(...test.input);
      results.push({ label: test.label, passed: JSON.stringify(normalize(actual)) === JSON.stringify(normalize(test.output)), expected: test.output, actual });
    } catch (error) {
      results.push({ label: test.label, passed: false, expected: test.output, error: String(error?.message || error) });
    }
  }
  self.postMessage({ results });
};
`;

const sandboxDocument = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:; connect-src 'none'; img-src 'none'; style-src 'none'; form-action 'none'; base-uri 'none'"><script>
const workerProgram = ${JSON.stringify(workerProgram)};
window.addEventListener('message', (event) => {
  if (event.source !== parent || event.data?.type !== 'run-coding-samples') return;
  const { runId, code, functionName, testCases } = event.data;
  const workerUrl = URL.createObjectURL(new Blob([workerProgram], { type: 'text/javascript' }));
  const worker = new Worker(workerUrl);
  let finished = false;
  const finish = (payload) => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    worker.terminate();
    URL.revokeObjectURL(workerUrl);
    parent.postMessage({ source: 'prep-studio-runner', runId, ...payload }, '*');
  };
  const timer = setTimeout(() => finish({ compileError: 'This run exceeded 1.2 seconds and was stopped. Check for an infinite loop.' }), 1200);
  worker.onmessage = (result) => finish(result.data);
  worker.onerror = (error) => finish({ compileError: error.message || 'The code could not be run.' });
  worker.postMessage({ code, functionName, testCases });
});
</script>`;

const stringify = (value) => JSON.stringify(value);

export default function CodingWorkspace({ challenge, code, onCodeChange, onRunResult, sampleTests }) {
  const frameRef = useRef(null);
  const editorRef = useRef(null);
  const runIdRef = useRef(0);
  const timeoutRef = useRef(null);
  const [frameKey, setFrameKey] = useState(0);
  const [ready, setReady] = useState(false);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState([]);
  const [runnerError, setRunnerError] = useState('');

  useEffect(() => {
    const handleMessage = (event) => {
      if (event.source !== frameRef.current?.contentWindow || event.data?.source !== 'prep-studio-runner') return;
      if (event.data.runId !== runIdRef.current) return;
      window.clearTimeout(timeoutRef.current);
      setRunning(false);
      if (event.data.compileError) {
        setRunnerError(event.data.compileError);
        setResults([]);
        onRunResult?.({ passed: 0, total: challenge.examples.length });
        return;
      }
      setRunnerError('');
      setResults(event.data.results || []);
      onRunResult?.({ passed: (event.data.results || []).filter((item) => item.passed).length, total: challenge.examples.length });
    };
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      window.clearTimeout(timeoutRef.current);
    };
  }, [challenge.examples.length, onRunResult]);

  const runSamples = () => {
    if (!ready || running) return;
    const runId = runIdRef.current + 1;
    runIdRef.current = runId;
    setRunning(true);
    setRunnerError('');
    frameRef.current?.contentWindow?.postMessage({
      type: 'run-coding-samples',
      runId,
      code,
      functionName: challenge.functionName,
      testCases: challenge.examples,
    }, '*');
    timeoutRef.current = window.setTimeout(() => {
      if (runIdRef.current !== runId) return;
      setRunning(false);
      setRunnerError('The isolated runner did not respond. Check the code and try again.');
      setResults([]);
      onRunResult?.({ passed: 0, total: challenge.examples.length });
      setReady(false);
      setFrameKey((value) => value + 1);
    }, 1800);
  };

  const updateCode = (nextCode) => {
    onCodeChange(nextCode);
    setResults([]);
    setRunnerError('');
    onRunResult?.(null);
  };

  const handleEditorKeyDown = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      runSamples();
      return;
    }
    const editor = editorRef.current;
    if (!editor || (event.key !== 'Tab' && event.key !== 'Enter')) return;
    event.preventDefault();
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    if (event.key === 'Tab') {
      const next = `${code.slice(0, start)}  ${code.slice(end)}`;
      updateCode(next);
      requestAnimationFrame(() => editor.setSelectionRange(start + 2, start + 2));
      return;
    }
    const lineStart = code.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
    const indent = code.slice(lineStart, start).match(/^\s*/)?.[0] || '';
    const next = `${code.slice(0, start)}\n${indent}${code.slice(end)}`;
    updateCode(next);
    requestAnimationFrame(() => editor.setSelectionRange(start + indent.length + 1, start + indent.length + 1));
  };

  const reset = () => {
    onCodeChange(challenge.starterCode);
    setResults([]);
    setRunnerError('');
    onRunResult?.(null);
  };

  return <section className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[#101512] text-[#edf2ed]">
    <iframe key={frameKey} ref={frameRef} title="Isolated JavaScript sample-test runner" srcDoc={sandboxDocument} sandbox="allow-scripts" className="hidden" onLoad={() => setReady(true)} />
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
      <div className="flex items-center gap-2 text-sm font-bold"><FiCode className="text-[#c7f36b]"/> Code workspace <span className="rounded-md bg-white/10 px-2 py-1 text-[10px] font-bold text-white/65">JavaScript</span></div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={reset} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-white/15 px-3 text-xs font-bold text-white/70 hover:bg-white/5"><FiRotateCcw/> Reset</button>
        <button type="button" onClick={runSamples} disabled={!ready || running} className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-[#c7f36b] px-3 text-xs font-extrabold text-[#182012] disabled:opacity-50"><FiPlay/> {running ? 'Running…' : 'Run examples'}</button>
      </div>
    </div>
    <label className="sr-only" htmlFor="coding-solution">JavaScript solution</label>
    <div className="flex min-h-[330px] overflow-hidden sm:min-h-[390px]"><div aria-hidden="true" className="select-none border-r border-white/5 px-3 py-5 text-right font-mono text-[11px] leading-6 text-white/30">{Array.from({ length: Math.max(1, code.split('\n').length) }, (_, index) => <div key={index}>{index + 1}</div>)}</div><textarea ref={editorRef} id="coding-solution" value={code} onChange={(event) => updateCode(event.target.value)} onKeyDown={handleEditorKeyDown} spellCheck="false" autoCapitalize="off" autoCorrect="off" wrap="off" maxLength={12000} className="block min-h-[330px] min-w-0 flex-1 resize-y overflow-auto border-0 bg-transparent px-4 py-5 font-mono text-[13px] leading-6 text-[#e7eee4] outline-none focus:ring-0 sm:min-h-[390px] sm:px-5" /></div>
    <div className="border-t border-white/10 bg-[#151c17] px-4 py-3 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-extrabold text-white/80">Example test results</p>{sampleTests && <span className={`text-[11px] font-bold ${sampleTests.passed === sampleTests.total ? 'text-[#c7f36b]' : 'text-amber-300'}`}>{sampleTests.passed}/{sampleTests.total} passed</span>}</div>
      <p className="mt-1 text-[10px] leading-4 text-white/45">Tab indents · ⌘/Ctrl + Enter runs public examples in an isolated frame. These are practice checks, not hidden tests.</p>
      {runnerError && <div role="alert" className="mt-3 rounded-lg border border-red-400/30 bg-red-950/40 px-3 py-2 text-xs text-red-200">{runnerError}</div>}
      {results.length > 0 && <div className="mt-3 space-y-2">{results.map((result, index) => <div key={`${result.label || 'test'}-${index}`} className="flex flex-wrap items-start justify-between gap-2 rounded-lg bg-white/5 px-3 py-2 text-[11px]"><span className="flex items-center gap-2 font-bold">{result.passed ? <FiCheck className="text-[#c7f36b]"/> : <FiX className="text-red-300"/>}{result.label || `Example ${index + 1}`}</span><span className="min-w-0 max-w-full break-all font-mono text-white/55">{result.error || `Expected ${stringify(result.expected)} · Got ${stringify(result.actual)}`}</span></div>)}</div>}
    </div>
  </section>;
}
