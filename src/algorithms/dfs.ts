import { GraphNode, GraphEdge, AlgorithmStep } from "../types/graph";

function getNeighbors(
  nodeId: string,
  edges: GraphEdge[],
): { neighborId: string; edgeId: string }[] {
  const result: { neighborId: string; edgeId: string }[] = [];
  for (const edge of edges) {
    if (edge.sourceId === nodeId) {
      result.push({ neighborId: edge.targetId, edgeId: edge.id });
    }
    if (!edge.directed && edge.targetId === nodeId) {
      result.push({ neighborId: edge.sourceId, edgeId: edge.id });
    }
  }
  return result;
}

export function* dfsGenerator(
  startNodeId: string,
  nodes: GraphNode[],
  edges: GraphEdge[],
): Generator<AlgorithmStep> {
  if (!nodes.find((n) => n.id === startNodeId)) {
    throw new Error(`Стартовый узел ${startNodeId} не найден`);
  }

  const visited = new Set<string>();
  const stack: string[] = [startNodeId];

  yield {
    type: "enqueue",
    nodeId: startNodeId,
    visited: [...visited],
    frontier: [...stack],
    message: `Стартуем из узла ${startNodeId}. Указываем его в стеке`,
  };

  while (stack.length > 0) {
    const nodeId = stack.pop()!;

    yield {
      type: "dequeue",
      nodeId,
      visited: [...visited],
      frontier: [...stack],
      message: `Достали из стека узел ${nodeId}`,
    };
    if (visited.has(nodeId)) {
      yield {
        type: "check-edge",
        nodeId,
        visited: [...visited],
        frontier: [...stack],
        message: `Узел ${nodeId} уже посещён, пропускаем`,
      };
      continue;
    }

    visited.add(nodeId);

    yield {
      type: "visit",
      nodeId,
      visited: [...visited],
      frontier: [...stack],
      message: `Посетили узел ${nodeId}`,
    };

    const neighbors = getNeighbors(nodeId, edges).reverse();

    for (const { neighborId, edgeId } of neighbors) {
      if (visited.has(neighborId)) continue;

      yield {
        type: "check-edge",
        nodeId,
        edgeId,
        visited: [...visited],
        frontier: [...stack],
        message: `Смотрим ребро ${nodeId} -> ${neighborId}`,
      };

      stack.push(neighborId);

      yield {
        type: "enqueue",
        nodeId: neighborId,
        edgeId,
        visited: [...visited],
        frontier: [...stack],
        message: `Кладем ${neighborId} в стек`,
      };
    }
  }

  yield {
    type: "finish",
    visited: [...visited],
    frontier: [],
    message: `DFS завершен. Порядок обхода: ${[...visited].join(" -> ")}`,
  };
}
