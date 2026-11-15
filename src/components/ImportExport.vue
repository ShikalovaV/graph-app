<script setup lang="ts">
import { ref } from "vue";
import { useGraphStore } from "../stores/graphStore";

const graphStore = useGraphStore();

const errorMessage = ref<string | null>(null);
const successMessage = ref<string | null>(null);
const fileInput = ref<HTMLInputElement | null>(null);

// Обработка импорта файла
function handleImport(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];

  if (!file) return;

  // Сбрасываем предыдущие сообщения
  errorMessage.value = null;
  successMessage.value = null;

  const reader = new FileReader();

  reader.onload = (e) => {
    try {
      // Парсим JSON
      const parsedData = JSON.parse(e.target?.result as string);

      // Передаем в стор для валидации и загрузки
      const result = graphStore.importGraph(parsedData);

      if (result.ok) {
        successMessage.value = "Граф успешно импортирован!";
        // Сбрасываем выделение при загрузке нового графа
        graphStore.selectedNodeId = undefined;
        graphStore.selectedEdgeId = undefined;
      } else {
        errorMessage.value = result.error;
      }
    } catch (err) {
      errorMessage.value =
        "Ошибка чтения файла. Убедитесь, что это корректный JSON.";
    }
  };

  reader.onerror = () => {
    errorMessage.value = "Не удалось прочитать файл.";
  };

  reader.readAsText(file);

  target.value = "";
}

// Обработка экспорта в файл
function handleExport() {
  try {
    const jsonString = graphStore.exportGraph();

    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "graph.json";
    document.body.appendChild(a);
    a.click();

    // Очистка
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    successMessage.value = "Граф успешно сохранён!";
    setTimeout(() => {
      successMessage.value = null;
    }, 3000);
  } catch (err) {
    errorMessage.value = "Ошибка при экспорте графа.";
  }
}

// Сброс сообщений при новом действии
function clearMessages() {
  errorMessage.value = null;
  successMessage.value = null;
}
</script>

<template>
  <div class="import-export">
    <h3>Импорт / Экспорт</h3>

    <div class="section">
      <p class="section-desc">Сохраните текущий граф в JSON-файл</p>
      <button class="btn-primary" @click="handleExport">
        📥 Скачать graph.json
      </button>
    </div>

    <div class="section">
      <p class="section-desc">Загрузите граф из JSON-файла</p>
      <input
        ref="fileInput"
        type="file"
        accept=".json"
        @change="handleImport"
        @click="clearMessages"
        class="file-input"
      />
    </div>

    <div v-if="errorMessage" class="message error">⚠️ {{ errorMessage }}</div>

    <div v-if="successMessage" class="message success">
      ✅ {{ successMessage }}
    </div>
  </div>
</template>

<style scoped>
.import-export {
  background: rgba(30, 41, 59, 0.95);
  backdrop-filter: blur(8px);
  padding: 16px;
  border-radius: 12px;
  color: #ffffff;
  width: 100%;
  box-sizing: border-box;
  font-family: "Segoe UI", sans-serif;
}

.import-export h3 {
  margin: 0 0 12px 0;
  font-size: 16px;
}

.section {
  margin-bottom: 16px;
}

.section-desc {
  font-size: 12px;
  color: #94a3b8;
  margin: 0 0 8px 0;
}

.btn-primary {
  width: 100%;
  padding: 10px 16px;
  background: #3b82f6;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  transition: background 0.2s;
}

.btn-primary:hover {
  background: #2563eb;
}

.file-input {
  width: 100%;
  padding: 8px;
  background: #1e293b;
  border: 1px dashed #475569;
  border-radius: 6px;
  color: #cbd5e1;
  font-size: 12px;
  cursor: pointer;
  box-sizing: border-box;
}

.file-input::file-selector-button {
  background-color:  rgba(30, 41, 59, 0.95);
  border: none;
}

.file-input:hover {
  border-color: #3b82f6;
}

.message {
  padding: 10px 12px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.4;
  margin-top: 8px;
}

.message.error {
  background: rgba(239, 68, 68, 0.2);
  color: #fca5a5;
  border: 1px solid rgba(239, 68, 68, 0.4);
}

.message.success {
  background: rgba(34, 197, 94, 0.2);
  color: #86efac;
  border: 1px solid rgba(34, 197, 94, 0.4);
}
</style>
