<script setup lang="ts">
import { computed, ref } from 'vue'
import { resolveText, type Locale, type TraceFrame, type ViewState } from '@algoflow/core'
import ArrayRenderer from '../renderers/ArrayRenderer.vue'
import LinearRenderer from '../renderers/LinearRenderer.vue'
import TreeRenderer from '../renderers/TreeRenderer.vue'
import GraphRenderer from '../renderers/GraphRenderer.vue'
import MatrixRenderer from '../renderers/MatrixRenderer.vue'
import { getToneStyle } from '../theme/tones'

const props = withDefaults(
  defineProps<{
    frame: TraceFrame
    totalFrames: number
    figureNumber?: string
    locale?: Locale
    instant?: boolean
  }>(),
  {
    figureNumber: '01',
    locale: 'en',
    instant: false,
  }
)

const stageRef = ref<HTMLElement | null>(null)

const primaryView = computed<ViewState | null>(() => props.frame.views[0] ?? null)
const secondaryViews = computed<ViewState[]>(() => props.frame.views.slice(1))

const calloutTone = computed(() => getToneStyle(props.frame.callout.tone ?? 'active'))
const calloutMessage = computed(() => resolveText(props.frame.callout.message, props.locale))

function viewMetaTag(view: ViewState): string {
  switch (view.kind) {
    case 'array':
      return `${view.mode.toUpperCase()} · ${view.items.length}`
    case 'stack':
      return `LIFO · ${view.items.length}`
    case 'queue':
      return `FIFO · ${view.items.length}`
    case 'priority-queue':
      return `MIN-HEAP · ${view.items.length}`
    case 'graph':
      return `${view.nodes.length}V · ${view.edges.length}E`
    case 'tree':
    case 'bst':
    case 'heap':
      return `${view.kind.toUpperCase()} · ${view.nodes.length}`
    case 'matrix':
      return `${view.cells.length}×${view.cells[0]?.length ?? 0}`
  }
}

function getSvgElements(): SVGSVGElement[] {
  if (!stageRef.value) return []
  return Array.from(stageRef.value.querySelectorAll('svg.af-svg-stage'))
}

defineExpose({ getSvgElements })
</script>

