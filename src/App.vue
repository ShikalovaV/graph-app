<script setup lang="ts">
import NodeEditor from './components/NodeEditor.vue'
import EdgeEditor from './components/EdgeEditor.vue'
import GraphCanvas from './components/NodeEditor.vue'
import AlgorithmPanel from './components/AlgorithmPanel.vue'
import ImportExport from './components/ImportExport.vue'

import { useGraphStore } from './stores/graphStore'
const graphStore = useGraphStore()

import { onMounted } from 'vue'

onMounted(() => {
  if (graphStore.nodes.length === 0) {
    graphStore.addNode('A', 300, 200)
    graphStore.addNode('B', 500, 200) 
    graphStore.addNode('C', 400, 350) 
    graphStore.addNode('D', 200, 350) 

    graphStore.addEdge('A','B', true, 5)
    graphStore.addEdge('B','C', true, 3)
    graphStore.addEdge('C','D', false, 2)
    graphStore.addEdge('D','A', true, 7)
    graphStore.addEdge('b','d', false, 4)
  }
})
</script>

<template>
  <div class="app">
    <header class="app-header">
      <h1>Визуализация графов</h1>
      <p>Работа с графами: визуализация, алгоритмы, импорт/экспорт</p>
    </header>

    <div class="app-body">
      <aside class="sidebar left-sidebar">
        <NodeEditor />
        <EdgeEditor />
      </aside>

      <main class="canvas-area">
        <GraphCanvas />
      </main>

      <aside class="sidebar right-sidebar">
        <AlgorithmPanel />
        <ImportExport />
      </aside>
    </div>
  </div>
</template>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  height: 100vh;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  background: #f1f5f9;
}

.app-header {
  background: linear-gradient(135deg, #1e293b, #0f172a);
  color: white;
  padding: 1rem 2rem;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.app-header h1 {
  margin: 0;
  font-size: 1.75rem;
}

.app-header p {
  margin: 0.25rem 0 0;
  opacity: 0.8;
  font-size: 0.875rem;
}

.app-main {
  display: flex;
  flex: 1;
  overflow: hidden;
  gap: 1rem;
  padding: 1rem;
}

.sidebar {
  width: 280px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
  overflow-y: auto;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.canvas-area {
  flex: 1;
  background: white;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
  overflow: hidden;
  position: relative;
}

.app-footer {
  background: white;
  padding: 0.5rem 1rem;
  text-align: center;
  font-size: 0.75rem;
  color: #64748b;
  border-top: 1px solid #e2e8f0;
}

@media (max-width: 900px) {
  .sidebar {
    width: 240px;
  }
}

@media (max-width: 768px) {
  .app-main {
    flex-direction: column;
  }
  
  .sidebar {
    width: auto;
    flex-direction: row;
    flex-wrap: wrap;
  }
  
  .left-sidebar,
  .right-sidebar {
    max-height: 200px;
  }
}
</style>