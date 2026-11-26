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
    adjacencyList: (state) => {
      const map = new Map<
        string,
        Array<{
          targetId: string;
          weight: number;
          edgeId: string;
          directed: boolean;
        }>
      >();

      for (const node of state.nodes) {
        map.set(node.id, []);
      }

      for (const edge of state.edges) {
        //Добавляем ребро из sourсe в target
        if (!map.has(edge.sourceId)) map.set(edge.sourceId, []);
        map.get(edge.sourceId)!.push({
          targetId: edge.targetId,
          weight: edge.weight,
          edgeId: edge.id,
          directed: edge.directed,
        });

        // Если ребро ненаправленное, добавляем обратное
        if (!edge.directed) {
          if (!map.has(edge.targetId)) map.set(edge.targetId, []);
          map.get(edge.targetId)!.push({
            targetId: edge.sourceId,
            weight: edge.weight,
            edgeId: edge.id,
            directed: false,
          });
        }
      }

      return map;
    },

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
      if (this.selectedNodeId === nodeId) this.selectedNodeId = undefined;
      if (this.selectedEdgeId) {
        const edge = this.edges.find((e) => e.id === this.selectedEdgeId);
        if (!edge) this.selectedEdgeId = undefined;
      }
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
      if (!Number.isFinite(weight)) {
        throw new Error("Вес ребра должен быть конечным числом");
      }

      const exists = this.edges.some(
        (e) =>
          e.sourceId === sourceId &&
          e.targetId === targetId &&
          e.directed === directed,
      );
      if (exists) {
        throw new Error("Такое ребро уже существует");
      }

      const newEdge: GraphEdge = {
        id: crypto.randomUUID(),
        sourceId,
        targetId,
        directed,
        weight,
      };
      this.edges.push(newEdge);
      return newEdge.id;
    },

    updateEdge(
      edgeId: string,
      patch: Partial<Pick<GraphEdge, "directed" | "weight">>,
    ): void {
      const edge = this.edges.find((e) => e.id === edgeId);
      if (!edge) return;
      if (patch.weight !== undefined) {
        if (patch.weight < 0)
          throw new Error("Вес не может быть отрицательным");
        edge.weight = patch.weight;
      }
      if (patch.directed !== undefined) {
        edge.directed = patch.directed;
      }
    },

    deleteEdge(edgeId: string) {
      this.edges = this.edges.filter((edge) => edge.id !== edgeId);
      if (this.selectedEdgeId === edgeId) this.selectedEdgeId = undefined;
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

    importGraph(data: unknown): ImportResult {
      if (typeof data !== "object" || data === null) {
        return { ok: false, error: "Файл не является JSON-объектом" };
      }

      const obj = data as Record<string, unknown>;

      if (!Array.isArray(obj.nodes)) {
        return {
          ok: false,
          error: "Отсутствует или не является массивом поле nodes",
        };
      }
      if (!Array.isArray(obj.edges)) {
        return {
          ok: false,
          error: "Отсутствует или не является массивом поле edges",
        };
      }

      const nodes: GraphNode[] = [];
      const nodeIds = new Set<string>();

      for (const raw of obj.nodes) {
        if (typeof raw !== "object" || raw === null) {
          return { ok: false, error: "Один из узлов не является объектом" };
        }
        const n = raw as Record<string, unknown>;
        if (
          typeof n.id !== "string" ||
          typeof n.name !== "string" ||
          typeof n.x !== "number" ||
          typeof n.y !== "number"
        ) {
          return {
            ok: false,
            error: `Некорректный узел: ${JSON.stringify(raw)}`,
          };
        }
        if (nodeIds.has(n.id)) {
          return { ok: false, error: `Дублирующийся id узла: ${n.id}` };
        }
        nodeIds.add(n.id);
        nodes.push({ id: n.id, name: n.name, x: n.x, y: n.y });
      }

      const edges: GraphEdge[] = [];
      const edgeIds = new Set<string>();

      for (const raw of obj.edges) {
        if (typeof raw !== "object" || raw === null) {
          return { ok: false, error: "Одно из рёбер не является объектом" };
        }
        const e = raw as Record<string, unknown>;
        if (
          typeof e.id !== "string" ||
          typeof e.sourceId !== "string" ||
          typeof e.targetId !== "string" ||
          typeof e.weight !== "number" ||
          typeof e.directed !== "boolean"
        ) {
          return {
            ok: false,
            error: `Некорректное ребро: ${JSON.stringify(raw)}`,
          };
        }
        if (edgeIds.has(e.id)) {
          return { ok: false, error: `Дублирующийся id ребра: ${e.id}` };
        }
        if (!nodeIds.has(e.sourceId)) {
          return {
            ok: false,
            error: `Ребро ссылается на несуществующий узел: ${e.sourceId}`,
          };
        }
        if (!nodeIds.has(e.targetId)) {
          return {
            ok: false,
            error: `Ребро ссылается на несуществующий узел: ${e.targetId}`,
          };
        }
        if (e.weight < 0) {
          return { ok: false, error: `Отрицательный вес ребра: ${e.weight}` };
        }
        if (!Number.isFinite(e.weight)) {
          return {
            ok: false,
            error: `Вес ребра должен быть конечным числом: ${e.weight}`,
          };
        }
        edgeIds.add(e.id);
        edges.push({
          id: e.id,
          sourceId: e.sourceId,
          targetId: e.targetId,
          weight: e.weight,
          directed: e.directed,
        });
      }
      this.nodes = nodes;
      this.edges = edges;
      this.selectedNodeId = undefined;
      this.selectedEdgeId = undefined;
      return { ok: true };
    },

    exportGraph(): string {
      const payload: SerializedGraph = {
        version: 1,
        nodes: this.nodes,
        edges: this.edges,
      };
      return JSON.stringify(payload, null, 2);
    },

    clearGraph(): void {
      this.nodes = [];
      this.edges = [];
      this.selectedNodeId = undefined;
      this.selectedEdgeId = undefined;
    },

    applyLayout(positions: Record<string, { x: number; y: number }>): void {
      for (const node of this.nodes) {
        if (positions[node.id]) {
          node.x = positions[node.id].x;
          node.y = positions[node.id].y;
        }
      }
    },
  },
});