<template>
  <div ref="stageRef" class="af-stage af-grid-bg">
    <!-- Monograph Narrative Callout Bar -->
    <div class="af-callout" :style="{ borderLeftColor: calloutTone.accent }">
      <div class="af-callout-main">
        <span
          v-if="frame.callout.badge"
          class="af-callout-badge"
          :style="{ background: calloutTone.soft, color: calloutTone.text }"
        >
          {{ frame.callout.badge }}
        </span>
        <span class="af-callout-text">{{ calloutMessage }}</span>
      </div>
      <span class="af-fig-tag af-tabular">
        FIG. {{ figureNumber }} · STEP {{ frame.index + 1 }} / {{ totalFrames }}
      </span>
    </div>

    <!-- Primary Monograph Plate -->
    <div v-if="primaryView" class="af-plate af-plate-primary">
      <div class="af-plate-head">
        <span class="af-plate-title">
          <span class="af-dot" />
          {{ resolveText(primaryView.title, locale) || primaryView.id }}
        </span>
        <span class="af-plate-meta af-tabular">{{ viewMetaTag(primaryView) }}</span>
      </div>

      <div class="af-plate-canvas">
        <ArrayRenderer
          v-if="primaryView.kind === 'array'"
          :view="primaryView"
          :motion="frame.motion"
          :instant="instant"
          :width="640"
          :height="secondaryViews.length > 0 ? 156 : 268"
        />
        <GraphRenderer
          v-else-if="primaryView.kind === 'graph'"
          :view="primaryView"
          :width="640"
          :height="242"
        />
        <TreeRenderer
          v-else-if="primaryView.kind === 'tree' || primaryView.kind === 'bst' || primaryView.kind === 'heap'"
          :view="primaryView"
          :motion="frame.motion"
          :instant="instant"
          :width="640"
          :height="268"
        />
        <MatrixRenderer
          v-else-if="primaryView.kind === 'matrix'"
          :view="primaryView"
          :width="640"
          :height="320"
        />
        <LinearRenderer
          v-else-if="primaryView.kind === 'stack' || primaryView.kind === 'queue' || primaryView.kind === 'priority-queue'"
          :view="primaryView"
          :width="640"
          :height="136"
        />
      </div>
    </div>

    <!-- Secondary Linked Multi-Views -->
    <div
      v-if="secondaryViews.length > 0"
      class="af-sub-grid"
      :class="{ 'af-sub-single': secondaryViews.length === 1 }"
    >
      <div v-for="view in secondaryViews" :key="view.id" class="af-plate af-plate-sub">
        <div class="af-plate-head">
          <span class="af-plate-title">
            <span class="af-dot af-dot-aux" />
            {{ resolveText(view.title, locale) || view.id }}
          </span>
          <span class="af-plate-meta af-tabular">{{ viewMetaTag(view) }}</span>
        </div>

        <div class="af-plate-canvas">
          <ArrayRenderer
            v-if="view.kind === 'array'"
            :view="view"
            :motion="frame.motion"
            :instant="instant"
            :width="360"
            :height="128"
          />
          <LinearRenderer
            v-else-if="view.kind === 'stack' || view.kind === 'queue' || view.kind === 'priority-queue'"
            :view="view"
            :width="360"
            :height="128"
          />
          <TreeRenderer
            v-else-if="view.kind === 'tree' || view.kind === 'bst' || view.kind === 'heap'"
            :view="view"
            :motion="frame.motion"
            :instant="instant"
            :width="360"
            :height="170"
          />
          <GraphRenderer
            v-else-if="view.kind === 'graph'"
            :view="view"
            :width="360"
            :height="170"
          />
          <MatrixRenderer
            v-else-if="view.kind === 'matrix'"
            :view="view"
            :width="360"
            :height="190"
          />
        </div>
      </div>
    </div>

    <!-- Semantic State Legend -->
    <div class="af-legend">
      <span class="af-legend-item">
        <span class="af-chip" style="background: var(--af-active)" />
        {{ locale === 'zh' ? '当前焦点' : 'Active' }}
      </span>
      <span class="af-legend-item">
        <span class="af-chip" style="background: var(--af-compare)" />
        {{ locale === 'zh' ? '比较 / 探测' : 'Compare' }}
      </span>
      <span class="af-legend-item">
        <span class="af-chip" style="background: var(--af-mutate)" />
        {{ locale === 'zh' ? '交换 / 松弛' : 'Mutate / Relax' }}
      </span>
      <span class="af-legend-item">
        <span class="af-chip" style="background: var(--af-done)" />
        {{ locale === 'zh' ? '已就位' : 'Settled' }}
      </span>
      <span class="af-legend-item">
        <span class="af-chip" style="background: var(--af-aux)" />
        {{ locale === 'zh' ? '基准 / 队列' : 'Pivot / Queued' }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.af-stage {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px;
  min-width: 0;
  min-height: 0;
  height: 100%;
  overflow: hidden;
}

.af-callout {
  background: var(--af-surface);
  border: 1px solid var(--af-border);
  border-left-width: 3px;
  border-radius: var(--af-radius);
  padding: 7px 11px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-shrink: 0;
}

.af-callout-main {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: clamp(12px, 0.9vw, 13px);
  font-weight: 500;
  color: var(--af-ink);
  min-width: 0;
}

.af-callout-badge {
  font-family: var(--af-font-mono);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  padding: 2px 7px;
  border-radius: var(--af-radius-sm);
  white-space: nowrap;
  flex-shrink: 0;
}

.af-callout-text {
  line-height: 1.4;
}

.af-fig-tag {
  font-family: var(--af-font-mono);
  font-size: 10px;
  color: var(--af-muted);
  white-space: nowrap;
  flex-shrink: 0;
}

.af-plate {
  background: var(--af-surface);
  border: 1px solid var(--af-border);
  border-radius: var(--af-radius);
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
}

.af-plate-primary {
  flex: 1.55 1 0;
}

.af-plate-sub {
  height: 100%;
}

.af-plate-canvas {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.af-plate-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
  flex-shrink: 0;
}

.af-plate-title {
  font-family: var(--af-font-mono);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--af-muted);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.af-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--af-active);
}

.af-dot-aux {
  background: var(--af-aux);
}

.af-plate-meta {
  font-family: var(--af-font-mono);
  font-size: 10px;
  color: var(--af-muted);
}

.af-sub-grid {
  flex: 0.92 1 0;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.af-sub-grid.af-sub-single {
  grid-template-columns: 1fr;
}

.af-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  font-family: var(--af-font-mono);
  font-size: 10px;
  color: var(--af-muted);
  flex-shrink: 0;
}

.af-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.af-chip {
  width: 9px;
  height: 9px;
  border-radius: 1px;
}

@media (max-width: 1024px) {
  .af-stage {
    height: auto;
    overflow: visible;
  }
  .af-plate-primary {
    flex: none;
  }
  .af-plate-primary .af-plate-canvas {
    min-height: 220px;
  }
  .af-sub-grid {
    flex: none;
  }
  .af-plate-sub .af-plate-canvas {
    min-height: 120px;
  }
}

@media (max-width: 720px) {
  .af-sub-grid {
    grid-template-columns: 1fr;
  }
  .af-callout {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
