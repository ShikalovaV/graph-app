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

// для хранения локальных изменений во время drag
const dragOffsetX = ref(0);
const dragOffsetY = ref(0);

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

// Флаг для сохранения изменений, при изменении размера окна
let hasUserInteracted = false;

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

    // Учитываем dragOffset для узлов, которые перетаскиваются
    let sourceX = source.x;
    let sourceY = source.y;
    let targetX = target.x;
    let targetY = target.y;

    if (dragging.value && dragTarget.value) {
      if (dragTarget.value.id === source.id) {
        sourceX += dragOffsetX.value;
        sourceY += dragOffsetY.value;
      }
      if (dragTarget.value.id === target.id) {
        targetX += dragOffsetX.value;
        targetY += dragOffsetY.value;
      }
    }

    const angle = Math.atan2(targetY - sourceY, targetX - sourceX);

    const startX = sourceX + NODE_RADIUS * Math.cos(angle);
    const startY = sourceY + NODE_RADIUS * Math.sin(angle);

    const endX = targetX - NODE_RADIUS * Math.cos(angle);
    const endY = targetY - NODE_RADIUS * Math.sin(angle);

    // Рисуем линию
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);

    // Определяем цвет ребра
    const edgeColor =
      step && edge.id === currentEdgeId
        ? "#f59e0b"
        : edge.directed
          ? "#22c55e"
          : "#3b82f6";

    ctx.strokeStyle = edgeColor;
    ctx.lineWidth = step && edge.id === currentEdgeId ? 4 : 2;
    ctx.stroke();

    // Рисуем стрелку
    if (edge.directed) {
      drawArrow(ctx, endX, endY, angle, edgeColor);
    }

    const midX = (sourceX + targetX) / 2;
    const midY = (sourceY + targetY) / 2;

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
    let drawX = node.x;
    let drawY = node.y;

    // Если этот узел сейчас тащим, рисуем его с учётом оффсета
    if (dragging.value && dragTarget.value && dragTarget.value.id === node.id) {
      drawX += dragOffsetX.value;
      drawY += dragOffsetY.value;
    }

    ctx.beginPath();
    ctx.arc(drawX, drawY, NODE_RADIUS, 0, 2 * Math.PI);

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
    ctx.fillText(node.name, drawX, drawY);
  });

  ctx.restore();
}

function drawGrid(ctx: CanvasRenderingContext2D) {
  const gridSize = 50;

  ctx.save();
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 0.5;

  // рисуесм сетку на весь canvas
  const startX = 0;
  const startY = 0;
  const endX = width.value;
  const endY = height.value;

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
  color: string,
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
  ctx.fillStyle = color;
  ctx.fill();
}

function handleWheel(e: WheelEvent) {
  hasUserInteracted = true;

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
  hasUserInteracted = true;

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
    dragging.value = true;
    dragTarget.value = clickedNode;
    dragStartX.value = mouseX - clickedNode.x;
    dragStartY.value = mouseY - clickedNode.y;
    dragOffsetX.value = 0;
    dragOffsetY.value = 0;
    canvas.style.cursor = "grabbing";
  } else {
    // проверяем клик по ребру, находим ближайшее
    let clickedEdgeId: string | undefined;
    let minDistance = 10; // допускаемое в пикселях

    graphStore.edges.forEach((edge) => {
      const source = graphStore.nodes.find((n) => n.id === edge.sourceId);
      const target = graphStore.nodes.find((n) => n.id === edge.targetId);
      if (!source || !target) return;

      const dist = pointToLineDistance(
        mouseX,
        mouseY,
        source.x,
        source.y,
        target.x,
        target.y,
      );
      if (dist < minDistance) {
        minDistance = dist;
        clickedEdgeId = edge.id;
      }
    });

    if (clickedEdgeId) {
      graphStore.selectedEdgeId =
        graphStore.selectedEdgeId === clickedEdgeId ? undefined : clickedEdgeId;
      graphStore.selectedNodeId = undefined;
    } else if (e.button === 0) {
      // Панорамирование
      isPanning.value = true;
      panStartX.value = e.clientX;
      panStartY.value = e.clientY;
      panStartOffsetX.value = offsetX.value;
      panStartOffsetY.value = offsetY.value;
      canvas.style.cursor = "grabbing";
    }
  }
}

