<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, computed } from "vue";
import type { GraphNode, AlgorithmStep } from "../types/graph";
import { useGraphStore } from "../stores/graphStore";

const props = defineProps<{ currentStep?: AlgorithmStep | null }>();

const graphStore = useGraphStore();

const canvasRef = ref<HTMLCanvasElement | null>(null);
const containerRef = ref<HTMLDivElement | null>(null);

// Параметры зума и панорамирования
const scale = ref(1);
const offsetX = ref(0);
const offsetY = ref(0);

// Для панорамирования мышью
const isPanning = ref(false);
const panStartX = ref(0);
const panStartY = ref(0);
const panStartOffsetX = ref(0);
const panStartOffsetY = ref(0);

const width = ref(800);
const height = ref(600);

const dragging = ref(false);
const dragTarget = ref<GraphNode | null>(null);
const dragStartX = ref(0);
const dragStartY = ref(0);
const downPoint = ref<{ x: number; y: number } | null>(null);

// Константы
const NODE_RADIUS = 30;
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 3;
const CLICK_THRESHOLD = 5;

// Флаг для отслеживания, было ли уже начальное центрирование
let hasCentered = false;

// Вычисляемое значение для отображения масштаба в процентах
const scalePercent = computed(() => Math.round(scale.value * 100));

// Преобразование координат экрана в координаты canvas
function screenToCanvas(screenX: number, screenY: number, rect: DOMRect) {
  return {
    x: (screenX - rect.left - offsetX.value) / scale.value,
    y: (screenY - rect.top - offsetY.value) / scale.value,
  };
}

// Центрирование графа
function centerGraph() {
  if (graphStore.nodes.length === 0) return;

  if (graphStore.nodes.length === 1) {
    const n = graphStore.nodes[0];
    scale.value = 1;
    offsetX.value = width.value / 2 - n.x;
    offsetY.value = height.value / 2 - n.y;
    draw();
    return;
  }

  // Находим границы графа
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;

  graphStore.nodes.forEach((node) => {
    minX = Math.min(minX, node.x);
    minY = Math.min(minY, node.y);
    maxX = Math.max(maxX, node.x);
    maxY = Math.max(maxY, node.y);
  });

  // Добавляем отступы
  const padding = 50;
  const graphWidth = maxX - minX + 2 * NODE_RADIUS + padding * 2;
  const graphHeight = maxY - minY + 2 * NODE_RADIUS + padding * 2;

  // Вычисляем масштаб, чтобы граф поместился
  const scaleX = width.value / graphWidth;
  const scaleY = height.value / graphHeight;
  let newScale = Math.min(scaleX, scaleY, 1);
  newScale = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, newScale));

  // Центрируем
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  scale.value = newScale;
  offsetX.value = width.value / 2 - centerX * scale.value;
  offsetY.value = height.value / 2 - centerY * scale.value;

  draw();
}

