<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import type { MotionHint, TreeViewState } from '@algoflow/core'
import { computeTreeLayout, type TreeNodeGeometry, type TreeSceneLayout } from '../layouts/treeLayout'
import { lerp, TweenDriver } from '../motion/tween'
import { getToneStyle } from '../theme/tones'

const props = withDefaults(
  defineProps<{
    view: TreeViewState
    motion?: MotionHint
    instant?: boolean
    width?: number
    height?: number
  }>(),
  {
    instant: false,
    width: 640,
    height: 260,
  }
)

const driver = new TweenDriver()
const prevLayout = ref<TreeSceneLayout | null>(null)
const targetLayout = ref<TreeSceneLayout>(
  computeTreeLayout(props.view, { width: props.width, height: props.height })
)
const easedP = ref(1)

watch(
  () => [props.view, props.width, props.height] as const,
  ([nextView, w, h]) => {
    prevLayout.value = targetLayout.value
    targetLayout.value = computeTreeLayout(nextView, { width: w, height: h })
    const duration = props.instant || props.motion?.kind === 'instant'
      ? 0
      : (props.motion?.durationMs ?? 340)
    driver.animate(duration, (ep) => {
      easedP.value = ep
    })
  }
)

onUnmounted(() => driver.cancel())

const renderedNodes = computed<TreeNodeGeometry[]>(() => {
  const next = targetLayout.value
  const prevMap = new Map((prevLayout.value?.nodes ?? []).map((n) => [n.uid, n]))
  const ep = easedP.value

  return next.nodes.map((node) => {
    const old = prevMap.get(node.uid)
    if (!old || ep >= 1) return node
    return {
      ...node,
      x: lerp(old.x, node.x, ep),
      y: lerp(old.y, node.y, ep),
    }
  })
})
</script>

<template>
  <svg
    :viewBox="`0 0 ${width} ${height}`"
    preserveAspectRatio="xMidYMid meet"
    class="af-svg-stage"
    role="img"
    aria-label="Tree visualization"
  >
    <!-- Monograph Crop Marks -->
    <g stroke="var(--af-border-strong)" stroke-width="1" opacity="0.45">
      <path d="M 4 14 L 4 4 L 14 4" fill="none" />
      <path :d="`M ${width - 14} 4 L ${width - 4} 4 L ${width - 4} 14`" fill="none" />
      <path :d="`M 4 ${height - 14} L 4 ${height - 4} L 14 ${height - 4}`" fill="none" />
      <path :d="`M ${width - 14} ${height - 4} L ${width - 4} ${height - 4} L ${width - 4} ${height - 14}`" fill="none" />
    </g>

    <!-- BST Explicit Null-Slot Indicators (∅) -->
    <g v-for="slot in targetLayout.nullSlots" :key="slot.id">
      <line
        :x1="slot.x1"
        :y1="slot.y1"
        :x2="slot.x2"
        :y2="slot.y2"
        stroke="var(--af-border-subtle)"
        stroke-width="1.1"
        stroke-dasharray="2 3"
      />
      <circle
        :cx="slot.x2"
        :cy="slot.y2"
        r="11"
        fill="var(--af-surface)"
        stroke="var(--af-border-subtle)"
        stroke-width="1.1"
        stroke-dasharray="2 2"
      />
      <text
        :x="slot.x2"
        :y="slot.y2 + 3.5"
        text-anchor="middle"
        font-family="var(--af-font-mono)"
        font-size="9"
        fill="var(--af-muted)"
      >
        ∅
      </text>
    </g>

    <!-- Tree Edges -->
    <line
      v-for="edge in targetLayout.edges"
      :key="edge.id"
      :x1="edge.x1"
      :y1="edge.y1"
      :x2="edge.x2"
      :y2="edge.y2"
      :stroke="edge.highlighted ? getToneStyle(edge.tone).stroke : 'var(--af-border-strong)'"
      :stroke-width="edge.highlighted ? 2.4 : 1.5"
      :stroke-dasharray="edge.tone === 'mutate' ? '4 3' : undefined"
    />

    <!-- Nodes with Opaque Surface Backing -->
    <g
      v-for="node in renderedNodes"
      :key="node.uid"
      :transform="`translate(${node.x.toFixed(1)}, ${node.y.toFixed(1)})`"
    >
      <circle
        v-if="node.tone === 'mutate' || node.tone === 'active'"
        :r="targetLayout.nodeRadius + 5"
        fill="var(--af-surface)"
      />
      <circle
        v-if="node.tone === 'mutate' || node.tone === 'active'"
        :r="targetLayout.nodeRadius + 5"
        :fill="getToneStyle(node.tone).soft"
        :stroke="getToneStyle(node.tone).stroke"
        stroke-width="1.2"
        stroke-dasharray="3 2"
      />
      <circle :r="targetLayout.nodeRadius" fill="var(--af-surface)" />
      <circle
        :r="targetLayout.nodeRadius"
        :fill="node.tone === 'active' ? getToneStyle(node.tone).accent : getToneStyle(node.tone).soft"
        :stroke="getToneStyle(node.tone).stroke"
        :stroke-width="node.tone === 'default' ? 1.5 : 2"
      />
      <text
        y="4.5"
        text-anchor="middle"
        font-family="var(--af-font-mono)"
        font-size="12.5"
        font-weight="700"
        class="af-tabular"
        :fill="node.tone === 'active' ? 'var(--af-on-accent)' : node.tone === 'default' ? 'var(--af-ink)' : getToneStyle(node.tone).text"
      >
        {{ node.value }}
      </text>
      <text
        v-if="node.badge"
        :y="targetLayout.nodeRadius + 15"
        text-anchor="middle"
        font-family="var(--af-font-mono)"
        font-size="9.5"
        fill="var(--af-muted)"
      >
        {{ node.badge }}
      </text>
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
