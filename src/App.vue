<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  BUILTIN_ALGORITHMS,
  getAlgorithmById,
  resolveText,
  type AlgorithmCategory,
  type AnyAlgorithmDefinition,
  type Locale,
  type TraceDocument,
} from '@algoflow/core'
import { AlgoEmbed, AlgoIcons, BrandMark, type AlgoIconName } from '@algoflow/ui'
import InputEditor from './components/InputEditor.vue'
import { downloadTextFile, serializeThemedSvg } from './utils/exportSvg'

// Parse URL query parameters for shareable state & ?embed=1 mode
const urlParams = typeof window !== 'undefined'
  ? new URLSearchParams(window.location.search)
  : new URLSearchParams()

const isEmbedMode = urlParams.get('embed') === '1'
const theme = ref<'light' | 'dark'>(urlParams.get('theme') === 'dark' ? 'dark' : 'light')
const locale = ref<Locale>(urlParams.get('locale') === 'zh' ? 'zh' : 'en')
const initialStep = Math.max(0, Number.parseInt(urlParams.get('step') ?? '0', 10) || 0)

const initialAlgo = getAlgorithmById(urlParams.get('algo') ?? '') ?? BUILTIN_ALGORITHMS[0]
const activeAlgoId = ref<string>(initialAlgo.meta.id)
const activePresetIndex = ref<number>(0)
const customInput = ref<unknown>(initialAlgo.presets[0].input)
const showInputEditor = ref<boolean>(false)
const copiedEmbed = ref<boolean>(false)
const catalogQuery = ref<string>('')
const showCatalog = ref<boolean>(true)

const studioRootRef = ref<HTMLElement | null>(null)
const embedRef = ref<InstanceType<typeof AlgoEmbed> | null>(null)

const activeAlgo = computed<AnyAlgorithmDefinition>(
  () => getAlgorithmById(activeAlgoId.value) ?? BUILTIN_ALGORITHMS[0]
)

const figureNumber = computed(() => {
  const idx = BUILTIN_ALGORITHMS.findIndex((a) => a.meta.id === activeAlgo.value.meta.id)
  return String(idx + 1).padStart(2, '0')
})

const activeTrace = computed<TraceDocument>(() => {
  const runner = activeAlgo.value.run as (input: unknown) => TraceDocument
  return runner(customInput.value)
})

function selectAlgorithm(id: string) {
  const next = getAlgorithmById(id)
  if (!next) return
  activeAlgoId.value = next.meta.id
  activePresetIndex.value = 0
  customInput.value = next.presets[0].input
  showInputEditor.value = false
  syncUrl()
}

function selectPreset(index: number) {
  const preset = activeAlgo.value.presets[index]
  if (!preset) return
  activePresetIndex.value = index
  customInput.value = preset.input
}

function applyCustomInput(nextInput: unknown) {
  customInput.value = nextInput
  showInputEditor.value = false
}

function toggleTheme() {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
  syncUrl()
}

function toggleLocale() {
  locale.value = locale.value === 'en' ? 'zh' : 'en'
  syncUrl()
}

function syncUrl() {
  if (typeof window === 'undefined' || isEmbedMode) return
  const next = new URL(window.location.href)
  next.searchParams.set('algo', activeAlgoId.value)
  next.searchParams.set('theme', theme.value)
  next.searchParams.set('locale', locale.value)
  window.history.replaceState({}, '', next.toString())
}

function handleExportSvg() {
  const svgs = embedRef.value?.getSvgElements() ?? []
  const primary = svgs[0]
  if (!primary || !studioRootRef.value) return
  const content = serializeThemedSvg(primary, studioRootRef.value)
  downloadTextFile(
    `algoflow-${activeAlgo.value.meta.id}-${theme.value}.svg`,
    content,
    'image/svg+xml;charset=utf-8'
  )
}

