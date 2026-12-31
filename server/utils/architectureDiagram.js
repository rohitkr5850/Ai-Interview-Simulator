const allowedLabels = new Set(['Client', 'Load balancer', 'API gateway', 'Server', 'Microservice', 'Service', 'Database', 'Cache', 'Message queue', 'CDN', 'External API']);

export const sanitizeArchitectureDiagram = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const usedNodeIds = new Set();
  const nodes = (Array.isArray(value.nodes) ? value.nodes : []).slice(0, 12).flatMap((node, index) => {
    const id = String(node?.id || `node-${index}`).slice(0, 80);
    if (!id || usedNodeIds.has(id)) return [];
    usedNodeIds.add(id);
    const x = Number(node?.x);
    const y = Number(node?.y);
    return [{
      id,
      label: allowedLabels.has(node?.label) ? node.label : 'Service',
      x: Number.isFinite(x) ? Math.max(8, Math.min(580, x)) : 8,
      y: Number.isFinite(y) ? Math.max(8, Math.min(308, y)) : 8,
    }];
  });
  const seenEdges = new Set();
  const usedEdgeIds = new Set();
  const edges = (Array.isArray(value.edges) ? value.edges : []).slice(0, 24).flatMap((edge, index) => {
    const from = String(edge?.from || '').slice(0, 80);
    const to = String(edge?.to || '').slice(0, 80);
    const key = `${from}\0${to}`;
    if (!usedNodeIds.has(from) || !usedNodeIds.has(to) || from === to || seenEdges.has(key)) return [];
    seenEdges.add(key);
    let id = String(edge?.id || `edge-${index}`).slice(0, 80);
    if (!id || usedEdgeIds.has(id)) id = `edge-${index}`;
    while (usedEdgeIds.has(id)) id = `${id}-copy`;
    usedEdgeIds.add(id);
    return [{ id, from, to }];
  });
  const annotation = String(value.annotation || '').replace(/[\r\n\0]/g, ' ').trim().slice(0, 300);
  if (!nodes.length && !annotation) return null;
  return { nodes, edges, annotation };
};
