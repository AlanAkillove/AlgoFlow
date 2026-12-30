<script setup lang="ts">
import { computed } from 'vue'
import type { MatrixViewState, SemanticTone } from '@algoflow/core'
import { computeMatrixLayout } from '../layouts/matrixLayout'
import { getToneStyle } from '../theme/tones'

const props = withDefaults(
  defineProps<{
    view: MatrixViewState
    width?: number
    height?: number
  }>(),
  {
    width: 640,
    height: 310,
  }
)

const safePrefix = computed(() => props.view.id.replace(/[^a-zA-Z0-9_-]/g, '_'))
const layout = computed(() =>
  computeMatrixLayout(props.view, { width: props.width, height: props.height })
)

const ARROW_TONES: SemanticTone[] = ['active', 'compare', 'mutate', 'done', 'aux']
</script>

<template>
  <svg
    :viewBox="`0 0 ${width} ${height}`"
    preserveAspectRatio="xMidYMid meet"
    class="af-svg-stage"
    role="img"
    aria-label="2D DP Matrix visualization"
  >
    <defs>
      <pattern
        :id="`${safePrefix}-dp-hatch`"
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <line x1="0" y1="0" x2="0" y2="6" stroke="var(--af-done)" stroke-width="1.4" stroke-opacity="0.35" />
      </pattern>

      <marker
        v-for="t in ARROW_TONES"
        :id="`${safePrefix}-dp-arr-${t}`"
        :key="t"
        viewBox="0 0 10 10"
        refX="8"
        refY="5"
        markerWidth="6"
        markerHeight="6"
        orient="auto"
      >
        <path d="M 1 2 L 9 5 L 1 8 Z" :fill="getToneStyle(t).stroke" />
      </marker>
    </defs>

    <!-- Monograph Crop Marks -->
    <g stroke="var(--af-border-strong)" stroke-width="1" opacity="0.45">
      <path d="M 4 14 L 4 4 L 14 4" fill="none" />
      <path :d="`M ${width - 14} 4 L ${width - 4} 4 L ${width - 4} 14`" fill="none" />
      <path :d="`M 4 ${height - 14} L 4 ${height - 4} L 14 ${height - 4}`" fill="none" />
      <path :d="`M ${width - 14} ${height - 4} L ${width - 4} ${height - 4} L ${width - 4} ${height - 14}`" fill="none" />
    </g>

    <!-- Column Headers -->
    <text
      v-for="(hdr, idx) in layout.colHeaders"
      :key="`col-${idx}`"
      :x="hdr.x"
      :y="layout.headerColY"
      text-anchor="middle"
      font-family="var(--af-font-mono)"
      font-size="10.5"
      font-weight="600"
      class="af-tabular"
      fill="var(--af-muted)"
    >
      {{ hdr.label }}
    </text>

    <!-- Row Headers -->
    <text
      v-for="(hdr, idx) in layout.rowHeaders"
      :key="`row-${idx}`"
      :x="layout.headerRowX"
      :y="hdr.y"
      text-anchor="end"
      font-family="var(--af-font-mono)"
      font-size="10.5"
      font-weight="600"
      class="af-tabular"
      fill="var(--af-muted)"
    >
      {{ hdr.label }}
    </text>

    <!-- Matrix Cells -->
    <g v-for="cell in layout.cells" :key="cell.uid">
      <rect
        :x="cell.x"
        :y="cell.y"
        :width="cell.width"
        :height="cell.height"
        rx="2"
        :fill="cell.tone === 'done' ? `url(#${safePrefix}-dp-hatch)` : getToneStyle(cell.tone).soft"
        :stroke="cell.tone === 'default' ? 'var(--af-border-subtle)' : getToneStyle(cell.tone).stroke"
        :stroke-width="cell.tone === 'mutate' ? 2 : cell.tone === 'default' ? 1.1 : 1.6"
      />
      <text
        :x="cell.cx"
        :y="cell.cy + 4.5"
        text-anchor="middle"
        font-family="var(--af-font-mono)"
        font-size="12.5"
        :font-weight="cell.tone === 'default' || cell.tone === 'muted' ? 500 : 700"
        class="af-tabular"
        :fill="cell.tone === 'default' ? 'var(--af-ink)' : getToneStyle(cell.tone).text"
      >
        {{ cell.value }}
      </text>
    </g>

    <!-- Clean-Gutter Bellman State-Transition Arrows -->
    <g v-for="arr in layout.arrows" :key="arr.id">
      <path
        :d="arr.path"
        fill="none"
        :stroke="getToneStyle(arr.tone).stroke"
        :stroke-width="arr.tone === 'mutate' || arr.tone === 'done' ? 2 : 1.6"
        :stroke-dasharray="arr.tone === 'active' ? '3 2' : undefined"
        :marker-end="`url(#${safePrefix}-dp-arr-${arr.tone === 'default' || arr.tone === 'muted' ? 'active' : arr.tone})`"
      />
      <g v-if="arr.label" :transform="`translate(${arr.labelX.toFixed(1)}, ${arr.labelY.toFixed(1)})`">
        <rect
          :x="-Math.max(18, arr.label.length * 3.5 + 6)"
          y="-8.5"
          :width="Math.max(36, arr.label.length * 7 + 12)"
          height="16"
          rx="2"
          :fill="getToneStyle(arr.tone).accent"
        />
        <text
          y="2.8"
          text-anchor="middle"
          font-family="var(--af-font-mono)"
          font-size="9"
          font-weight="700"
          class="af-tabular"
          fill="var(--af-on-accent)"
        >
          {{ arr.label }}
        </text>
      </g>
    </g>
  </svg>
</template>

<style scoped>
.af-svg-stage {
  display: block;
  width: 100%;
  height: 100%;
  max-height: 100%;
  user-select: none;
}
</style>