async function handleCopyEmbedUrl() {
  if (typeof window === 'undefined') return
  const embedUrl = new URL(window.location.href)
  embedUrl.searchParams.set('algo', activeAlgoId.value)
  embedUrl.searchParams.set('theme', theme.value)
  embedUrl.searchParams.set('locale', locale.value)
  embedUrl.searchParams.set('embed', '1')
  try {
    await navigator.clipboard.writeText(embedUrl.toString())
    copiedEmbed.value = true
    setTimeout(() => {
      copiedEmbed.value = false
    }, 1800)
  } catch {
    // Clipboard unavailable in insecure context
  }
}

const CATEGORY_ORDER: AlgorithmCategory[] = ['graph', 'sorting', 'linear', 'tree', 'dp']

const CATEGORY_META: Record<
  AlgorithmCategory,
  { en: string; zh: string; icon: AlgoIconName }
> = {
  graph: { en: 'Graphs', zh: '图论算法', icon: 'cat-graph' },
  sorting: { en: 'Sorting', zh: '排序算法', icon: 'cat-sorting' },
  linear: { en: 'Linear & Strings', zh: '线性与字符串', icon: 'cat-linear' },
  tree: { en: 'Trees & Structures', zh: '树与高级结构', icon: 'cat-tree' },
  dp: { en: 'Dynamic Programming', zh: '动态规划', icon: 'cat-dp' },
  custom: { en: 'Custom', zh: '自定义', icon: 'code' },
}

const groupedCatalog = computed(() => {
  const q = catalogQuery.value.trim().toLowerCase()
  return CATEGORY_ORDER.map((cat) => ({
    category: cat,
    meta: CATEGORY_META[cat],
    items: BUILTIN_ALGORITHMS.filter((a) => {
      if (a.meta.category !== cat) return false
      if (!q) return true
      const hay = [
        a.meta.id,
        resolveText(a.meta.title, 'en'),
        resolveText(a.meta.title, 'zh'),
        ...a.meta.tags,
      ]
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    }),
  })).filter((g) => g.items.length > 0)
})

watch(
  theme,
  (t) => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-af-theme', t)
    }
  },
  { immediate: true }
)
</script>

