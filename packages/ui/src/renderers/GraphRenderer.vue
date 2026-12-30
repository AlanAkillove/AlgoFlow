<script setup lang="ts">
import { computed } from 'vue'
import type { GraphViewState, SemanticTone } from '@algoflow/core'
import { computeGraphLayout } from '../layouts/graphLayout'
import { getToneStyle } from '../theme/tones'

const props = withDefaults(
  defineProps<{
    view: GraphViewState
    width?: number
    height?: number
  }>(),
  {
    width: 640,
    height: 248,
  }
)

const safePrefix = computed(() => props.view.id.replace(/[^a-zA-Z0-9_-]/g, '_'))
const layout = computed(() =>
  computeGraphLayout(props.view, { width: props.width, height: props.height })
)

function markerIdForTone(tone: SemanticTone): string {
  return `url(#${safePrefix.value}-arr-${tone})`
}

const ARROW_TONES: SemanticTone[] = ['default', 'active', 'compare', 'mutate', 'done', 'aux', 'muted']
</script>

<template>
  <svg
    :viewBox="`0 0 ${width} ${height}`"
    preserveAspectRatio="xMidYMid meet"
    class="af-svg-stage"
    role="img"
    aria-label="Graph visualization"
  >
    <defs>
      <!-- Diagonal Engraving Hatch for Settled Vertices -->
      <pattern
        :id="`${safePrefix}-settled-hatch`"
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <line x1="0" y1="0" x2="0" y2="6" stroke="var(--af-done)" stroke-width="1.5" stroke-opacity="0.4" />
      </pattern>

      <!-- Geometric Arrowhead Markers per Semantic Tone -->
      <marker
        v-for="t in ARROW_TONES"
        :id="`${safePrefix}-arr-${t}`"
        :key="t"
        viewBox="0 0 10 10"
        refX="8.5"
        refY="5"
        markerWidth="6.5"
        markerHeight="6.5"
        orient="auto-start-reverse"
      >
        <path
          d="M 1 1.8 L 9.2 5 L 1 8.2 L 3 5 Z"
          :fill="t === 'default' ? 'var(--af-border-strong)' : getToneStyle(t).stroke"
        />
      </marker>
    </defs>

    <!-- Monograph Corner Registration Crop Marks -->
    <g stroke="var(--af-border-strong)" stroke-width="1" opacity="0.48">
      <path d="M 4 14 L 4 4 L 14 4" fill="none" />
      <path :d="`M ${width - 14} 4 L ${width - 4} 4 L ${width - 4} 14`" fill="none" />
      <path :d="`M 4 ${height - 14} L 4 ${height - 4} L 14 ${height - 4}`" fill="none" />
      <path :d="`M ${width - 14} ${height - 4} L ${width - 4} ${height - 4} L ${width - 4} ${height - 14}`" fill="none" />
    </g>

    <!-- Edges -->
    <g v-for="edge in layout.edges" :key="edge.uid">
      <path
        :d="edge.path"
        fill="none"
        :stroke="edge.tone === 'default' ? 'var(--af-border-strong)' : getToneStyle(edge.tone).stroke"
        :stroke-width="edge.tone === 'mutate' ? 2.8 : edge.tone === 'done' || edge.tone === 'compare' ? 2.2 : 1.45"
        :stroke-opacity="edge.tone === 'default' ? 0.55 : 1"
        :marker-end="view.directed ? markerIdForTone(edge.tone) : undefined"
      />

      <!-- Machined Weight Pill Badge -->
      <g v-if="view.weighted && edge.weight !== undefined" :transform="`translate(${edge.labelX.toFixed(1)}, ${edge.labelY.toFixed(1)})`">
        <rect
          x="-13"
          y="-9.5"
          width="26"
          height="19"
          rx="2"
          :fill="edge.tone === 'mutate' ? getToneStyle('mutate').accent : 'var(--af-surface)'"
          :stroke="edge.tone === 'default' ? 'var(--af-border-subtle)' : getToneStyle(edge.tone).stroke"
          stroke-width="1.1"
        />
        <text
          y="3.8"
          text-anchor="middle"
          font-family="var(--af-font-mono)"
          font-size="10.5"
          font-weight="700"
          class="af-tabular"
          :fill="edge.tone === 'mutate' ? 'var(--af-on-accent)' : edge.tone === 'default' ? 'var(--af-muted)' : getToneStyle(edge.tone).text"
        >
          {{ edge.tone === 'mutate' ? `+${edge.weight}` : edge.weight }}
        </text>
      </g>
    </g>

    <!-- Double-Ring Compass Nodes -->
    <g
      v-for="node in layout.nodes"
      :key="node.uid"
      :transform="`translate(${node.x}, ${node.y})`"
    >
      <!-- Outer Status Aura / Engraving Ring -->
      <circle
        v-if="node.tone === 'done'"
        :r="layout.nodeRadius + 6"
        :fill="`url(#${safePrefix}-settled-hatch)`"
        stroke="var(--af-done)"
        stroke-width="1.4"
      />
      <circle
        v-else-if="node.tone === 'active'"
        :r="layout.nodeRadius + 7"
        fill="var(--af-active-soft)"
        stroke="var(--af-active)"
        stroke-width="1.4"
        stroke-dasharray="3.2 2.4"
      />
      <circle
        v-else-if="node.tone === 'mutate' || node.tone === 'compare'"
        :r="layout.nodeRadius + 6"
        :fill="getToneStyle(node.tone).soft"
        :stroke="getToneStyle(node.tone).stroke"
        stroke-width="1.6"
      />

      <!-- Opaque Inner Core (cleanly terminates incoming edges) -->
      <circle :r="layout.nodeRadius" fill="var(--af-surface)" />
      <circle
        :r="layout.nodeRadius"
        :fill="node.tone === 'active' ? getToneStyle('active').accent : node.tone === 'default' ? 'var(--af-surface-2)' : 'var(--af-surface)'"
        :stroke="node.tone === 'default' ? 'var(--af-border-strong)' : getToneStyle(node.tone).stroke"
        :stroke-width="node.tone === 'default' ? 1.5 : 2.1"
        :stroke-dasharray="node.tone === 'muted' ? '3 2' : undefined"
      />

      <!-- Node Label -->
      <text
        y="5"
        text-anchor="middle"
        font-family="var(--af-font-mono)"
        font-size="13.5"
        font-weight="700"
        :fill="node.tone === 'active' ? 'var(--af-on-accent)' : node.tone === 'default' ? 'var(--af-ink)' : getToneStyle(node.tone).text"
      >
        {{ node.label }}
      </text>

      <!-- Floating Distance / State Badge -->
      <g
        v-if="node.badge"
        :transform="`translate(0, ${node.badgeAbove ? -(layout.nodeRadius + 24) : layout.nodeRadius + 16})`"
      >
        <rect
          :x="-Math.max(24, node.badge.length * 3.8 + 8)"
          y="-9"
          :width="Math.max(48, node.badge.length * 7.6 + 16)"
          height="18"
          rx="2"
          :fill="node.tone === 'active' ? getToneStyle('active').accent : getToneStyle(node.tone).soft"
          :stroke="node.tone === 'default' ? 'var(--af-border-subtle)' : getToneStyle(node.tone).stroke"
          stroke-width="0.95"
        />
        <text
          y="3.5"
          text-anchor="middle"
          font-family="var(--af-font-mono)"
          font-size="9.8"
          font-weight="700"
          class="af-tabular"
          :fill="node.tone === 'active' ? 'var(--af-on-accent)' : node.tone === 'default' ? 'var(--af-muted)' : getToneStyle(node.tone).text"
        >
          {{ node.badge }}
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
