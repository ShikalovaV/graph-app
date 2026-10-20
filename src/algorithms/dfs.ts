import { GraphNode, GraphEdge, AlgorithmStep } from "../types/graph";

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
  const path: string[] = [];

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
      }
      continue
    }

    visited.add(nodeId)

    yield {
        type: "visit",
        nodeId,
        visited: [...visited],
        frontier: [...stack],
        message: `Посетили узел ${nodeId}`,
      }

    if (!visited.has(nodeId)) {
      visited.add(nodeId);
      path.push(nodeId);

      yield {
        type: "visit",
        nodeId,
        currentPath: [...path],
      };

      const neighbors = edges
        .filter((edge) => edge.sourceId === nodeId)
        .map((edge) => edge.targetId)
        .reverse();

      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          stack.push(neighbor);
        }
      }
    }
  }

  yield { type: "finish", nodeId: "", currentPath: path };
}