<template>
  <!-- Pure Embed Mode (?embed=1) for Slidev / Blog / Notion iframes -->
  <div v-if="isEmbedMode" ref="studioRootRef" class="af-root af-embed-host" :data-af-theme="theme">
    <AlgoEmbed
      ref="embedRef"
      :trace="activeTrace"
      :theme="theme"
      :locale="locale"
      :figure-number="figureNumber"
      :initial-step="initialStep"
      default-language="cpp"
    />
  </div>

  <!-- Full Monograph & Cyanotype Studio -->
  <div v-else ref="studioRootRef" class="af-root af-studio-shell" :data-af-theme="theme">
    <!-- Top Editorial Bar -->
    <header class="af-topbar">
      <div class="af-topbar-left">
        <button
          type="button"
          class="af-btn af-btn-icon"
          :class="{ active: showCatalog }"
          :title="locale === 'zh' ? '折叠/展开算法目录' : 'Toggle plate index'"
          @click="showCatalog = !showCatalog"
        >
          <AlgoIcons name="cat-dp" :size="14" />
        </button>

        <div class="af-brand">
          <BrandMark :size="28" />
          <div class="af-brand-text">
            <span class="af-brand-name">AlgoFlow</span>
            <span class="af-brand-edition">
              {{ theme === 'dark' ? 'CYANOTYPE · V2' : 'MONOGRAPH · V2' }}
            </span>
          </div>
        </div>

        <div class="af-divider" />

        <div class="af-active-title">
          <strong>{{ resolveText(activeAlgo.meta.title, locale) }}</strong>
          <span v-if="activeTrace.frames[0]?.views.length > 1" class="af-tag">
            {{ activeTrace.frames[0].views.length }}-VIEW
          </span>
        </div>
      </div>

      <div class="af-topbar-right">
        <!-- Preset Selector -->
        <select
          class="af-select"
          :value="activePresetIndex"
          :aria-label="locale === 'zh' ? '选择预设用例' : 'Select input preset'"
          @change="selectPreset(Number(($event.target as HTMLSelectElement).value))"
        >
          <option v-for="(preset, idx) in activeAlgo.presets" :key="preset.id" :value="idx">
            {{ resolveText(preset.label, locale) }}
          </option>
        </select>

        <button
          type="button"
          class="af-btn"
          :class="{ active: showInputEditor }"
          @click="showInputEditor = !showInputEditor"
        >
          <AlgoIcons name="sliders" :size="14" />
          <span>{{ locale === 'zh' ? '编辑输入' : 'Edit Input' }}</span>
        </button>

        <button type="button" class="af-btn" @click="handleCopyEmbedUrl">
          <AlgoIcons :name="copiedEmbed ? 'check' : 'copy'" :size="14" />
          <span>{{ copiedEmbed ? (locale === 'zh' ? '已复制' : 'Copied') : (locale === 'zh' ? '嵌入链接' : 'Embed') }}</span>
        </button>

        <button type="button" class="af-btn" @click="toggleLocale">
          <AlgoIcons name="globe" :size="14" />
          <span>{{ locale === 'en' ? '中文' : 'EN' }}</span>
        </button>

        <button
          type="button"
          class="af-btn"
          :title="theme === 'light' ? 'Switch to Cyanotype Dark' : 'Switch to Monograph Light'"
          @click="toggleTheme"
        >
          <AlgoIcons :name="theme === 'light' ? 'moon' : 'sun'" :size="14" />
          <span>{{ theme === 'light' ? (locale === 'zh' ? '蓝图暗色' : 'Blueprint') : (locale === 'zh' ? '图版亮色' : 'Monograph') }}</span>
        </button>

        <button type="button" class="af-btn af-btn-primary" @click="handleExportSvg">
          <AlgoIcons name="export" :size="14" />
          <span>{{ locale === 'zh' ? '导出 SVG' : 'Export SVG' }}</span>
        </button>
      </div>
    </header>

    <!-- Collapsible Live Input Editor -->
    <InputEditor
      v-if="showInputEditor"
      :algorithm="activeAlgo"
      :current-input="customInput"
      :locale="locale"
      @apply="applyCustomInput"
      @close="showInputEditor = false"
    />

    <!-- Body: Monograph Plate Index + Active Interactive Plate -->
    <div class="af-studio-body" :class="{ 'af-catalog-hidden': !showCatalog }">
      <aside v-if="showCatalog" class="af-catalog" aria-label="Algorithm catalog">
        <div class="af-catalog-header">
          <span>{{ locale === 'zh' ? '算法图版目录' : 'PLATE INDEX' }}</span>
          <span class="af-tabular">{{ String(BUILTIN_ALGORITHMS.length).padStart(2, '0') }} PLATES</span>
        </div>

        <div class="af-catalog-search">
          <input
            v-model="catalogQuery"
            type="search"
            class="af-search-input"
            :placeholder="locale === 'zh' ? '筛选算法 / 标签...' : 'Filter plates or tags...'"
            :aria-label="locale === 'zh' ? '筛选算法' : 'Filter algorithm plates'"
          />
        </div>

        <div class="af-catalog-groups">
          <div v-for="group in groupedCatalog" :key="group.category" class="af-cat-group">
            <div class="af-cat-title">
              <AlgoIcons :name="group.meta.icon" :size="13" />
              <span>{{ group.meta[locale] }}</span>
            </div>
            <button
              v-for="algo in group.items"
              :key="algo.meta.id"
              type="button"
              class="af-cat-item"
              :class="{ active: algo.meta.id === activeAlgoId }"
              @click="selectAlgorithm(algo.meta.id)"
            >
              <div class="af-cat-item-top">
                <span class="af-cat-name">{{ resolveText(algo.meta.title, locale) }}</span>
              </div>
              <div class="af-cat-item-sub af-tabular">
                <span>{{ algo.meta.complexity.time }}</span>
              </div>
            </button>
          </div>
        </div>

        <div class="af-catalog-foot">
          <div class="af-foot-keys">
            <span><kbd>Space</kbd> {{ locale === 'zh' ? '播放' : 'Play' }}</span>
            <span><kbd>←</kbd><kbd>→</kbd> {{ locale === 'zh' ? '单步' : 'Step' }}</span>
          </div>
        </div>
      </aside>

      <main class="af-main-pane">
        <!-- Editorial Plate Summary Header -->
        <div class="af-plate-banner">
          <div class="af-plate-banner-left">
            <span class="af-plate-num af-tabular">PLATE {{ figureNumber }}</span>
            <span class="af-plate-summary">{{ resolveText(activeAlgo.meta.summary, locale) }}</span>
          </div>
          <span v-if="activeTrace.inputSummary" class="af-input-summary af-tabular">
            {{ activeTrace.inputSummary }}
          </span>
        </div>

        <AlgoEmbed
          ref="embedRef"
          :trace="activeTrace"
          :theme="theme"
          :locale="locale"
          :figure-number="figureNumber"
          :initial-step="initialStep"
          default-language="cpp"
        />
      </main>
    </div>
  </div>
