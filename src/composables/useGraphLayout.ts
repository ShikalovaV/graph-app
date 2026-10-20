import type { GraphNode } from "../types/graph";

export interface Point {
  x: number;
  y: number;
}

export function useGraphLayout() {
  const layoutCircle = (
    nodes: GraphNode[],
    centerX: number,
    centerY: number,
    radius: number,
  ): Record<string, Point> => {
    const result: Record<string, Point> = {}
    const count = nodes.length;
    if (count === 0) return result;

    nodes.forEach((node, index) => {
      const angle = (index / count) * 2 * Math.PI;
      return {
        ...node,
        x: centerX + radius * Math.cos(angle),
        y: centerY + radius * Math.sin(angle),
      };
    })

    return result
  };

  return {
    layoutCircle,
  };
}
