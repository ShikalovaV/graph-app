import { defineStore } from 'pinia';
import type { GraphNode,  GraphEdge, GraphState} from '../types/graph'; 

export const useGraphStore = defineStore('graph', {
    state: (): GraphState => ({
        nodes: [] as GraphNode[],
        edges: [] as GraphEdge[],
        selectedNodeId: undefined,
        selectedEdgeId: undefined,
    }),

    getters: {
        getNodeById: (state) => (id: string) =>
            state.nodes.find(node => node.id === id),

        getOutgoingEdges: (state) => (nodeId: string) =>
            state.edges.filter(edge => edge.sourceId === nodeId), 

        getIncomingEdges: (state) => (nodeId: string) =>
            state.edges.filter(edge => edge.targetId === nodeId), 
    },

    actions: {
        addNode(name: string, x: number, y: number) {
            const newNode: GraphNode = {
                id: crypto.randomUUID(),
                name,
                x,
                y,
            }
            this.nodes.push(newNode)
            return newNode.id
        },
        
        deleteNode(nodeId: string) {
            this.nodes = this.nodes.filter(node => node.id !== nodeId)
            this.edges = this.edges.filter(
                edge => edge.sourceId !== nodeId && edge.targetId !== nodeId
            )
        }, 

        addEdge(sourceId: string,  targetId: string, directed: boolean, weight?: number) {
            const newEdge: GraphEdge = {
                id: crypto.randomUUID(),
                sourceId,
                targetId,
                directed, 
                weight,
            }
            this.edges.push(newEdge)
        },

        deleteEdge(edgeId: string) {
            this.edges = this.edges.filter(edge => edge.id !== edgeId)
        },

        renameNode(nodeId: string, newName: string) {
            const node = this.nodes.find(n => n.id === nodeId)
            if (node) node.name = newName
        },

        updateNodePosition(nodeId: string, x: number, y: number) {
            const node = this.nodes.find(n => n.id === nodeId)
            if (node) {
                node.x = x
                node.y = y
            }
        },

        importGraph(data: unknown) {
            const graph = data as {nodes: GraphNode[], edges: GraphEdge[]}
            this.nodes = graph.nodes
            this.edges = graph.edges
        },

        exportGraph(): string {
            return JSON.stringify({
                nodes: this.nodes,
                edges: this.edges,
            }, null, 2)
        }, 

        clearGraph() {
            this.nodes = []
            this.edges = []
        },
    },
})