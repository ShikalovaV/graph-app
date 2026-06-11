import type { GraphNode } from '../types/graph'

export function useGraphLayout() {
    const layoutCircle = (nodes: GraphNode[], centerX: number, centerY: number, radius: number): GraphNode[] => {
        const count = nodes.length
        if (count === 0) return []

        return nodes.map((node, index) => {
            const angle = (index/count) * 2 * Math.PI
            return {
                ...node,
                x: centerX + radius * Math.cos(angle),
                y: centerY + radius * Math.sin(angle)
            }          
        })
    }
    
    return {
        layoutCircle
    }
}