<template>
  <div ref="containerRef" class="array-viz">
    <!-- Step description display -->
    <Transition name="fade">
      <div v-if="currentDescription" class="step-description">
        {{ currentDescription }}
      </div>
    </Transition>
    
    <div ref="canvasContainerRef" class="canvas-container">
      <canvas ref="canvasRef" class="array-canvas" />
    </div>
    
    <PlayerControls
      v-if="steps.length > 0"
      class="controls"
      :is-playing="playerState.isPlaying"
      :current-index="playerState.currentIndex"
      :total-steps="playerState.totalSteps"
      :speed="playerState.speed"
      :can-prev="playerState.currentIndex > 0"
      :can-next="playerState.currentIndex < playerState.totalSteps - 1"
      @play="handlePlay"
      @pause="handlePause"
      @prev="handlePrev"
      @next="handleNext"
      @reset="handleReset"
      @speed-change="handleSpeedChange"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted, watch, computed } from 'vue'
import { AnimationPlayer, CanvasRenderer } from '@algoflow/animation'
import type { AnimationStep } from '@algoflow/animation'
import { calculateArrayLayout } from '../layouts/array'
import { 
  type VisualizationConfig, 
  type VisualizationColors,
  COLOR_THEMES 
} from '../types'
import PlayerControls from './PlayerControls.vue'

// Props with full type support
const props = withDefaults(defineProps<{
  data: number[]
  steps?: AnimationStep[]
  stepIndex?: number
  config?: VisualizationConfig
  barWidth?: number
  gap?: number
  showValues?: boolean
  showIndices?: boolean
  orientation?: 'horizontal' | 'vertical'
  minHeightRatio?: number
}>(), {
  steps: () => [],
  stepIndex: 0,
  barWidth: undefined,
  gap: 2,
  showValues: true,
  showIndices: false,
  orientation: 'vertical',
  minHeightRatio: 0.05,
})

// Events
const emit = defineEmits<{
  step: [index: number, step: AnimationStep]
  complete: []
  reset: []
  error: [error: Error]
}>()

// Refs
const containerRef = ref<HTMLDivElement>()
const canvasContainerRef = ref<HTMLDivElement>()
const canvasRef = ref<HTMLCanvasElement>()

// Renderer and player
let renderer: CanvasRenderer | null = null
let resizeObserver: ResizeObserver | null = null
const player = ref<AnimationPlayer | null>(null)

// Player state
const playerState = reactive({
  isPlaying: false,
  currentIndex: 0,
  totalSteps: 0,
  speed: 1,
})

// Data state
const currentData = ref<number[]>([...props.data])

// Element states
type ElementState = 'default' | 'highlighted' | 'comparing' | 'completed' | 'active'
const elementStates = ref<Map<number, ElementState>>(new Map())

// Current step description
const currentDescription = ref<string>('')

// Computed colors from config
const colors = computed<Required<VisualizationColors>>(() => ({
  primary: props.config?.colors?.primary ?? COLOR_THEMES.default.primary!,
  highlight: props.config?.colors?.highlight ?? COLOR_THEMES.default.highlight!,
  comparing: props.config?.colors?.comparing ?? COLOR_THEMES.default.comparing!,
  complete: props.config?.colors?.complete ?? COLOR_THEMES.default.complete!,
  active: props.config?.colors?.active ?? COLOR_THEMES.default.active!,
  error: props.config?.colors?.error ?? COLOR_THEMES.default.error!,
  background: props.config?.colors?.background ?? 'transparent',
  text: props.config?.colors?.text ?? '#ffffff',
  border: props.config?.colors?.border ?? 'transparent',
}))

// Get color for element based on state
function getElementColor(index: number): string {
  const state = elementStates.value.get(index)
  switch (state) {
    case 'highlighted':
      return colors.value.highlight
    case 'comparing':
      return colors.value.comparing
    case 'completed':
      return colors.value.complete
    case 'active':
      return colors.value.active
    default:
      return colors.value.primary
  }
}

