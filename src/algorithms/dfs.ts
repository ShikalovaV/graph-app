import { GraphNode, GraphEdge, AlgorithmStep } from "../types/graph";

export function* dfsGenerator(
  startNodeId: string,
  nodes: GraphNode[],
  edges: GraphEdge[],
): Generator<AlgorithmStep> {
  const visited = new Set<string>();
  const stack: string[] = [startNodeId];
  const path: string[] = [];

  while (stack.length > 0) {
    const nodeId = stack.pop()!;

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
        .reverse()
      
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
            stack.push(neighbor)
        }  
      }  
    }
  }

  yield {type: 'finish', nodeId: '', currentPath: path}
}
