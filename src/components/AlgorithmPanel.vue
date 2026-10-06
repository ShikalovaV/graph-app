<script setup lang="ts">
import { ref, computed } from "vue";
import { useGraphStore } from "../stores/graphStore";
import { dfsGenerator } from "../algorithms/dfs";
import type { AlgorithmStep } from "../types/graph";

const graphStore = useGraphStore();
const startNodeId = ref<string | null>(null);
const algorithmType = ref<"dfs">("dfs");

let generator: Generator<AlgorithmStep> | null = null;
let autoTimer: number | null = null;

const isAutoRunning = ref(false);
const currentStep = ref<AlgorithmStep | null>(null);
const stepIndex = ref(0);
const steps = ref<AlgorithmStep[]>([]);
</script>

<template>
  <div class="algorithm-panel">
    <h3>Алгоритмы на графах</h3>

    <div class="control-group">
      <label>Стартовый узел</label>
      <select v-model="startNodeId">
        <option :value="null">Выберите узел</option>
        <option
          v-for="GraphNode in graphStore.nodes"
          :key="GraphNode.id"
          :value="GraphNode.id"
        >
          {{ GraphNode.name }}
        </option>
      </select>
    </div>

    <div class="control-group">
      <label>Алгоритм:</label>
      <select v-model="algorithmType">
        <option value="dfs">DFS(поиск в глубину)</option>
      </select>
    </div>

    <div class="buttons">
      <button @click="" :disabled="!startNodeId">Инициализировать</button>
      <button @click="" :disabled="!generator">Следующий шаг</button>
      <button @click="" :disabled="!generator || isAutoRunning">
        Автозапуск
      </button>
      <button @click="" :disabled="!isAutoRunning">Стоп</button>
      <button @click="" :disabled="!generator || isAutoRunning">Сброс</button>
    </div>

    <div v-if="currentStep" class="step-info">
      <div class="step-type">
        {{ currentStep.type === "visit" ? "Посещение" : "Завершение" }}
      </div>
      <div class="step-node" v-if="currentStep.nodeId">
        Узел: <strong></strong>
      </div>
      <div class="step-path">Путь:</div>
      <div class="step-counter">Шaг:</div>
    </div>
  </div>
</template>

<style scoped>
.algorithm-panel {
  position: fixed;
  bottom: 80px;
  right: 16px;
  background: rgba(30, 41, 59, 0.95);
  backdrop-filter: blur(8px);
  padding: 16px;
  border-radius: 12px;
  color: white;
  max-width: 280px;
  z-index: 20;
  font-family: "Segoe UI", sans-serif;
}

.algorithm-panel h3 {
  margin: 0 0 12px 0;
  font-size: 16px;
}

.control-group {
  margin-bottom: 12px;
}

.control-group label {
  display: block;
  font-size: 12px;
  margin-bottom: 4px;
  color: #94a3b8;
}

select {
  width: 100%;
  padding: 8px 12px;
  border-radius: 8px;
  border: none;
  background: #1e293b;
  color: white;
  font-size: 13px;
}

.buttons {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 16px;
}

button {
  padding: 6px 12px;
  border-radius: 6px;
  border: none;
  background: #3b82f6;
  color: white;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

button:hover:not(:disabled) {
  background: #2563eb;
  transform: translateY(-1px);
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.step-info {
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.2);
  font-size: 12px;
}

.step-type {
  font-weight: bold;
  color: #22c55e;
  margin-bottom: 4px;
}

.step-node {
  margin-bottom: 4px;
}

.step-path {
  font-family: monospace;
  word-break: break-all;
  font-size: 11px;
}

.step-counter {
  margin-top: 8px;
  color: #94a3b8;
}
</style>