// Initialize player
function initPlayer(): void {
  if (props.steps.length === 0) return

  player.value = new AnimationPlayer({
    steps: props.steps,
    speed: props.config?.speed ?? 1,
  })

  playerState.speed = props.config?.speed ?? 1
  playerState.totalSteps = props.steps.length
  playerState.currentIndex = 0
  playerState.isPlaying = false

  player.value.on('step', ({ index, step }: { index: number; step: AnimationStep }) => {
    playerState.currentIndex = index
    applyStep(step)
    emit('step', index, step)
    render()
  })

  player.value.on('play', () => {
    playerState.isPlaying = true
  })

  player.value.on('pause', () => {
    playerState.isPlaying = false
  })

  player.value.on('complete', () => {
    playerState.isPlaying = false
    currentDescription.value = ''
    emit('complete')
  })

  player.value.on('reset', () => {
    playerState.currentIndex = 0
    playerState.isPlaying = false
    currentDescription.value = ''
    emit('reset')
  })
}

// Control handlers
function handlePlay(): void {
  player.value?.play()
  playerState.isPlaying = true
}

function handlePause(): void {
  player.value?.pause()
  playerState.isPlaying = false
}

async function handlePrev(): Promise<void> {
  if (playerState.currentIndex > 0) {
    resetState()
    
    const targetIndex = playerState.currentIndex - 1
    for (let i = 0; i <= targetIndex; i++) {
      applyStep(props.steps[i])
    }
    
    playerState.currentIndex = targetIndex
    player.value?.seek(targetIndex)
    render()
  }
}

async function handleNext(): Promise<void> {
  if (playerState.currentIndex < props.steps.length - 1) {
    const step = props.steps[playerState.currentIndex]
    applyStep(step)
    playerState.currentIndex++
    player.value?.seek(playerState.currentIndex)
    render()
  }
}

function handleReset(): void {
  resetState()
  playerState.currentIndex = 0
  playerState.isPlaying = false
  player.value?.reset()
  render()
}

function handleSpeedChange(speed: number): void {
  playerState.speed = speed
  player.value?.setSpeed(speed)
}

// Reset state to initial
function resetState(): void {
  currentData.value = [...props.data]
  elementStates.value.clear()
  currentDescription.value = ''
}

// Apply a single step to current data
function applyStep(step: AnimationStep): void {
  const targets = Array.isArray(step.target) ? step.target : [step.target]

  // Update description
  if (step.description) {
    currentDescription.value = step.description
  }

  switch (step.action) {
    case 'highlight':
      targets.forEach((i) => elementStates.value.set(i as number, 'highlighted'))
      break
    
    case 'unhighlight':
      targets.forEach((i) => elementStates.value.delete(i as number))
      break
    
    case 'compare':
      targets.forEach((i) => elementStates.value.set(i as number, 'comparing'))
      break
    
    case 'swap':
      if (targets.length === 2) {
        const [i, j] = targets as [number, number]
        const temp = currentData.value[i]
        currentData.value[i] = currentData.value[j]
        currentData.value[j] = temp
        // Swap states too
        const stateI = elementStates.value.get(i)
        const stateJ = elementStates.value.get(j)
        if (stateI) elementStates.value.set(j, stateI)
        if (stateJ) elementStates.value.set(i, stateJ)
      }
      break
    
    case 'move':
      if (targets.length === 2 && step.value !== undefined) {
        const [, to] = targets as [number, number]
        currentData.value[to] = step.value as number
      }
      break
    
    case 'setValue':
      if (targets.length === 1 && step.value !== undefined) {
        currentData.value[targets[0] as number] = step.value as number
      }
      break
    
    case 'complete':
      targets.forEach((i) => elementStates.value.set(i as number, 'completed'))
      break
    
    case 'activate':
      targets.forEach((i) => elementStates.value.set(i as number, 'active'))
      break
    
    case 'deactivate':
      targets.forEach((i) => elementStates.value.delete(i as number))
      break
  }
}

