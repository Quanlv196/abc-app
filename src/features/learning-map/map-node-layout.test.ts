import { buildMapNodes, findCurrentNode, gridColumns } from './map-node-layout';

const items = ['a', 'b', 'c', 'd'].map((id) => ({ id, label: id }));

describe('buildMapNodes', () => {
  it('nothing learned → first is current, rest new', () => {
    expect(buildMapNodes(items, new Set()).map((n) => n.status)).toEqual(['current', 'new', 'new', 'new']);
  });

  it('current is the first unlearned item even with gaps', () => {
    const nodes = buildMapNodes(items, new Set(['a', 'c']));
    expect(nodes.map((n) => n.status)).toEqual(['learned', 'current', 'learned', 'new']);
    expect(findCurrentNode(nodes)?.id).toBe('b');
  });

  it('all learned → no current', () => {
    const nodes = buildMapNodes(items, new Set(['a', 'b', 'c', 'd']));
    expect(findCurrentNode(nodes)).toBeUndefined();
  });
});

describe('gridColumns', () => {
  it('fits 5 columns of 62px tiles in the 342px Figma column', () => {
    expect(gridColumns(342, 62, 8)).toBe(5);
  });

  it('clamps to min/max', () => {
    expect(gridColumns(100, 62, 8)).toBe(4);
    expect(gridColumns(2000, 62, 8)).toBe(8);
  });
});
