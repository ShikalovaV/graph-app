export interface GraphNode {
    id: string;
    name: string;
    x: number;
    y: number;
}

export interface GraphEdge {
    id: string;
    sourceId: string;
    targetId: string;
    weight: number;
    directed: boolean;
}

export interface GraphState {
    nodes: GraphNode[];
    edges: GraphEdge[];
    selectedNodeId?: string;
    selectedEdgeId?: string;
}

export type AlgorithmStepType =
  | 'visit'      // посетили узел
  | 'enqueue'    // добавили в очередь/стек
  | 'dequeue'    // извлекли
  | 'check-edge' // рассматриваем ребро
  | 'relax'      // обновили расстояние (Dijkstra)
  | 'finish'     // алгоритм завершён
  | 'path'       // найден путь

export interface AlgorithmStep {
  type: AlgorithmStepType
  nodeId?: string
  edgeId?: string
  visited: string[]           // множество посещённых на этом шаге
  frontier: string[]          // стек или очередь
  distances?: Record<string, number>  // только для Dijkstra
  parents?: Record<string, string | null> // для восстановления пути (nodeId -> parentId)
  message: string             // читаемое описание шага
}

export interface SerializedGraph {
  version: 1
  nodes: GraphNode[]
  edges: GraphEdge[]
}