import { useRef, useState } from 'react';
import { FiDownload, FiLink, FiPlus, FiTrash2 } from 'react-icons/fi';

const WIDTH = 720;
const HEIGHT = 380;
const NODE_WIDTH = 132;
const NODE_HEIGHT = 64;
const componentTypes = [
  ['client', 'Client'], ['load-balancer', 'Load balancer'], ['gateway', 'API gateway'], ['server', 'Server'],
  ['microservice', 'Microservice'], ['service', 'Service'], ['database', 'Database'], ['cache', 'Cache'],
  ['queue', 'Message queue'], ['cdn', 'CDN'], ['external', 'External API'],
];

const escapeXml = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[character]);
const centerOf = (node) => ({ x: node.x + NODE_WIDTH / 2, y: node.y + NODE_HEIGHT / 2 });
const safeCoordinate = (value, max) => {
  const coordinate = Number(value);
  return Number.isFinite(coordinate) ? Math.max(8, Math.min(max - 8, coordinate)) : 8;
};
const uniqueId = (prefix, items) => {
  const used = new Set(items.map((item) => item.id));
  let id = globalThis.crypto?.randomUUID?.();
  if (!id) {
    let index = 1;
    do { id = `${prefix}-${index++}`; } while (used.has(id));
  }
  return id;
};