function draw() {
  const canvas = canvasRef.value;
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Очищаем canvas
  ctx.clearRect(0, 0, width.value, height.value);

  // Рисуем фон
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, width.value, height.value);

  // Рисуем сетку для ориентира
  drawGrid(ctx);

  //Map для быстрого доступа к узлам по id
  const nodeMap = new Map(graphStore.nodes.map((n) => [n.id, n]));

  const step = props.currentStep ?? null;
  const visitedSet = new Set(step?.visited ?? []);
  const currentId = step?.nodeId;
  const currentEdgeId = step?.edgeId;

  ctx.save();

  // Применяем трансформации (зум и панорамирование)
  ctx.translate(offsetX.value, offsetY.value);
  ctx.scale(scale.value, scale.value);

  // Рисуем ребра
  graphStore.edges.forEach((edge) => {
    const source = nodeMap.get(edge.sourceId);
    const target = nodeMap.get(edge.targetId);

    if (!source || !target) return;

    // Вычисляем точки на границе узлов
    const angle = Math.atan2(target.y - source.y, target.x - source.x);

    const startX = source.x + NODE_RADIUS * Math.cos(angle);
    const startY = source.y + NODE_RADIUS * Math.sin(angle);

    const endX = target.x - NODE_RADIUS * Math.cos(angle);
    const endY = target.y - NODE_RADIUS * Math.sin(angle);

    // Рисуем линию
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);

    if (step && edge.id === currentEdgeId) {
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 4;
    } else {
      ctx.strokeStyle = edge.directed ? "#22c55e" : "#3b82f6";
      ctx.lineWidth = 2;
    }
    ctx.stroke();

    // Рисуем стрелку для направленных ребер
    if (edge.directed) {
      drawArrow(ctx, endX, endY, angle);
    }

    const midX = (source.x + target.x) / 2;
    const midY = (source.y + target.y) / 2;
    ctx.fillStyle = "#000000";
    ctx.font = `${14 / scale.value}px Arial`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Рисуем фон для веса
    const text = edge.weight.toString();
    const metrics = ctx.measureText(text);
    const padding = 4;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(
      midX - metrics.width / 2 - padding,
      midY - 10 - 8,
      metrics.width + padding * 2,
      16,
    );
    ctx.fillStyle = "#000000";
    ctx.fillText(text, midX, midY - 10);
  });

  // Рисуем узлы
  graphStore.nodes.forEach((node) => {
    ctx.beginPath();
    ctx.arc(node.x, node.y, NODE_RADIUS, 0, 2 * Math.PI);

    // Тень для узлов
    ctx.shadowBlur = 5;
    ctx.shadowColor = "rgba(0,0,0,0.3)";

    let fill = "#3b82f6";
    if (step) {
      if (node.id === currentId)
        fill = "#f59e0b"; // текущий
      else if (visitedSet.has(node.id)) fill = "#22c55e"; // посещённый
    } else if (graphStore.selectedNodeId === node.id) {
      fill = "#8b5cf6"; // выделенный узел.
    }
    ctx.fillStyle = fill;
    ctx.fill();

    ctx.strokeStyle = "#1e40af";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Убираем тень для текста
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#ffffff";
    ctx.font = `bold ${16 / scale.value}px Arial`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(node.name, node.x, node.y);
  });

  ctx.restore();
}

function drawGrid(ctx: CanvasRenderingContext2D) {
  const gridSize = 50;
  const startX = -offsetX.value / scale.value;
  const startY = -offsetY.value / scale.value;
  const endX = startX + width.value / scale.value;
  const endY = startY + height.value / scale.value;

  ctx.save();
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 0.5;

  // Вертикальные линии
  for (
    let x = Math.floor(startX / gridSize) * gridSize;
    x <= endX;
    x += gridSize
  ) {
    ctx.beginPath();
    ctx.moveTo(x, startY);
    ctx.lineTo(x, endY);
    ctx.stroke();
  }

  // Горизонтальные линии
  for (
    let y = Math.floor(startY / gridSize) * gridSize;
    y <= endY;
    y += gridSize
  ) {
    ctx.beginPath();
    ctx.moveTo(startX, y);
    ctx.lineTo(endX, y);
    ctx.stroke();
  }

  ctx.restore();
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
) {
  const arrowSize = 12;

  ctx.beginPath();

  const leftAngle = angle + Math.PI / 6;
  const leftX = x - arrowSize * Math.cos(leftAngle);
  const leftY = y - arrowSize * Math.sin(leftAngle);

  const rightAngle = angle - Math.PI / 6;
  const rightX = x - arrowSize * Math.cos(rightAngle);
  const rightY = y - arrowSize * Math.sin(rightAngle);

  ctx.moveTo(x, y);
  ctx.lineTo(leftX, leftY);
  ctx.lineTo(rightX, rightY);
  ctx.fillStyle = "#22c55e";
  ctx.fill();
}

