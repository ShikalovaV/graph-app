<script setup lang="ts">
import { ref, computed, registerRuntimeCompiler } from "vue";
import { useGraphStore } from "../stores/graphStore";
import { useGraphLayout} from "../composables/useGraphLayout"

const graphStore = useGraphStore();
const { layoutCircle } = useGraphLayout();

const newNodeName = ref("");

// Получаем выбранный узел
const selectedNode = computed(() => {
  if (!graphStore.selectedNodeId) return null;
  return graphStore.nodes.find((n) => n.id === graphStore.selectedNodeId);
});

function arrangeInCircle() {
  if (graphStore.nodes.length === 0) {
    alert('Нет узлов для расстанвоки');
    return
  }

  //радиус зависит о количества узлов, но не меньше 150 и не боле 300
  const radius = Math.min(300, Math.max(150, graphStore.nodes.length * 80));

  const centerX = 400;
  const centerY = 300;

  const positions = layoutCircle(graphStore.nodes, centerX, centerY, radius);
  graphStore.applyLayout(positions);
}

// Добавление нового узла
function addNode() {
  if (!newNodeName.value.trim()) {
    alert("Введите имя узла");
    return;
  }
  
  // Добавляем узел прмерно в центр видимой области
  const x = 400 + Math.random() * 100 - 50;
  const y = 300 + Math.random() * 100 - 50;
  
  graphStore.addNode(newNodeName.value.trim(), x, y);
  newNodeName.value = "";
}

// Удаление выбранного узла
function deleteSelectedNode() {
  if (!graphStore.selectedNodeId) {
    alert("Выберите узел для удаления");
    return;
  }
  
  if (confirm("Удалить выбранный узел и все связанные рёбра?")) {
    graphStore.deleteNode(graphStore.selectedNodeId);
  }
}

// Переименование узла
function renameNode() {
  if (!selectedNode.value) return;
  
  const newName = prompt("Новое имя узла:", selectedNode.value.name);
  if (newName && newName.trim()) {
    graphStore.renameNode(selectedNode.value.id, newName.trim());
  }
}
</script>

<template>
  <div class="node-editor">
    <h3>Узлы графа</h3>

    <!-- Добавление нового узла -->
    <div class="add-node">
      <input
        v-model="newNodeName"
        placeholder="Имя узла"
        @keyup.enter="addNode"
      />
      <button @click="addNode">Добавить</button>
    </div>
    
    <!-- Авто-раскладка -->
    <div class="layuot-section">
      <button @click="arrangeInCircle" class="btn-layout" :disabled="graphStore.nodes.length === 0">
        ⭕ Расставить по кругу
      </button>
    </div>
    <!-- Список узлов -->
    <div class="nodes-list">
      <div
        v-for="node in graphStore.nodes"
        :key="node.id"
        class="node-item"
        :class="{ selected: node.id === graphStore.selectedNodeId }"
        @click="graphStore.selectedNodeId = node.id"
      >
        <span class="node-name">{{ node.name }}</span>
        <button
          class="delete-btn"
          @click.stop="graphStore.deleteNode(node.id)"
          title="Удалить узел"
        >
        ×
        </button>
      </div>
      <div v-if="graphStore.nodes.length === 0" class="empty-message">
        Нет узлов. Добавьте первый узел выше.
      </div>
    </div>

    <!-- Действия с выбранным узлом -->
    <div v-if="selectedNode" class="selected-actions">
      <button @click="renameNode">Переименовать</button>
      <button @click="deleteSelectedNode" class="danger">Удалить выбранный</button>
    </div>
  </div>
</template>

<style scoped>
.node-editor {
  background: rgba(30, 41, 59, 0.95);
  backdrop-filter: blur(8px);
  padding: 16px;
  border-radius: 12px;
  color: #ffffff;
  width: 100%;
  box-sizing: border-box;
  font-family: "Segoe UI", sans-serif;
}

.node-editor h3 {
  margin: 0 0 24px 0;
  font-size: 16px;
  color: #ffffff;
}

.add-node {
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
}

.add-node input {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid #cbd5e1;
  background-color: #ffffff;
  border-radius: 6px;
  font-size: 13px
}

.add-node button {
  padding: 8px 16px;
  background: #3b82f6;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  transition: background 0.2s;
}

.add-node button:hover {
  background: #2563eb;
}

.nodes-list {
  max-height: 200px;
  overflow-y: auto;
  margin-bottom: 16px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 8px;
}

.node-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  margin-bottom: 4px;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.2s;
}

.node-item:hover {
  background: #f1f5f9;
}

.node-item.selected {
  background: #dbeafe;
  border: 1px solid #3b82f6;
}

.node-name {
  font-weight: 500;
  color: #ffffff;;
}

.delete-btn {
  background: none;
  border: none;
  color: #ef4444;
  font-size: 18px;
  cursor: pointer;
  padding: 0 4px;
  line-height: 1;
}

.delete-btn:hover {
  color: #dc2626;
}

.empty-message {
  text-align: center;
  color: #94a3b8;
  font-size: 12px;
  padding: 16px;
}

.selected-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 12px;
  border-top: 1px solid #e2e8f0;
}

.selected-actions button {
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.2s;
}

.selected-actions button:first-child {
  background: #10b981;
  color: white;
}

.selected-actions button:first-child:hover {
  background: #059669;
}

.selected-actions button.danger {
  background: #ef4444;
  color: white;
}

.selected-actions button.danger:hover {
  background: #dc2626;
}

.layout-section {
  margin-bottom: 12px;
}

.btn-layout {
  width: 100%;
  padding: 8px 12px;
  margin-bottom: 22px;
  background: #3b82f6;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  transition: background 0.2s;
}

.btn-layout:hover:not(:disabled) {
  background: #2563eb;
}

.btn-layout:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>