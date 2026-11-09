<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useGraphStore } from "../stores/graphStore";
import { dfsGenerator } from "../algorithms/dfs";
import { bfsGenerator } from "../algorithms/bfs";
import { dijkstraGenerator } from "../algorithms/dijkstra";
import type { AlgorithmStep } from "../types/graph";

const graphStore = useGraphStore();
const startNodeId = ref<string | null>(null);
const algorithmType = ref<"dfs" | "bfs" | "dijkstra">("dfs");

const generator = ref<Generator<AlgorithmStep> | null>(null);
let autoTimer: number | null = null;

const isAutoRunning = ref(false);
const currentStep = ref<AlgorithmStep | null>(null);
const stepIndex = ref(0);
const autoSpeed = ref(1000); // мс между шагами

// Эмитим currentStep вверх для GraphCanvas
const emit = defineEmits<{
  (e: "stepChange", step: AlgorithmStep | null): void;
}>();

// Следим за изменением шага и передаём его в Canvas
watch(currentStep, (newStep) => {
  emit("stepChange", newStep);
});

// Выделяем узел при выборе в селекте
watch(startNodeId, (newNodeId) => {
  if (newNodeId) {
    graphStore.selectedNodeId = newNodeId;
    graphStore.selectedEdgeId = undefined;
  }
});

function initialize() {
  if (!startNodeId.value) {
    alert("Выберите стартовый узел!");
    return;
  }

  try {
    switch (algorithmType.value) {
      case "dfs":
        generator.value = dfsGenerator(startNodeId.value, graphStore.nodes, graphStore.edges);
        break;
      case "bfs":
        generator.value = bfsGenerator(startNodeId.value, graphStore.nodes, graphStore.edges);
        break;
      case "dijkstra":
        generator.value = dijkstraGenerator(startNodeId.value, graphStore.nodes, graphStore.edges);
        break;
    }

    stepIndex.value = 0;
    currentStep.value = null;
    isAutoRunning.value = false;
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
  } catch (error) {
    alert(error instanceof Error ? error.message : "Ошибка инициализации");
  }
}

function nextStep() {
  if (!generator.value) return;

  const result = generator.value.next();
  if (!result.done) {
    currentStep.value = result.value;
    stepIndex.value++;
  } else {
    currentStep.value = result.value;
    isAutoRunning.value = false;
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
  }
}

function autoRun() {
  if (!generator.value || isAutoRunning.value) return;

  isAutoRunning.value = true;
  autoTimer = window.setInterval(() => {
    const result = generator.value?.next();
    if (result && !result.done) {
      currentStep.value = result.value;
      stepIndex.value++;
    } else {
      stop();
      if (result) {
        currentStep.value = result.value;
      }
    }
  }, autoSpeed.value);
}

function stop() {
  isAutoRunning.value = false;
  if (autoTimer) {
    clearInterval(autoTimer);
    autoTimer = null;
  }
}

function reset() {
  stop();
  generator.value = null;
  currentStep.value = null;
  stepIndex.value = 0;
  emit("stepChange", null);
}

const getStepTypeText = computed(() => {
  if (!currentStep.value) return "";
  const types: Record<string, string> = {
    visit: "Посещение",
    enqueue: "Добавление",
    dequeue: "Извлечение",
    "check-edge": "Проверка ребра",
    relax: "Обновление",
    finish: "Завершение",
  };
  return types[currentStep.value.type] || currentStep.value.type;
});

const getNodeName = computed(() => {
  if (!currentStep.value?.nodeId) return "";
  const node = graphStore.nodes.find((n) => n.id === currentStep.value!.nodeId);
  return node?.name || "";
});
</script>

<template>
  <div class="algorithm-panel">
    <h3>Алгоритмы на графах</h3>

    <div class="control-group">
      <label>Стартовый узел</label>
      <select v-model="startNodeId">
        <option :value="null" disabled>Выберите узел</option>
        <option
          v-for="node in graphStore.nodes"
          :key="node.id"
          :value="node.id"
        >
          {{ node.name }}
        </option>
      </select>
    </div>

    <div class="control-group">
      <label>Алгоритм:</label>
      <select v-model="algorithmType">
        <option value="dfs">DFS (поиск в глубину)</option>
        <option value="bfs">BFS (поиск в ширину)</option>
        <option value="dijkstra">Dijkstra (кратчайший путь)</option>
      </select>
    </div>

    <div class="buttons">
      <button @click="initialize" :disabled="!startNodeId">
        Инициализировать
      </button>
      <button @click="nextStep" :disabled="!generator">
        Следующий шаг
      </button>
      <button @click="autoRun" :disabled="!generator || isAutoRunning">
        Автозапуск
      </button>
      <button @click="stop" :disabled="!isAutoRunning">
        Стоп
      </button>
      <button @click="reset" :disabled="!generator || isAutoRunning">
        Сброс
      </button>
    </div>

    <div v-if="currentStep" class="step-info">
      <div class="step-type" :class="currentStep.type">
        {{ getStepTypeText }}
      </div>
      <div class="step-node" v-if="currentStep.nodeId">
        Узел: <strong>{{ getNodeName }}</strong>
      </div>
      <div class="step-message">{{ currentStep.message }}</div>
      <div class="step-counter">Шаг: {{ stepIndex }}</div>
    </div>

    <div v-if="algorithmType === 'dijkstra' && currentStep?.distances" class="distances">
      <h4>Расстояния:</h4>
      <div class="distance-item" v-for="(dist, nodeId) in currentStep.distances" :key="nodeId">
        <span>{{ graphStore.nodes.find(n => n.id === nodeId)?.name }}:</span>
        <span :class="{ infinity: dist === Infinity }">
          {{ dist === Infinity ? '∞' : dist }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.algorithm-panel {
  background: rgba(30, 41, 59, 0.95);
  backdrop-filter: blur(8px);
  padding: 16px;
  border-radius: 12px;
  color: white;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  font-family: "Segoe UI", sans-serif;
}

.algorithm-panel h3 {
  margin: 0 0 12px 0;
  font-size: 16px;
}

.control-group {
  margin-bottom: 24px;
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
  color: #ffffff;
  font-size: 13px;
  cursor: pointer;
}

select option {
  background: #1e293b;
  color: white;
}

.buttons {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 16px;
}

button {
  padding: 8px 12px;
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
  margin-bottom: 4px;
  padding: 4px 8px;
  border-radius: 4px;
  display: inline-block;
}

.step-type.visit {
  color: #22c55e;
  background: rgba(34, 197, 94, 0.2);
}

.step-type.enqueue {
  color: #3b82f6;
  background: rgba(59, 130, 246, 0.2);
}

.step-type.dequeue {
  color: #f59e0b;
  background: rgba(245, 158, 11, 0.2);
}

.step-type.finish {
  color: #10b981;
  background: rgba(16, 185, 129, 0.2);
}

.step-node {
  margin-bottom: 4px;
}

.step-message {
  font-style: italic;
  color: #cbd5e1;
  margin: 8px 0;
  padding: 8px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 4px;
}

.step-counter {
  margin-top: 8px;
  color: #94a3b8;
  font-size: 11px;
}

.distances {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.2);
}

.distances h4 {
  margin: 0 0 8px 0;
  font-size: 13px;
  color: #94a3b8;
}

.distance-item {
  display: flex;
  justify-content: space-between;
  padding: 4px 8px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 4px;
  margin-bottom: 4px;
  font-size: 12px;
  font-family: monospace;
}

.distance-item .infinity {
  color: #ef4444;
}
</style>