// Render the visualization
function render(): void {
  if (!renderer || !canvasContainerRef.value) return

  const { width, height } = canvasContainerRef.value.getBoundingClientRect()

  const bars = calculateArrayLayout(currentData.value, {
    width,
    height,
    barWidth: props.barWidth,
    gap: props.gap,
    padding: props.config?.padding ?? 20,
    orientation: props.orientation,
    minHeightRatio: props.minHeightRatio,
  })

  renderer.clearShapes()

  bars.forEach((bar) => {
    const color = getElementColor(bar.index)

    // Draw bar
    renderer!.setShape({
      id: `bar-${bar.index}`,
      type: 'rect',
      x: bar.x,
      y: bar.y,
      width: bar.width,
      height: bar.height,
      style: {
        fill: color,
        borderRadius: 4,
        shadow: elementStates.value.has(bar.index) 
          ? { color: color, blur: 8, offsetX: 0, offsetY: 0 }
          : undefined,
      },
    })

    // Draw value text
    if (props.showValues && bar.height > 20) {
      renderer!.setShape({
        id: `value-${bar.index}`,
        type: 'text',
        x: bar.x + bar.width / 2,
        y: bar.y + 16,
        text: String(bar.value),
        style: {
          fill: colors.value.text,
          fontSize: 12,
          fontFamily: 'system-ui, sans-serif',
          fontWeight: '500',
          textAlign: 'center',
        },
      })
    }

    // Draw index
    if (props.showIndices) {
      const indexY = props.orientation === 'vertical' 
        ? bar.y + bar.height + 16 
        : bar.y + bar.height / 2
      
      renderer!.setShape({
        id: `index-${bar.index}`,
        type: 'text',
        x: bar.x + bar.width / 2,
        y: indexY,
        text: String(bar.index),
        style: {
          fill: '#94a3b8',
          fontSize: 10,
          fontFamily: 'monospace',
          textAlign: 'center',
        },
      })
    }
  })

  renderer.render()
}

// Setup canvas
onMounted(() => {
  if (!canvasRef.value || !canvasContainerRef.value) return

  const { width, height } = canvasContainerRef.value.getBoundingClientRect()
  renderer = new CanvasRenderer(canvasRef.value, {
    width,
    height,
    backgroundColor: colors.value.background,
  })

  resizeObserver = new ResizeObserver((entries) => {
    const { width: w, height: h } = entries[0].contentRect
    renderer?.resize(w, h)
    render()
  })

  resizeObserver.observe(canvasContainerRef.value)

  initPlayer()
  render()
})

onUnmounted(() => {
  resizeObserver?.disconnect()
  player.value?.destroy()
  renderer = null
  player.value = null
})

// Watch for data changes
watch(() => props.data, () => {
  resetState()
  render()
}, { deep: true })

watch(() => props.steps, () => {
  initPlayer()
}, { deep: true })

// Expose player methods
defineExpose({
  play: () => player.value?.play(),
  pause: () => player.value?.pause(),
  next: () => player.value?.next(),
  prev: () => player.value?.prev(),
  reset: () => {
    resetState()
    player.value?.reset()
    render()
  },
  seek: (index: number) => player.value?.seek(index),
  setData: (data: number[]) => {
    currentData.value = [...data]
    elementStates.value.clear()
    render()
  },
})
</script>

<style scoped>
.array-viz {
  width: 100%;
  height: 100%;
  min-height: 300px;
  display: flex;
  flex-direction: column;
  position: relative;
  font-family: system-ui, -apple-system, sans-serif;
}

.canvas-container {
  flex: 1;
  min-height: 200px;
  position: relative;
}

.array-canvas {
  width: 100%;
  height: 100%;
  display: block;
}

.step-description {
  position: absolute;
  top: 8px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.75);
  color: white;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 13px;
  white-space: nowrap;
  z-index: 10;
  backdrop-filter: blur(4px);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.controls {
  flex-shrink: 0;
  margin-top: 8px;
}
</style>
