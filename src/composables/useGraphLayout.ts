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

    const safeRadius = Math.max(0, radius)

    const startAngle = -Math.PI / 2

    nodes.forEach((node, index) => {
      const angle = startAngle + (index / count) * 2 * Math.PI;
      result[node.id] = {
        ...node,
        x: centerX + safeRadius * Math.cos(angle),
        y: centerY + safeRadius * Math.sin(angle),
      };
    })

    return result
  };

  return {
    layoutCircle,
  };
}