function pointToLineDistance(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
) {
  const A = px - x1;
  const B = py - y1;
  const C = x2 - x1;
  const D = y2 - y1;

  const dot = A * C + B * D;
  const lenSq = C * C + D * D;
  let param = -1;

  if (lenSq !== 0) param = dot / lenSq;

  let xx, yy;

  if (param < 0) {
    xx = x1;
    yy = y1;
  } else if (param > 1) {
    xx = x2;
    yy = y2;
  } else {
    xx = x1 + param * C;
    yy = y1 + param * D;
  }

  const dx = px - xx;
  const dy = py - yy;
  return Math.sqrt(dx * dx + dy * dy);
}

function handleMouseMove(e: MouseEvent) {
  const canvas = canvasRef.value;
  if (!canvas) return;

  if (dragging.value && dragTarget.value) {
    // Перетаскивание узла
    const rect = canvas.getBoundingClientRect();
    const { x: mouseX, y: mouseY } = screenToCanvas(e.clientX, e.clientY, rect);

    // считаем смещение локально (без обновления стора)
    dragOffsetX.value = mouseX - dragStartX.value - dragTarget.value.x;
    dragOffsetY.value = mouseY - dragStartY.value - dragTarget.value.y;

    // перерисовываем canvas
    draw();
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
      // клик по узлу без перетаскивания
      graphStore.selectedNodeId =
        graphStore.selectedNodeId === dragTarget.value.id
          ? undefined
          : dragTarget.value.id;
      graphStore.selectedEdgeId = undefined;
    } else if (!moved && !dragTarget.value && e.button === 0) {
      // клик по пустому месту — снимаем выделение.
      graphStore.selectedNodeId = undefined;
      graphStore.selectedEdgeId = undefined;
    }
  }

  // если узел перетащили, накопленное изменение применяется ОДИН раз
  if (dragging.value && dragTarget.value) {
    graphStore.updateNodePosition(
      dragTarget.value.id,
      dragTarget.value.x + dragOffsetX.value,
      dragTarget.value.y + dragOffsetY.value,
    );

    // перетащенный узел становится выбранным
    graphStore.selectedNodeId = dragTarget.value.id;
    graphStore.selectedEdgeId = undefined;
  }

  // Сброс состояний
  dragging.value = false;
  dragTarget.value = null;
  dragOffsetX.value = 0;
  dragOffsetY.value = 0;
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

    //requestAnimationFrame, чтобы дождаться обновления canvas
    requestAnimationFrame(() => {
      draw();
      
      // Центрируем только если пользователь не взаимодействовал
      if (!hasUserInteracted && graphStore.nodes.length > 0) {
        centerGraph();
      }
    });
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
  () => [
    graphStore.nodes,
    graphStore.edges,
    props.currentStep,
    graphStore.selectedNodeId,
    graphStore.selectedEdgeId,
  ],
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

// Следим за изменением размеров canvas и перерисовываем
watch([width, height], () => {
  requestAnimationFrame(() => {
    draw();
  });
});

// Экспортируем функции для использования извне
defineExpose({
  resetView,
  zoomIn,
  zoomOut,
  centerGraph,
});
</script>

<template>
  <div ref="containerRef" class="graph-canvas">
    <canvas
      ref="canvasRef"
      :width="width"
      :height="height"
      style="cursor: grab"
      @mousedown="handleMouseDown"
      @mousemove="handleMouseMove"
      @mouseup="handleMouseUp"
      @mouseleave="handleMouseUp"
      @wheel.prevent="handleWheel"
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
