<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import type { ArrayViewState, MotionHint } from '@algoflow/core'
import {
  computeArrayLayout,
  type ArrayItemGeometry,
  type ArrayPointerGeometry,
  type ArraySceneLayout,
} from '../layouts/arrayLayout'
import { lerp, swapArcOffset, TweenDriver } from '../motion/tween'
import { getToneStyle } from '../theme/tones'

const props = withDefaults(
  defineProps<{
    view: ArrayViewState
    motion?: MotionHint
    instant?: boolean
    width?: number
    height?: number
  }>(),
  {
    instant: false,
    width: 640,
    height: 240,
  }
)

const patternId = computed(() => `af-hatch-${props.view.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`)
const driver = new TweenDriver()

const prevLayout = ref<ArraySceneLayout | null>(null)
const targetLayout = ref<ArraySceneLayout>(
  computeArrayLayout(props.view, { width: props.width, height: props.height })
)
const easedP = ref(1)
const rawP = ref(1)

watch(
  () => [props.view, props.width, props.height] as const,
  ([nextView, w, h]) => {
    const nextScene = computeArrayLayout(nextView, { width: w, height: h })
    prevLayout.value = targetLayout.value
    targetLayout.value = nextScene

    const isSwap = props.motion?.kind === 'swap-arc'
    const duration = props.instant || props.motion?.kind === 'instant'
      ? 0
      : (props.motion?.durationMs ?? (isSwap ? 460 : 320))

    driver.animate(duration, (ep, rp) => {
      easedP.value = ep
      rawP.value = rp
    })
  },
  { deep: false }
)

onUnmounted(() => driver.cancel())

interface RenderItem extends ArrayItemGeometry {
  movedHorizontally: boolean
}

const renderedItems = computed<RenderItem[]>(() => {
  const next = targetLayout.value
  const prev = prevLayout.value
  const ep = easedP.value
  const rp = rawP.value
  const useArc = props.motion?.kind === 'swap-arc'

  const prevMap = new Map<string, ArrayItemGeometry>(
    (prev?.items ?? []).map((it) => [it.uid, it])
  )

  return next.items.map((item) => {
    const old = prevMap.get(item.uid)
    if (!old || ep >= 1) {
      return { ...item, movedHorizontally: false }
    }
    const dx = item.x - old.x
    const movedHorizontally = Math.abs(dx) > 1
    const arcY = useArc && movedHorizontally
      ? swapArcOffset(rp, dx > 0 ? -1 : 1, props.view.mode === 'bars' ? 24 : 18)
      : 0

    const x = lerp(old.x, item.x, ep)
    const y = lerp(old.y, item.y, ep) + arcY
    const width = lerp(old.width, item.width, ep)
    const height = lerp(old.height, item.height, ep)

    return {
      ...item,
      x,
      y,
      width,
      height,
      cx: x + width / 2,
      movedHorizontally,
    }
  })
})

const renderedPointers = computed<ArrayPointerGeometry[]>(() => {
  const next = targetLayout.value
  const prev = prevLayout.value
  const ep = easedP.value
  const prevMap = new Map<string, ArrayPointerGeometry>(
    (prev?.pointers ?? []).map((p) => [p.id, p])
  )

  return next.pointers.map((ptr) => {
    const old = prevMap.get(ptr.id)
    if (!old || ep >= 1) return ptr
    return {
      ...ptr,
      x: lerp(old.x, ptr.x, ep),
      y: lerp(old.y, ptr.y, ep),
    }
  })
})

