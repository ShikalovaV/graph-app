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

export function* bfsGenerator(
  startNodeId: string,
  nodes: GraphNode[],
  edges: GraphEdge[],
): Generator<AlgorithmStep> {
  if (!nodes.find((n) => n.id === startNodeId)) {
    throw new Error(`Стартовый узел ${startNodeId} не найден`);
  }

  const visited = new Set<string>();
  const queue: string[] = [startNodeId];

  yield {
    type: "enqueue",
    nodeId: startNodeId,
    visited: [...visited],
    frontier: [...queue],
    message: `Стартуем из узла ${startNodeId}. Добавляем его в очередь`,
  };

  while (queue.length > 0) {
    const nodeId = queue.shift()!;

    yield {
      type: "dequeue",
      nodeId,
      visited: [...visited],
      frontier: [...queue],
      message: `Извлекли из очереди узел ${nodeId}`,
    };

    if (visited.has(nodeId)) {
      continue;
    }

    visited.add(nodeId);

    yield {
      type: "visit",
      nodeId,
      visited: [...visited],
      frontier: [...queue],
      message: `Посетили узел ${nodeId}`,
    };

    const neighbors = getNeighbors(nodeId, edges);

    for (const { neighborId, edgeId } of neighbors) {
      if (visited.has(neighborId)) continue;

      yield {
        type: "check-edge",
        nodeId,
        edgeId,
        visited: [...visited],
        frontier: [...queue],
        message: `Проверяем ребро ${nodeId} -> ${neighborId}`,
      };

      if (!queue.includes(neighborId)) {
        queue.push(neighborId);

        yield {
          type: "enqueue",
          nodeId: neighborId,
          edgeId,
          visited: [...visited],
          frontier: [...queue],
          message: `Добавили ${neighborId} в очередь`,
        };
      }
    }
  }

  yield {
    type: "finish",
    visited: [...visited],
    frontier: [],
    message: `BFS завершен. Порядок обхода: ${[...visited].join(" -> ")}`,
  };
}