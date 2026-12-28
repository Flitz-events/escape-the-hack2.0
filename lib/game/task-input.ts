/** UI helpers only: no answer keys, grading or score changes. */
export function toggleTimelineCard(order: string[], id: string, capacity: number): string[] {
  const next = order.filter(Boolean);
  return next.includes(id) ? next.filter((item) => item !== id) : next.length < capacity ? [...next, id] : next;
}

/** All adjacent unvisited nodes, including decoys. The map remains the source. */
export function adjacentRouteOptions(edges: readonly (readonly [string, string])[], path: readonly string[]): string[] {
  const last = path[path.length - 1];
  if (!last) return [];
  return [...new Set(edges.flatMap(([a, b]) => a === last ? [b] : b === last ? [a] : []))].filter((id) => !path.includes(id));
}
