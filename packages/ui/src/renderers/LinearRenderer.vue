<script setup lang="ts">
import { computed } from 'vue'
import type { LinearViewState } from '@algoflow/core'
import { getToneStyle } from '../theme/tones'

const props = withDefaults(
  defineProps<{
    view: LinearViewState
    width?: number
    height?: number
  }>(),
  {
    width: 340,
    height: 112,
  }
)

const displayItems = computed(() => {
  // Show top-first for stack and priority-queue, front-first for queue
  const list = props.view.kind === 'stack' ? [...props.view.items].reverse() : props.view.items
  return list.slice(0, 6)
})

const headMarker = computed(() => {
  if (props.view.kind === 'stack') return 'TOP →'
  if (props.view.kind === 'priority-queue') return 'MIN →'
  return 'FRONT →'
})

const cardLayout = computed(() => {
  const n = Math.max(1, displayItems.value.length)
  const padX = 14
  const gap = 8
  const availW = props.width - padX * 2
  const cardW = Math.min(92, Math.max(58, (availW - gap * (n - 1)) / n))
  const cardH = 48
  const y = 34
  return { padX, gap, cardW, cardH, y }
})
</script>

<template>
  <svg
    :viewBox="`0 0 ${width} ${height}`"
    preserveAspectRatio="xMidYMid meet"
    class="af-svg-stage"
    role="img"
    :aria-label="`${view.kind} visualization`"
  >
    <!-- Head / Top Pointer Label -->
    <text
      x="14"
      y="20"
      font-family="var(--af-font-mono)"
      font-size="10"
      font-weight="600"
      fill="var(--af-muted)"
    >
      {{ headMarker }}
    </text>
    <text
      :x="width - 14"
      y="20"
      text-anchor="end"
      font-family="var(--af-font-mono)"
      font-size="10"
      class="af-tabular"
      fill="var(--af-muted)"
    >
      SIZE {{ view.items.length }}
    </text>

    <!-- Empty State -->
    <g v-if="displayItems.length === 0">
      <rect
        x="14"
        y="34"
        :width="width - 28"
        height="48"
        rx="2"
        fill="var(--af-surface-2)"
        stroke="var(--af-border-subtle)"
        stroke-width="1.2"
        stroke-dasharray="4 3"
      />
      <text
        :x="width / 2"
        y="62"
        text-anchor="middle"
        font-family="var(--af-font-mono)"
        font-size="11.5"
        fill="var(--af-muted)"
      >
        ∅ empty
      </text>
    </g>

    <!-- Machined Linear Items -->
    <g
      v-for="(item, idx) in displayItems"
      :key="item.uid"
      :transform="`translate(${cardLayout.padX + idx * (cardLayout.cardW + cardLayout.gap)}, ${cardLayout.y})`"
    >
      <rect
        x="0"
        y="0"
        :width="cardLayout.cardW"
        :height="cardLayout.cardH"
        rx="2"
        :fill="getToneStyle(item.tone).soft"
        :stroke="getToneStyle(item.tone).stroke"
        :stroke-width="item.tone && item.tone !== 'default' ? 1.7 : 1.2"
        :stroke-dasharray="item.tone === 'muted' ? '3 2' : undefined"
      />
      <text
        :x="cardLayout.cardW / 2"
        :y="item.subtitle ? 21 : 29"
        text-anchor="middle"
        font-family="var(--af-font-mono)"
        font-size="12.5"
        font-weight="700"
        class="af-tabular"
        :fill="item.tone && item.tone !== 'default' ? getToneStyle(item.tone).text : 'var(--af-ink)'"
      >
        {{ item.value }}
      </text>
      <text
        v-if="item.subtitle"
        :x="cardLayout.cardW / 2"
        y="38"
        text-anchor="middle"
        font-family="var(--af-font-mono)"
        font-size="9.2"
        font-weight="600"
        fill="var(--af-muted)"
      >
        {{ item.subtitle }}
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
