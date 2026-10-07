import { defineStore } from "pinia";
import type {
  GraphNode,
  GraphEdge,
  GraphState,
  SerializedGraph,
} from "../types/graph";

type ImportResult = { ok: true } | { ok: false; error: string };

export const useGraphStore = defineStore("graph", {
  state: (): GraphState => ({
    nodes: [] as GraphNode[],
    edges: [] as GraphEdge[],
    selectedNodeId: undefined,
    selectedEdgeId: undefined,
  }),

  getters: {
    getNodeById: (state) => (id: string) =>
      state.nodes.find((node) => node.id === id),

    getOutgoingEdges: (state) => (nodeId: string) =>
      state.edges.filter((edge) => edge.sourceId === nodeId),

    getIncomingEdges: (state) => (nodeId: string) =>
      state.edges.filter((edge) => edge.targetId === nodeId),
  },

  actions: {
    addNode(name: string, x: number, y: number): string {
      const newNode: GraphNode = {
        id: crypto.randomUUID(),
        name,
        x,
        y,
      };
      this.nodes.push(newNode);
      return newNode.id;
    },

    deleteNode(nodeId: string) {
      this.nodes = this.nodes.filter((node) => node.id !== nodeId);
      this.edges = this.edges.filter(
        (edge) => edge.sourceId !== nodeId && edge.targetId !== nodeId,
      );
    },

    addEdge(
      sourceId: string,
      targetId: string,
      directed: boolean,
      weight = 1,
    ): string {
      if (!this.getNodeById(sourceId)) {
        throw new Error(`Узел-источник ${sourceId} не найден`);
      }
      if (!this.getNodeById(targetId)) {
        throw new Error(`Узел-цель ${targetId} не найден`);
      }
      if (sourceId === targetId) {
        throw new Error("Петли (ребро из узла в себя) не поддерживаются");
      }
      if (weight < 0) {
        throw new Error("Вес ребра не может быть отрицательным");
      }

      const newEdge: GraphEdge = {
        id: crypto.randomUUID(),
        sourceId,
        targetId,
        directed,
        weight,
      };
      this.edges.push(newEdge);
      return newEdge.id
    },

    updateEdge(
      edgeId: string,
      patch: Partial<Pick<GraphEdge, 'directed' | 'weight'>>,
    ): void {
      const edge = this.edges.find((e) => e.id === edgeId)
      if (!edge) return
      if (patch.weight !== undefined) {
        if (patch.weight < 0) throw new Error('Вес не может быть отрицательным')
        edge.weight = patch.weight
      }
      if (patch.directed !== undefined) {
        edge.directed = patch.directed
      }
    },

    deleteEdge(edgeId: string) {
      this.edges = this.edges.filter((edge) => edge.id !== edgeId);
    },

    renameNode(nodeId: string, newName: string) {
      const node = this.nodes.find((n) => n.id === nodeId);
      if (node) node.name = newName;
    },

    updateNodePosition(nodeId: string, x: number, y: number) {
      const node = this.nodes.find((n) => n.id === nodeId);
      if (node) {
        node.x = x;
        node.y = y;
      }
    },

    importGraph(data: unknown) {
      const graph = data as { nodes: GraphNode[]; edges: GraphEdge[] };
      this.nodes = graph.nodes;
      this.edges = graph.edges;
    },

    exportGraph(): string {
      return JSON.stringify(
        {
          nodes: this.nodes,
          edges: this.edges,
        },
        null,
        2,
      );
    },

    clearGraph() {
      this.nodes = [];
      this.edges = [];
    },
  },
});
