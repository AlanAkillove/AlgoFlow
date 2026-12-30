<script setup lang="ts">
import { computed } from 'vue'
import type { Locale, TraceFrame } from '@algoflow/core'

const props = withDefaults(
  defineProps<{
    frame: TraceFrame
    locale?: Locale
  }>(),
  { locale: 'en' }
)

const metricEntries = computed(() => Object.entries(props.frame.metrics ?? {}))

const METRIC_LABELS_ZH: Record<string, string> = {
  comparisons: '比较次数',
  swaps: '交换次数',
  pushes: '入栈次数',
  pops: '弹出次数',
  checks: '边检查数',
  relaxations: '松弛成功',
  states: '状态数',
  takes: '选取次数',
}

function formatMetricName(key: string): string {
  if (props.locale === 'zh' && METRIC_LABELS_ZH[key]) {
    return METRIC_LABELS_ZH[key]
  }
  return key.charAt(0).toUpperCase() + key.slice(1)
}
</script>

<template>
  <section class="af-inspector" aria-label="State inspector">
    <!-- Variables Grid -->
    <div v-if="frame.variables && frame.variables.length > 0" class="af-sec">
      <div class="af-sec-label af-tabular">
        {{ locale === 'zh' ? `变量监视 · 第 ${frame.index + 1} 帧` : `Variables · Frame ${frame.index + 1}` }}
      </div>
      <div class="af-var-grid">
        <div
          v-for="v in frame.variables"
          :key="v.name"
          class="af-var-cell"
          :class="{ changed: v.changed }"
        >
          <span class="af-var-k">{{ v.name }}</span>
          <span class="af-var-v af-tabular">{{ v.value }}</span>
        </div>
      </div>
    </div>

    <!-- Compact Inline Call Stack Breadcrumb (QuickSort / MergeSort / SegmentTree) -->
    <div v-if="frame.callStack && frame.callStack.length > 0" class="af-sec">
      <div class="af-sec-label">
        {{ locale === 'zh' ? '递归调用栈' : 'Call Stack' }}
      </div>
      <div class="af-call-trail">
        <template v-for="(cf, idx) in frame.callStack" :key="`${cf.fn}-${idx}`">
          <span v-if="idx > 0" class="af-call-sep">›</span>
          <span
            class="af-call-pill"
            :class="{ top: idx === frame.callStack.length - 1 }"
          >
            <span class="af-call-fn">{{ cf.fn }}</span>({{ cf.args }})
          </span>
        </template>
      </div>
    </div>

    <!-- Operation Counters -->
    <div v-if="metricEntries.length > 0" class="af-metrics">
      <span v-for="[k, v] in metricEntries" :key="k" class="af-metric-chip af-tabular">
        {{ formatMetricName(k) }}: <strong>{{ v }}</strong>
      </span>
    </div>
  </section>
</template>

<style scoped>
.af-inspector {
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: var(--af-surface);
  flex: 0 0 auto;
  min-width: 0;
}

.af-sec-label {
  font-family: var(--af-font-mono);
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--af-muted);
  margin-bottom: 5px;
}

.af-var-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(84px, 1fr));
  gap: 6px;
}

.af-var-cell {
  background: var(--af-surface-2);
  border: 1px solid var(--af-border-subtle);
  border-radius: var(--af-radius);
  padding: 5px 7px;
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.af-var-cell.changed {
  border-color: var(--af-mutate);
  background: var(--af-mutate-soft);
}

.af-var-k {
  font-family: var(--af-font-mono);
  font-size: 9.5px;
  color: var(--af-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.af-var-v {
  font-family: var(--af-font-mono);
  font-size: 12px;
  font-weight: 700;
  color: var(--af-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.af-call-trail {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.af-call-sep {
  font-family: var(--af-font-mono);
  font-size: 11px;
  color: var(--af-muted);
}

.af-call-pill {
  font-family: var(--af-font-mono);
  font-size: 10.5px;
  color: var(--af-muted);
  background: var(--af-surface-2);
  border: 1px solid var(--af-border-subtle);
  border-radius: var(--af-radius);
  padding: 2px 6px;
}

.af-call-pill.top {
  color: var(--af-ink);
  border-color: var(--af-active);
  background: var(--af-active-soft);
}

.af-call-fn {
  font-weight: 700;
}

.af-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding-top: 6px;
  border-top: 1px dashed var(--af-border-subtle);
}

.af-metric-chip {
  font-family: var(--af-font-mono);
  font-size: 10.5px;
  color: var(--af-muted);
}

.af-metric-chip strong {
  color: var(--af-ink);
}
</style>
