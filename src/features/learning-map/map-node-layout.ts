/**
 * Learning map logic (pure): node status per item and grid column count.
 * Map is NOT locked — every node is tappable; we only highlight the next unlearned item.
 *   learned : lesson completed (has stars)
 *   current : first item (by order) not yet learned
 *   new     : everything else
 */
export type MapNodeStatus = 'learned' | 'current' | 'new';

export interface MapNode {
  id: string;
  label: string;
  status: MapNodeStatus;
}

export function buildMapNodes(
  items: readonly { id: string; label: string }[],
  learnedIds: ReadonlySet<string>,
): MapNode[] {
  let currentAssigned = false;
  return items.map(({ id, label }) => {
    if (learnedIds.has(id)) return { id, label, status: 'learned' };
    if (!currentAssigned) {
      currentAssigned = true;
      return { id, label, status: 'current' };
    }
    return { id, label, status: 'new' };
  });
}

export function findCurrentNode(nodes: readonly MapNode[]): MapNode | undefined {
  return nodes.find((n) => n.status === 'current');
}

/** Columns that fit `width` with tiles of `tile` px and `gap` px; clamped to [min, max]. */
export function gridColumns(width: number, tile: number, gap: number, min = 4, max = 8): number {
  const fit = Math.floor((width + gap) / (tile + gap));
  return Math.max(min, Math.min(max, fit));
}