export default function ArchitectureCanvas({ value, onChange }) {
  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const [sourceId, setSourceId] = useState('');
  const [targetId, setTargetId] = useState('');
  const nodes = Array.isArray(value?.nodes) ? value.nodes : [];
  const edges = Array.isArray(value?.edges) ? value.edges : [];

  const update = (next) => onChange({ nodes, edges, annotation: value?.annotation || '', ...next });
  const addComponent = (type, label) => {
    if (nodes.length >= 12) return;
    const column = nodes.length % 4;
    const row = Math.floor(nodes.length / 4);
    const id = uniqueId('node', nodes);
    const node = { id, type, label, x: 24 + column * 168, y: 22 + row * 105 };
    update({ nodes: [...nodes, node] });
    setSourceId((current) => current || id);
    setTargetId(id);
  };

  const removeNode = (nodeId) => {
    update({ nodes: nodes.filter((node) => node.id !== nodeId), edges: edges.filter((edge) => edge.from !== nodeId && edge.to !== nodeId) });
    if (sourceId === nodeId) setSourceId('');
    if (targetId === nodeId) setTargetId('');
  };

  const addConnection = () => {
    if (!sourceId || !targetId || sourceId === targetId || edges.length >= 24 || edges.some((edge) => edge.from === sourceId && edge.to === targetId)) return;
    update({ edges: [...edges, { id: uniqueId('edge', edges), from: sourceId, to: targetId }] });
  };

  const moveNode = (nodeId, x, y) => update({ nodes: nodes.map((node) => node.id === nodeId ? {
    ...node,
    x: Math.max(8, Math.min(WIDTH - NODE_WIDTH - 8, x)),
    y: Math.max(8, Math.min(HEIGHT - NODE_HEIGHT - 8, y)),
  } : node) });

  const beginDrag = (event, node) => {
    if (event.button !== 0) return;
    const bounds = svgRef.current.getBoundingClientRect();
    const scaleX = WIDTH / bounds.width;
    const scaleY = HEIGHT / bounds.height;
    dragRef.current = {
      id: node.id,
      offsetX: (event.clientX - bounds.left) * scaleX - node.x,
      offsetY: (event.clientY - bounds.top) * scaleY - node.y,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const drag = (event) => {
    if (!dragRef.current || !svgRef.current) return;
    const bounds = svgRef.current.getBoundingClientRect();
    const x = (event.clientX - bounds.left) * WIDTH / bounds.width - dragRef.current.offsetX;
    const y = (event.clientY - bounds.top) * HEIGHT / bounds.height - dragRef.current.offsetY;
    moveNode(dragRef.current.id, x, y);
  };

  const exportSvg = () => {
    const exportNodes = nodes.map((node) => ({ ...node, x: safeCoordinate(node.x, WIDTH - NODE_WIDTH), y: safeCoordinate(node.y, HEIGHT - NODE_HEIGHT) }));
    const byId = new Map(exportNodes.map((node) => [node.id, node]));
    const lines = edges.map((edge) => {
      const from = byId.get(edge.from); const to = byId.get(edge.to);
      if (!from || !to) return '';
      const start = centerOf(from); const end = centerOf(to);
      return `<line x1="${start.x}" y1="${start.y}" x2="${end.x}" y2="${end.y}" stroke="#91b347" stroke-width="3" marker-end="url(#arrow)"/>`;
    }).join('');
    const blocks = exportNodes.map((node) => `<g><rect x="${node.x}" y="${node.y}" width="${NODE_WIDTH}" height="${NODE_HEIGHT}" rx="12" fill="#1e2923" stroke="#a8d64d" stroke-width="2"/><text x="${node.x + NODE_WIDTH / 2}" y="${node.y + 38}" text-anchor="middle" font-family="Arial,sans-serif" font-size="15" font-weight="700" fill="#ffffff">${escapeXml(node.label)}</text></g>`).join('');
    const annotation = value?.annotation ? `<text x="24" y="${HEIGHT - 14}" font-family="Arial,sans-serif" font-size="13" fill="#253229">${escapeXml(value.annotation.slice(0, 300))}</text>` : '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}"><defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L0,6 L8,3 z" fill="#91b347"/></marker></defs><rect width="100%" height="100%" fill="#f6f8f0"/>${lines}${blocks}${annotation}</svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'system-design-diagram.svg';
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return <section className="mt-6 rounded-2xl border border-[var(--line)] p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-sm font-black">Architecture canvas</h3><p className="mt-1 text-xs leading-5 studio-muted">Add components, drag them into place, then connect the request or data flow.</p></div><button type="button" className="studio-button studio-button-quiet min-h-9 px-3 text-xs" onClick={exportSvg} disabled={!nodes.length}><FiDownload/> Export SVG</button></div>
    <div className="mt-4 flex flex-wrap gap-2">{componentTypes.map(([type, label]) => <button type="button" key={type} className="studio-button studio-button-quiet min-h-9 px-3 text-xs" disabled={nodes.length >= 12} onClick={() => addComponent(type, label)}><FiPlus/> {label}</button>)}</div>
    <div className="mt-4 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface-raised)]">
      <svg ref={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="System architecture diagram canvas" className="block aspect-[720/380] w-full touch-none select-none" onPointerMove={drag} onPointerUp={() => { dragRef.current = null; }} onPointerCancel={() => { dragRef.current = null; }}>
        <defs><marker id="architecture-arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L0,6 L8,3 z" fill="#91b347"/></marker></defs>
        {edges.map((edge) => {
          const from = nodes.find((node) => node.id === edge.from); const to = nodes.find((node) => node.id === edge.to);
          if (!from || !to) return null;
          const start = centerOf(from); const end = centerOf(to);
          return <line key={edge.id} x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke="#91b347" strokeWidth="3" markerEnd="url(#architecture-arrow)"/>;
        })}
        {nodes.map((node) => <g key={node.id} transform={`translate(${node.x} ${node.y})`} tabIndex="0" role="button" aria-label={`${node.label}; drag to reposition`} className="cursor-move outline-none focus-visible:stroke-[#6d8c2d]" onPointerDown={(event) => beginDrag(event, node)} onKeyDown={(event) => {
          const delta = event.shiftKey ? 20 : 5;
          if (event.key === 'ArrowLeft') moveNode(node.id, node.x - delta, node.y);
          if (event.key === 'ArrowRight') moveNode(node.id, node.x + delta, node.y);
          if (event.key === 'ArrowUp') moveNode(node.id, node.x, node.y - delta);
          if (event.key === 'ArrowDown') moveNode(node.id, node.x, node.y + delta);
        }}><rect width={NODE_WIDTH} height={NODE_HEIGHT} rx="12" fill="var(--surface)" stroke="var(--line)" strokeWidth="2"/><text x={NODE_WIDTH / 2} y="38" textAnchor="middle" className="fill-[var(--ink)] text-[13px] font-bold">{node.label}</text></g>)}
        {!nodes.length && <text x={WIDTH / 2} y={HEIGHT / 2} textAnchor="middle" className="fill-[var(--muted)] text-sm">Add a component to start your diagram</text>}
      </svg>
    </div>
    {nodes.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{nodes.map((node) => <button type="button" key={node.id} onClick={() => removeNode(node.id)} className="studio-button studio-button-quiet min-h-8 px-2.5 text-[11px]" aria-label={`Remove ${node.label}`}><FiTrash2/> {node.label}</button>)}</div>}
    <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_1fr_auto] sm:items-end"><label className="block"><span className="mb-1 block text-xs font-bold">From</span><select className="studio-input min-h-10 text-sm" value={sourceId} onChange={(event) => setSourceId(event.target.value)}><option value="">Choose component</option>{nodes.map((node) => <option key={node.id} value={node.id}>{node.label}</option>)}</select></label><FiLink className="hidden text-[#789c2d] sm:mb-3 sm:block"/><label className="block"><span className="mb-1 block text-xs font-bold">To</span><select className="studio-input min-h-10 text-sm" value={targetId} onChange={(event) => setTargetId(event.target.value)}><option value="">Choose component</option>{nodes.map((node) => <option key={node.id} value={node.id}>{node.label}</option>)}</select></label><button type="button" onClick={addConnection} disabled={!sourceId || !targetId || sourceId === targetId || edges.length >= 24 || edges.some((edge) => edge.from === sourceId && edge.to === targetId)} className="studio-button studio-button-quiet min-h-10 text-xs"><FiLink/> Connect</button></div>
    {edges.length >= 24 && <p className="mt-2 text-xs studio-muted">This diagram has reached the 24-connection limit.</p>}
    {edges.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{edges.map((edge) => { const from = nodes.find((node) => node.id === edge.from); const to = nodes.find((node) => node.id === edge.to); return <button type="button" key={edge.id} onClick={() => update({ edges: edges.filter((item) => item.id !== edge.id) })} className="rounded-full border border-[var(--line)] px-3 py-1.5 text-xs studio-muted" aria-label={`Remove connection from ${from?.label} to ${to?.label}`}>{from?.label} → {to?.label} ×</button>; })}</div>}
    <label className="mt-4 block"><span className="mb-1 block text-xs font-bold">Diagram annotation</span><textarea className="studio-input min-h-20 resize-y text-sm" maxLength={300} value={value?.annotation || ''} onChange={(event) => update({ annotation: event.target.value })} placeholder="Add a short note about scale, failure handling, or a trade-off."/><span className="mt-1 block text-right text-[10px] studio-muted">{(value?.annotation || '').length}/300</span></label>
  </section>;
}
