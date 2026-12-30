<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  TracePlayer,
  type CodeLanguage,
  type Locale,
  type PlayerSnapshot,
  type TraceDocument,
  type TraceFrame,
} from '@algoflow/core'
import AlgoStage from './AlgoStage.vue'
import CodePanel from './CodePanel.vue'
import InspectorPanel from './InspectorPanel.vue'
import TimelineBar from './TimelineBar.vue'

const props = withDefaults(
  defineProps<{
    trace: TraceDocument
    theme?: 'light' | 'dark'
    locale?: Locale
    figureNumber?: string
    showCode?: boolean
    enableKeyboard?: boolean
    defaultLanguage?: CodeLanguage
    initialStep?: number
  }>(),
  {
    theme: 'light',
    locale: 'en',
    figureNumber: '01',
    showCode: true,
    enableKeyboard: true,
    defaultLanguage: 'cpp',
    initialStep: 0,
  }
)

const player = new TracePlayer(props.trace)
if (props.initialStep > 0) {
  player.seek(props.initialStep, { instant: true })
}
const playerState = ref<PlayerSnapshot>(player.state)
const currentFrame = ref<TraceFrame>(player.getCurrentFrame() ?? props.trace.frames[0])
const isInstant = ref(true)
const selectedLang = ref<CodeLanguage>(props.defaultLanguage)
const stageCompRef = ref<InstanceType<typeof AlgoStage> | null>(null)

const unsubFrame = player.on('frame', (evt) => {
  currentFrame.value = evt.frame
  isInstant.value = evt.instant
})

const unsubState = player.on('state', (snap) => {
  playerState.value = snap
})

watch(
  () => props.trace,
  (nextDoc) => {
    player.load(nextDoc)
    playerState.value = player.state
    currentFrame.value = player.getCurrentFrame() ?? nextDoc.frames[0]
  }
)

function handleKeydown(e: KeyboardEvent) {
  if (!props.enableKeyboard) return
  if (
    e.target instanceof HTMLInputElement ||
    e.target instanceof HTMLTextAreaElement ||
    e.target instanceof HTMLSelectElement
  ) {
    return
  }

  switch (e.key) {
    case ' ':
      e.preventDefault()
      player.togglePlay()
      break
    case 'ArrowRight':
      e.preventDefault()
      player.stepForward()
      break
    case 'ArrowLeft':
      e.preventDefault()
      player.stepBackward()
      break
    case 'Home':
      e.preventDefault()
      player.reset()
      break
    case 'End':
      e.preventDefault()
      player.seek(player.state.totalFrames - 1, { instant: true })
      break
  }
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', handleKeydown)
  }
})

onUnmounted(() => {
  unsubFrame()
  unsubState()
  player.destroy()
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleKeydown)
  }
})

const hasRail = computed(() => props.showCode)

function getSvgElements(): SVGSVGElement[] {
  return stageCompRef.value?.getSvgElements() ?? []
}

defineExpose({
  player,
  getSvgElements,
})
</script>

<template>
  <div class="af-root af-embed" :data-af-theme="theme">
    <div class="af-workspace" :class="{ 'af-workspace-solo': !hasRail }">
      <AlgoStage
        ref="stageCompRef"
        :frame="currentFrame"
        :total-frames="trace.frames.length"
        :figure-number="figureNumber"
        :locale="locale"
        :instant="isInstant"
      />
      <aside v-if="hasRail" class="af-rail">
        <CodePanel
          v-model="selectedLang"
          :doc="trace"
          :frame="currentFrame"
          :theme="theme"
        />
        <InspectorPanel :frame="currentFrame" :locale="locale" />
      </aside>
    </div>
    <TimelineBar
      :state="playerState"
      :locale="locale"
      @play="player.play()"
      @pause="player.pause()"
      @step-back="player.stepBackward()"
      @step-forward="player.stepForward()"
      @reset="player.reset()"
      @seek="(i) => player.seek(i, { instant: true })"
      @speed-change="(s) => player.setSpeed(s)"
    />
  </div>
</template>

<style scoped>
.af-embed {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  height: 100%;
  min-height: 0;
  border: 1px solid var(--af-border);
  border-radius: var(--af-radius);
  overflow: hidden;
  background: var(--af-bg);
}

.af-workspace {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1.48fr) minmax(290px, 1fr);
}

.af-workspace.af-workspace-solo {
  grid-template-columns: 1fr;
}

.af-rail {
  border-left: 1px solid var(--af-border);
  display: flex;
  flex-direction: column;
  background: var(--af-surface);
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

@media (max-width: 1024px) {
  .af-embed {
    height: auto;
    overflow: visible;
  }
  .af-workspace {
    grid-template-columns: 1fr;
  }
  .af-rail {
    border-left: none;
    border-top: 1px solid var(--af-border);
    overflow: visible;
  }
}
</style>