</template>

<style>
*,
*::before,
*::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html,
body,
#app {
  min-height: 100vh;
}

body {
  background: var(--af-bg);
  color: var(--af-ink);
}
</style>

<style scoped>
.af-embed-host {
  height: 100dvh;
  padding: 8px;
  display: flex;
  flex-direction: column;
}

.af-studio-shell {
  height: 100dvh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* Topbar */
.af-topbar {
  min-height: 46px;
  padding: 6px 14px;
  background: var(--af-surface);
  border-bottom: 1px solid var(--af-border);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-shrink: 0;
}

.af-topbar-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.af-btn-icon {
  padding: 5px 7px;
}

.af-brand {
  display: flex;
  align-items: center;
  gap: 8px;
}

.af-brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.05;
}

.af-brand-name {
  font-family: var(--af-font-display);
  font-size: 20px;
  font-weight: 400;
  letter-spacing: 0.01em;
  color: var(--af-ink);
}

.af-brand-edition {
  font-family: var(--af-font-mono);
  font-size: 8.5px;
  font-weight: 600;
  letter-spacing: 0.12em;
  color: var(--af-muted);
}

.af-divider {
  width: 1px;
  height: 22px;
  background: var(--af-border-subtle);
}

.af-active-title {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  color: var(--af-ink);
}

.af-tag {
  font-family: var(--af-font-mono);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  padding: 2px 6px;
  border-radius: var(--af-radius-sm);
  background: var(--af-active-soft);
  color: var(--af-active);
  border: 1px solid var(--af-active);
}

.af-topbar-right {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.af-select {
  font-family: var(--af-font-mono);
  font-size: 11px;
  padding: 4px 8px;
  border-radius: var(--af-radius);
  border: 1px solid var(--af-border);
  background: var(--af-surface-2);
  color: var(--af-ink);
  cursor: pointer;
}

.af-btn {
  font-family: var(--af-font-mono);
  font-size: 11px;
  font-weight: 600;
  padding: 4px 9px;
  border-radius: var(--af-radius);
  border: 1px solid var(--af-border);
  background: var(--af-surface-2);
  color: var(--af-ink);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.14s ease, color 0.14s ease, background-color 0.14s ease;
}

.af-btn:hover,
.af-btn.active {
  border-color: var(--af-active);
  color: var(--af-active);
}

.af-btn-primary {
  background: var(--af-active);
  border-color: var(--af-active);
  color: var(--af-on-accent);
}

.af-btn-primary:hover {
  color: var(--af-on-accent);
  opacity: 0.92;
}

/* Main Body Grid — Full-Viewport Flex-Grid */
.af-studio-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: clamp(192px, 15.5vw, 226px) minmax(0, 1fr);
}