function handleWheel(e: WheelEvent) {
  e.preventDefault();

  const canvas = canvasRef.value;
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;

  // Точка под курсором в координатах canvas до зума
  const beforeZoomX = (mouseX - offsetX.value) / scale.value;
  const beforeZoomY = (mouseY - offsetY.value) / scale.value;

  // Изменяем масштаб
  const delta = e.deltaY > 0 ? 0.9 : 1.1;
  let newScale = scale.value * delta;
  newScale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, newScale));

  if (newScale === scale.value) return;

  scale.value = newScale;

  // Корректируем смещение, чтобы точка под курсором осталась на месте
  offsetX.value = mouseX - beforeZoomX * scale.value;
  offsetY.value = mouseY - beforeZoomY * scale.value;

  draw();
}

function handleMouseDown(e: MouseEvent) {
  const canvas = canvasRef.value;
  if (!canvas) return;

  downPoint.value = { x: e.clientX, y: e.clientY };

  const rect = canvas.getBoundingClientRect();
  const { x: mouseX, y: mouseY } = screenToCanvas(e.clientX, e.clientY, rect);

  // Проверяем, попали ли в узел
  const clickedNode = graphStore.nodes.find((node: GraphNode) => {
    const dx = mouseX - node.x;
    const dy = mouseY - node.y;
    return Math.sqrt(dx * dx + dy * dy) < NODE_RADIUS;
  });

  if (clickedNode) {
    // Перетаскивание узла
    dragging.value = true;
    dragTarget.value = clickedNode;
    dragStartX.value = mouseX - clickedNode.x;
    dragStartY.value = mouseY - clickedNode.y;
    canvas.style.cursor = "grabbing";
  } else if (e.button === 0) {
    // Панорамирование (только если не нажали на узел)
    isPanning.value = true;
    panStartX.value = e.clientX;
    panStartY.value = e.clientY;
    panStartOffsetX.value = offsetX.value;
    panStartOffsetY.value = offsetY.value;
    canvas.style.cursor = "grabbing";
  }
}

function handleMouseMove(e: MouseEvent) {
  const canvas = canvasRef.value;
  if (!canvas) return;

  if (dragging.value && dragTarget.value) {
    // Перетаскивание узла
    const rect = canvas.getBoundingClientRect();
    const { x: mouseX, y: mouseY } = screenToCanvas(e.clientX, e.clientY, rect);

    graphStore.updateNodePosition(
      dragTarget.value.id,
      mouseX - dragStartX.value,
      mouseY - dragStartY.value,
    );
  } else if (isPanning.value) {
    // Панорамирование
    const dx = e.clientX - panStartX.value;
    const dy = e.clientY - panStartY.value;

    offsetX.value = panStartOffsetX.value + dx;
    offsetY.value = panStartOffsetY.value + dy;

    draw();
  }
}

function handleMouseUp(e: MouseEvent) {
  if (downPoint.value) {
    const dx = e.clientX - downPoint.value.x;
    const dy = e.clientY - downPoint.value.y;
    const moved = Math.sqrt(dx * dx + dy * dy) > CLICK_THRESHOLD;

    if (!moved && dragTarget.value) {
      // клик по узлу.
      graphStore.selectedNodeId =
        graphStore.selectedNodeId === dragTarget.value.id
          ? undefined
          : dragTarget.value.id;
    } else if (!moved && !dragTarget.value && e.button === 0) {
      // Клик по пустому месту — снимаем выделение.
      graphStore.selectedNodeId = undefined;
      graphStore.selectedEdgeId = undefined;
    }
  }
  dragging.value = false;
  dragTarget.value = null;
  isPanning.value = false;
  downPoint.value = null;

  if (canvasRef.value) {
    canvasRef.value.style.cursor = "grab";
  }
}

function resizeCanvas() {
  if (containerRef.value && canvasRef.value) {
    const rect = containerRef.value.getBoundingClientRect();
    width.value = rect.width;
    height.value = rect.height;

    canvasRef.value.width = width.value;
    canvasRef.value.height = height.value;

    // Центрируем при изменении размера, если есть узлы
    if (graphStore.nodes.length > 0) {
      centerGraph();
    } else {
      draw(); // Перерисовываем фон и сетку для пустого графа
    }
  }
}

