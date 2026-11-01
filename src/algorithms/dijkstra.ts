import { GraphNode, GraphEdge, AlgorithmStep } from "../types/graph";

function getNeighbors(
  nodeId: string,
  edges: GraphEdge[],
): { neighborId: string; edgeId: string; weight: number }[] {
  const result: { neighborId: string; edgeId: string; weight: number }[] = [];
  for (const edge of edges) {
    if (edge.sourceId === nodeId) {
      result.push({ neighborId: edge.targetId, edgeId: edge.id, weight: edge.weight });
    }
    if (!edge.directed && edge.targetId === nodeId) {
      result.push({ neighborId: edge.sourceId, edgeId: edge.id, weight: edge.weight });
    }
  }
  return result;
}

export function* dijkstraGenerator(
  startNodeId: string,
  nodes: GraphNode[],
  edges: GraphEdge[],
): Generator<AlgorithmStep> {
  if (!nodes.find((n) => n.id === startNodeId)) {
    throw new Error(`Стартовый узел ${startNodeId} не найден`);
  }

  const distances: Record<string, number> = {};
  const parents: Record<string, string | null> = {};
  const visited = new Set<string>();
  const queue: string[] = [startNodeId];

  // Инициализация расстояний
  for (const node of nodes) {
    distances[node.id] = node.id === startNodeId ? 0 : Infinity;
    parents[node.id] = null;
  }

  yield {
    type: "enqueue",
    nodeId: startNodeId,
    visited: [...visited],
    frontier: [...queue],
    distances: { ...distances },
    parents: { ...parents },
    message: `Стартуем из узла ${startNodeId}. Расстояние до него = 0`,
  };

  while (queue.length > 0) {
    // Находим узел с минимальным расстоянием
    let minDist = Infinity;
    let minIndex = 0;
    for (let i = 0; i < queue.length; i++) {
      if (distances[queue[i]] < minDist) {
        minDist = distances[queue[i]];
        minIndex = i;
      }
    }
    const nodeId = queue.splice(minIndex, 1)[0];

    yield {
      type: "dequeue",
      nodeId,
      visited: [...visited],
      frontier: [...queue],
      distances: { ...distances },
      parents: { ...parents },
      message: `Выбрали узел ${nodeId} с минимальным расстоянием ${minDist}`,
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
      distances: { ...distances },
      parents: { ...parents },
      message: `Посетили узел ${nodeId} (расстояние: ${distances[nodeId]})`,
    };

    const neighbors = getNeighbors(nodeId, edges);

    for (const { neighborId, edgeId, weight } of neighbors) {
      if (visited.has(neighborId)) continue;

      yield {
        type: "check-edge",
        nodeId,
        edgeId,
        visited: [...visited],
        frontier: [...queue],
        distances: { ...distances },
        parents: { ...parents },
        message: `Проверяем ребро ${nodeId} -> ${neighborId} (вес: ${weight})`,
      };

      const newDist = distances[nodeId] + weight;

      if (newDist < distances[neighborId]) {
        distances[neighborId] = newDist;
        parents[neighborId] = nodeId;

        yield {
          type: "relax",
          nodeId: neighborId,
          edgeId,
          visited: [...visited],
          frontier: [...queue],
          distances: { ...distances },
          parents: { ...parents },
          message: `Обновили расстояние до ${neighborId}: ${newDist}`,
        };

        if (!queue.includes(neighborId)) {
          queue.push(neighborId);
        }
      }
    }
  }

  yield {
    type: "finish",
    visited: [...visited],
    frontier: [],
    distances: { ...distances },
    parents: { ...parents },
    message: `Dijkstra завершен`,
  };
}