.af-studio-body.af-catalog-hidden {
  grid-template-columns: minmax(0, 1fr);
}

.af-catalog {
  background: var(--af-surface);
  border-right: 1px solid var(--af-border);
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.af-catalog-search {
  padding: 7px 9px;
  border-bottom: 1px solid var(--af-border-subtle);
  flex-shrink: 0;
}

.af-search-input {
  width: 100%;
  font-family: var(--af-font-mono);
  font-size: 11px;
  padding: 4px 8px;
  border: 1px solid var(--af-border-subtle);
  border-radius: var(--af-radius);
  background: var(--af-surface-2);
  color: var(--af-ink);
}

.af-search-input:focus {
  outline: 1.5px solid var(--af-active);
  border-color: var(--af-active);
}

.af-catalog-header {
  padding: 9px 12px;
  border-bottom: 1px solid var(--af-border-subtle);
  display: flex;
  justify-content: space-between;
  font-family: var(--af-font-mono);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: var(--af-muted);
  flex-shrink: 0;
}

.af-catalog-groups {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: thin;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.af-cat-group {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.af-cat-title {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 2px 5px;
  font-family: var(--af-font-mono);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--af-muted);
}

.af-cat-item {
  width: 100%;
  text-align: left;
  padding: 5px 8px;
  border-radius: var(--af-radius);
  border: 1px solid transparent;
  background: transparent;
  color: var(--af-ink);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 1px;
  transition: background-color 0.14s ease, border-color 0.14s ease;
}

.af-cat-item:hover {
  background: var(--af-surface-2);
  border-color: var(--af-border-subtle);
}

.af-cat-item.active {
  background: var(--af-active-soft);
  border-color: var(--af-active);
}

.af-cat-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--af-ink);
}

.af-cat-item.active .af-cat-name {
  color: var(--af-active);
}

.af-cat-item-sub {
  font-family: var(--af-font-mono);
  font-size: 9.5px;
  color: var(--af-muted);
}

.af-catalog-foot {
  padding: 8px 12px;
  border-top: 1px solid var(--af-border-subtle);
  background: var(--af-surface-2);
  flex-shrink: 0;
}

.af-foot-keys {
  display: flex;
  gap: 10px;
  font-family: var(--af-font-mono);
  font-size: 10px;
  color: var(--af-muted);
}

.af-foot-keys kbd {
  font-family: var(--af-font-mono);
  font-size: 9.5px;
  padding: 1px 4px;
  border: 1px solid var(--af-border-subtle);
  border-radius: var(--af-radius-sm);
  background: var(--af-surface);
  color: var(--af-ink);
  margin-right: 3px;
}

/* Main Content Pane */
.af-main-pane {
  padding: 10px 14px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--af-bg);
}

.af-plate-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--af-border-subtle);
  flex-shrink: 0;
}

.af-plate-banner-left {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  overflow: hidden;
}

.af-plate-num {
  font-family: var(--af-font-mono);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: var(--af-active);
  white-space: nowrap;
  flex-shrink: 0;
}

.af-plate-summary {
  font-size: 12px;
  color: var(--af-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.af-input-summary {
  font-family: var(--af-font-mono);
  font-size: 10.5px;
  color: var(--af-muted);
  background: var(--af-surface);
  border: 1px solid var(--af-border-subtle);
  padding: 2px 7px;
  border-radius: var(--af-radius);
  white-space: nowrap;
  flex-shrink: 0;
}

@media (max-width: 1024px) {
  .af-studio-shell,
  .af-embed-host {
    height: auto;
    min-height: 100dvh;
    overflow: visible;
  }
  .af-studio-body {
    grid-template-columns: 1fr;
  }
  .af-catalog {
    border-right: none;
    border-bottom: 1px solid var(--af-border);
    max-height: 240px;
  }
  .af-main-pane {
    overflow: visible;
  }
  .af-plate-summary {
    white-space: normal;
  }
}
</style>
