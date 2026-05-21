export interface Node {
    id: string;
    name: string;
    x: number;
    y: number;
}

export interface Edge {
    id: string;
    sourceId: string;
    targetId: string;
    weight?: number;
    directed: boolean;
}

export interface GraphState {
    nodes: Node[];
    edges: Edge[];
    selectedNodeId?: string;
    selectedEdgeId?: string;
}

export interface AlgorithmStep {
    type: 'visit' | 'check' | 'finish';
    nodeId: string;
    currentPath?: string[];
    distance?: Record<string, number>; 
}