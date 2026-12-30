<script setup lang="ts">
import { computed } from 'vue'
import type { Locale, PlayerSnapshot } from '@algoflow/core'
import AlgoIcons from '../assets/AlgoIcons.vue'

const props = withDefaults(
  defineProps<{
    state: PlayerSnapshot
    locale?: Locale
  }>(),
  { locale: 'en' }
)

const emit = defineEmits<{
  play: []
  pause: []
  stepBack: []
  stepForward: []
  reset: []
  seek: [index: number]
  speedChange: [speed: number]
}>()

const SPEEDS = [0.5, 1, 1.5, 2]

const maxIndex = computed(() => Math.max(0, props.state.totalFrames - 1))

const ticks = computed(() => {
  const n = props.state.totalFrames
  if (n <= 1) return [1]
  return [
    1,
    Math.max(1, Math.round(n * 0.25)),
    Math.max(1, Math.round(n * 0.5)),
    Math.max(1, Math.round(n * 0.75)),
    n,
  ]
})

function onRangeInput(e: Event) {
  const target = e.target as HTMLInputElement
  emit('seek', Number(target.value))
}

function cycleSpeed() {
  const curIdx = SPEEDS.findIndex((s) => Math.abs(s - props.state.speed) < 0.05)
  const next = SPEEDS[(curIdx + 1) % SPEEDS.length]
  emit('speedChange', next)
}
</script>

<template>
  <footer class="af-timeline" aria-label="Playback transport">
    <div class="af-transport-btns">
      <button
        type="button"
        class="af-tbtn"
        :title="locale === 'zh' ? '重置 (Home)' : 'Reset (Home)'"
        @click="emit('reset')"
      >
        <AlgoIcons name="reset" :size="14" />
      </button>
      <button
        type="button"
        class="af-tbtn"
        :disabled="!state.canStepBack"
        :title="locale === 'zh' ? '上一步 (←)' : 'Previous step (←)'"
        @click="emit('stepBack')"
      >
        <AlgoIcons name="step-back" :size="14" />
      </button>
      <button
        type="button"
        class="af-tbtn af-tbtn-play"
        :title="state.status === 'playing' ? (locale === 'zh' ? '暂停 (Space)' : 'Pause (Space)') : (locale === 'zh' ? '播放 (Space)' : 'Play (Space)')"
        @click="state.status === 'playing' ? emit('pause') : emit('play')"
      >
        <AlgoIcons :name="state.status === 'playing' ? 'pause' : 'play'" :size="14" />
      </button>
      <button
        type="button"
        class="af-tbtn"
        :disabled="!state.canStepForward"
        :title="locale === 'zh' ? '下一步 (→)' : 'Next step (→)'"
        @click="emit('stepForward')"
      >
        <AlgoIcons name="step-forward" :size="14" />
      </button>
    </div>

    <div class="af-scrubber-wrap">
      <input
        type="range"
        class="af-scrubber"
        :min="0"
        :max="maxIndex"
        :value="state.frameIndex"
        :aria-label="locale === 'zh' ? '步骤时间轴' : 'Step timeline'"
        @input="onRangeInput"
      />
      <div class="af-ticks af-tabular">
        <span v-for="(t, i) in ticks" :key="i">{{ t }}</span>
      </div>
    </div>

    <div class="af-readout af-tabular">
      {{ state.frameIndex + 1 }} / {{ state.totalFrames }}
    </div>

    <button
      type="button"
      class="af-speed-btn af-tabular"
      :title="locale === 'zh' ? '切换播放速度' : 'Cycle playback speed'"
      @click="cycleSpeed"
    >
      {{ state.speed.toFixed(1) }}×
    </button>
  </footer>
</template>

<style scoped>
.af-timeline {
  height: 50px;
  flex-shrink: 0;
  padding: 0 14px;
  background: var(--af-surface);
  border-top: 1px solid var(--af-border);
  display: flex;
  align-items: center;
  gap: 12px;
}

.af-transport-btns {
  display: flex;
  align-items: center;
  gap: 5px;
}

.af-tbtn {
  width: 32px;
  height: 32px;
  border-radius: var(--af-radius);
  border: 1px solid var(--af-border);
  background: var(--af-surface-2);
  color: var(--af-ink);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.14s ease, border-color 0.14s ease;
}

.af-tbtn:hover:not(:disabled) {
  border-color: var(--af-active);
  color: var(--af-active);
}

.af-tbtn:disabled {
  opacity: 0.36;
  cursor: not-allowed;
}

.af-tbtn-play {
  width: 38px;
  background: var(--af-active);
  border-color: var(--af-active);
  color: var(--af-on-accent);
}

.af-tbtn-play:hover:not(:disabled) {
  opacity: 0.92;
  color: var(--af-on-accent);
}

.af-scrubber-wrap {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 120px;
}

.af-scrubber {
  width: 100%;
  accent-color: var(--af-active);
  cursor: pointer;
  margin: 0;
}

.af-ticks {
  display: flex;
  justify-content: space-between;
  font-family: var(--af-font-mono);
  font-size: 9.5px;
  color: var(--af-muted);
  opacity: 0.72;
}

.af-readout {
  font-family: var(--af-font-mono);
  font-size: 12px;
  font-weight: 700;
  color: var(--af-ink);
  min-width: 60px;
  text-align: right;
}

.af-speed-btn {
  font-family: var(--af-font-mono);
  font-size: 11.5px;
  font-weight: 600;
  padding: 5px 10px;
  border-radius: var(--af-radius);
  border: 1px solid var(--af-border);
  background: var(--af-surface-2);
  color: var(--af-ink);
  cursor: pointer;
  min-width: 52px;
}

.af-speed-btn:hover {
  border-color: var(--af-active);
  color: var(--af-active);
}
</style>