// Сброс зума и панорамирования
function resetView() {
  centerGraph();
}

// Функции для внешнего управления
function zoomIn() {
  scale.value = Math.min(MAX_ZOOM, scale.value * 1.2);
  draw();
}

function zoomOut() {
  scale.value = Math.max(MIN_ZOOM, scale.value * 0.8);
  draw();
}

// Обработка клавиш
function handleKeyDown(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey) {
    switch (e.key) {
      case "0": // Ctrl/Cmd + 0 - сброс зума
        e.preventDefault();
        resetView();
        break;
      case "=": // Ctrl/Cmd + = - увеличение
      case "+":
        e.preventDefault();
        zoomIn();
        break;
      case "-": // Ctrl/Cmd + - - уменьшение
        e.preventDefault();
        zoomOut();
        break;
    }
  }
}

onMounted(() => {
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("keydown", handleKeyDown);
});

onUnmounted(() => {
  window.removeEventListener("resize", resizeCanvas);
  window.removeEventListener("keydown", handleKeyDown);
});

// Следим за изменениями графа
watch(
  () => [graphStore.nodes, graphStore.edges, props.currentStep],
  () => {
    draw();
    // Центрируем только один раз при появлении узлов
    if (!hasCentered && graphStore.nodes.length > 0) {
      hasCentered = true;
      setTimeout(() => {
        centerGraph();
      }, 50);
    }
  },
  { deep: true },
);

// Экспортируем функции для использования извне
defineExpose({
  resetView,
  zoomIn,
  zoomOut,
  centerGraph,
});
</script>

<template>
  <div ref="containerRef" class="graph-canvas" @wheel="handleWheel">
    <canvas
      ref="canvasRef"
      :width="width"
      :height="height"
      style="cursor: grab"
      @mousedown="handleMouseDown"
      @mousemove="handleMouseMove"
      @mouseup="handleMouseUp"
      @mouseleave="handleMouseUp"
    />
    <!-- Информация о масштабе -->
    <div class="zoom-info">
      <span>🔍 Масштаб: {{ scalePercent }}%</span>
      <button @click="zoomOut" class="zoom-btn" title="Уменьшить (Ctrl+-)">
        −
      </button>
      <button @click="resetView" class="zoom-btn" title="Сброс (Ctrl+0)">
        ⟳
      </button>
      <button @click="zoomIn" class="zoom-btn" title="Увеличить (Ctrl++)">
        +
      </button>
    </div>
  </div>
</template>

<style scoped>
.graph-canvas {
  width: 100%;
  height: 100%;
  background: #f8fafc;
  overflow: hidden;
  position: relative;
}

canvas {
  display: block;
  width: 100%;
  height: 100%;
}

canvas:active {
  cursor: grabbing;
}

.zoom-info {
  position: absolute;
  bottom: 16px;
  right: 16px;
  background: rgba(30, 41, 59, 0.95);
  backdrop-filter: blur(8px);
  padding: 8px 12px;
  border-radius: 12px;
  font-size: 13px;
  font-family: "Segoe UI", monospace;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  display: flex;
  gap: 8px;
  align-items: center;
  z-index: 10;
  color: white;
  font-weight: 500;
}

.zoom-btn {
  background: #3b82f6;
  color: white;
  border: none;
  padding: 4px 10px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: bold;
  transition: all 0.2s;
  min-width: 32px;
}

.zoom-btn:hover {
  background: #2563eb;
  transform: translateY(-1px);
}

.zoom-btn:active {
  transform: scale(0.95);
}

@media (max-width: 768px) {
  .zoom-info {
    bottom: 8px;
    right: 8px;
    padding: 6px 10px;
    font-size: 11px;
  }

  .zoom-btn {
    padding: 3px 8px;
    font-size: 12px;
    min-width: 28px;
  }
}
</style>