const swapArcTrail = computed(() => {
  if (props.motion?.kind !== 'swap-arc' || rawP.value >= 0.99 || !prevLayout.value) return null
  const prevMap = new Map(prevLayout.value.items.map((it) => [it.uid, it]))
  const moved = targetLayout.value.items.filter((it) => {
    const old = prevMap.get(it.uid)
    return old && Math.abs(it.x - old.x) > 1
  })
  if (moved.length !== 2) return null
  const [a, b] = moved
  const midX = (a.cx + b.cx) / 2
  const peakY = Math.min(a.y, b.y) - 34
  return `M ${a.cx.toFixed(1)} ${(a.y - 6).toFixed(1)} Q ${midX.toFixed(1)} ${peakY.toFixed(1)} ${b.cx.toFixed(1)} ${(b.y - 6).toFixed(1)}`
})
</script>

<template>
  <svg
    :viewBox="`0 0 ${width} ${height}`"
    preserveAspectRatio="xMidYMid meet"
    class="af-svg-stage"
    role="img"
    aria-label="Array visualization"
  >
    <defs>
      <pattern
        :id="patternId"
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <line x1="0" y1="0" x2="0" y2="6" stroke="var(--af-done)" stroke-width="1.5" stroke-opacity="0.42" />
      </pattern>
    </defs>

    <!-- Monograph Corner Registration Crop Marks -->
    <g stroke="var(--af-border-strong)" stroke-width="1" opacity="0.45">
      <path d="M 4 14 L 4 4 L 14 4" fill="none" />
      <path :d="`M ${width - 14} 4 L ${width - 4} 4 L ${width - 4} 14`" fill="none" />
      <path :d="`M 4 ${height - 14} L 4 ${height - 4} L 14 ${height - 4}`" fill="none" />
      <path :d="`M ${width - 14} ${height - 4} L ${width - 4} ${height - 4} L ${width - 4} ${height - 14}`" fill="none" />
    </g>

    <!-- Partition / Subarray Range Brackets -->
    <g v-for="rng in targetLayout.ranges" :key="rng.id">
      <path
        :d="`M ${rng.x1} ${rng.y - 6} L ${rng.x1} ${rng.y} L ${rng.x2} ${rng.y} L ${rng.x2} ${rng.y - 6}`"
        fill="none"
        :stroke="getToneStyle(rng.tone).stroke"
        stroke-width="1.3"
      />
      <text
        v-if="rng.label"
        :x="(rng.x1 + rng.x2) / 2"
        :y="rng.y + 13"
        text-anchor="middle"
        font-family="var(--af-font-mono)"
        font-size="10"
        font-weight="600"
        :fill="getToneStyle(rng.tone).text"
      >
        {{ rng.label }}
      </text>
    </g>

    <!-- Parabolic Swap Arc Ghost Trail -->
    <path
      v-if="swapArcTrail"
      :d="swapArcTrail"
      fill="none"
      stroke="var(--af-mutate)"
      stroke-width="1.8"
      stroke-dasharray="4 3"
      opacity="0.85"
    />

    <!-- Baseline Ruler (Bar Mode) -->
    <line
      v-if="view.mode === 'bars'"
      x1="20"
      :y1="targetLayout.baselineY"
      :x2="width - 20"
      :y2="targetLayout.baselineY"
      stroke="var(--af-border-strong)"
      stroke-width="1.2"
    />

    <!-- Array Items (Keyed by stable uid for Object Constancy!) -->
    <g v-for="item in renderedItems" :key="item.uid">
      <template v-if="view.mode === 'bars'">
        <!-- Machined Bar Body -->
        <rect
          :x="item.x"
          :y="item.y"
          :width="item.width"
          :height="item.height"
          rx="2"
          :fill="item.tone === 'done' ? `url(#${patternId})` : getToneStyle(item.tone).soft"
          :stroke="getToneStyle(item.tone).stroke"
          :stroke-width="item.tone === 'default' ? 1.2 : 1.7"
        />
        <!-- Precision Top Cap for Active / Compare / Mutate / Aux -->
        <rect
          v-if="item.tone !== 'default' && item.tone !== 'done' && item.tone !== 'muted'"
          :x="item.x"
          :y="item.y"
          :width="item.width"
          height="4.5"
          rx="1"
          :fill="getToneStyle(item.tone).accent"
        />
        <!-- Value Label -->
        <text
          :x="item.cx"
          :y="item.height > 30 ? item.y + 20 : item.y - 6"
          text-anchor="middle"
          font-family="var(--af-font-mono)"
          font-size="11.5"
          font-weight="700"
          class="af-tabular"
          :fill="item.tone === 'default' ? 'var(--af-ink)' : getToneStyle(item.tone).text"
        >
          {{ item.value }}
        </text>
        <!-- Index Tick -->
        <text
          :x="item.cx"
          :y="targetLayout.baselineY + 14"
          text-anchor="middle"
          font-family="var(--af-font-mono)"
          font-size="10"
          class="af-tabular"
          :fill="item.tone === 'default' ? 'var(--af-muted)' : getToneStyle(item.tone).text"
        >
          {{ item.subLabel ?? item.index }}
        </text>
      </template>

      <template v-else>
        <!-- Tape Cell -->
        <rect
          :x="item.x"
          :y="item.y"
          :width="item.width"
          :height="item.height"
          rx="2"
          :fill="item.tone === 'done' ? `url(#${patternId})` : getToneStyle(item.tone).soft"
          :stroke="getToneStyle(item.tone).stroke"
          :stroke-width="item.tone === 'default' ? 1.2 : 1.8"
          :stroke-dasharray="item.tone === 'muted' ? '3 2' : undefined"
        />
        <text
          :x="item.cx"
          :y="item.y + item.height / 2 + 4.5"
          text-anchor="middle"
          font-family="var(--af-font-mono)"
          font-size="13"
          font-weight="700"
          class="af-tabular"
          :fill="item.tone === 'default' ? 'var(--af-ink)' : getToneStyle(item.tone).text"
        >
          {{ item.value }}
        </text>
        <text
          :x="item.cx"
          :y="item.y + item.height + 15"
          text-anchor="middle"
          font-family="var(--af-font-mono)"
          font-size="10"
          font-weight="600"
          class="af-tabular"
          :fill="item.tone === 'default' ? 'var(--af-muted)' : getToneStyle(item.tone).text"
        >
          {{ item.subLabel ?? item.index }}
        </text>
      </template>
    </g>

    <!-- Gliding Caliper Pointer Pins -->
    <g
      v-for="ptr in renderedPointers"
      :key="ptr.id"
      :transform="`translate(${ptr.x.toFixed(1)}, ${ptr.y.toFixed(1)})`"
    >
      <template v-if="ptr.position === 'top'">
        <rect
          :x="-Math.max(13, ptr.label.length * 4.4 + 6)"
          y="-2"
          :width="Math.max(26, ptr.label.length * 8.8 + 12)"
          height="16"
          rx="2"
          :fill="getToneStyle(ptr.tone).accent"
        />
        <text
          x="0"
          y="9.5"
          text-anchor="middle"
          font-family="var(--af-font-mono)"
          font-size="9.5"
          font-weight="700"
          fill="var(--af-on-accent)"
        >
          {{ ptr.label }}
        </text>
        <path d="M -4 14 L 4 14 L 0 20 Z" :fill="getToneStyle(ptr.tone).accent" />
      </template>
      <template v-else>
        <path d="M -4 6 L 4 6 L 0 0 Z" :fill="getToneStyle(ptr.tone).accent" />
        <rect
          :x="-Math.max(13, ptr.label.length * 4.4 + 6)"
          y="6"
          :width="Math.max(26, ptr.label.length * 8.8 + 12)"
          height="16"
          rx="2"
          :fill="getToneStyle(ptr.tone).accent"
        />
        <text
          x="0"
          y="17.5"
          text-anchor="middle"
          font-family="var(--af-font-mono)"
          font-size="9.5"
          font-weight="700"
          fill="var(--af-on-accent)"
        >
          {{ ptr.label }}
        </text>
      </template>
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
