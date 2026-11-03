<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useGraphStore } from "./stores/graphStore";
import type { AlgorithmStep } from "./types/graph";

import NodeEditor from "./components/NodeEditor.vue";
import EdgeEditor from "./components/EdgeEditor.vue";
import GraphCanvas from "./components/GraphCanvas.vue";
import AlgorithmPanel from "./components/AlgorithmPanel.vue";
import ImportExport from "./components/ImportExport.vue";

const graphStore = useGraphStore();

const currentStep = ref<AlgorithmStep | null>(null);

onMounted(() => {
  // Создаем демо-граф только в режиме разработки и если граф пуст
  if (!import.meta.env.DEV) return;
  if (graphStore.nodes.length > 0) return;

  const nodeAId = graphStore.addNode("A", 300, 200);
  const nodeBId = graphStore.addNode("B", 500, 200);
  const nodeCId = graphStore.addNode("C", 400, 350);
  const nodeDId = graphStore.addNode("D", 200, 350);

  graphStore.addEdge(nodeAId, nodeBId, true, 5);
  graphStore.addEdge(nodeBId, nodeCId, true, 3);
  graphStore.addEdge(nodeCId, nodeDId, false, 2);
  graphStore.addEdge(nodeDId, nodeAId, true, 7);
  graphStore.addEdge(nodeBId, nodeDId, false, 4);
});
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
        <GraphCanvas :current-step="currentStep" />
      </main>

      <aside class="sidebar right-sidebar">
        <AlgorithmPanel @step-change="currentStep = $event" />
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
  font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
  background: #f1f5f9;
}

.app-header {
  background: linear-gradient(135deg, #1e293b, #0f172a);
  color: white;
  padding: 1rem 2rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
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

.app-body {
  display: flex;
  flex: 1;
  overflow: hidden;
  gap: 1rem;
  padding: 1rem;
}

.sidebar {
  width: 320px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  overflow-y: auto;
  /* padding: 1rem; */
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.canvas-area {
  flex: 1;
  background: white;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  position: relative;
}

@media (max-width: 900px) {
  .sidebar {
    width: 240px;
  }
}

@media (max-width: 768px) {
  .app-body {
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
