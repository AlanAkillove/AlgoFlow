<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  resolveActiveLines,
  type CodeLanguage,
  type SourceSnippet,
  type TraceDocument,
  type TraceFrame,
} from '@algoflow/core'

const props = withDefaults(
  defineProps<{
    doc: TraceDocument
    frame: TraceFrame
    theme?: 'light' | 'dark'
    modelValue?: CodeLanguage
  }>(),
  {
    theme: 'light',
  }
)

const emit = defineEmits<{
  'update:modelValue': [lang: CodeLanguage]
}>()

const internalLang = ref<CodeLanguage>(props.modelValue ?? props.doc.sources[0]?.language ?? 'cpp')

watch(
  () => props.modelValue,
  (val) => {
    if (val) internalLang.value = val
  }
)

watch(
  () => props.doc.meta.id,
  () => {
    if (!props.doc.sources.some((s) => s.language === internalLang.value)) {
      internalLang.value = props.doc.sources[0]?.language ?? 'cpp'
    }
  }
)

const activeSnippet = computed<SourceSnippet | undefined>(() => {
  return props.doc.sources.find((s) => s.language === internalLang.value) ?? props.doc.sources[0]
})

const activeLinesSet = computed(() => {
  const lang = activeSnippet.value?.language ?? 'cpp'
  return new Set(resolveActiveLines(props.doc, props.frame, lang))
})

const rawLines = computed(() => (activeSnippet.value?.code ?? '').split('\n'))

// Optional Shiki token lines (progressive enhancement; instant plain fallback in tests/SSR)
interface TokenSpan {
  content: string
  color?: string
}

type ShikiHighlighter = Awaited<ReturnType<typeof import('shiki')['createHighlighter']>>

const highlightedLines = ref<TokenSpan[][] | null>(null)
let shikiReadyPromise: Promise<ShikiHighlighter> | null = null

async function getHighlighter(): Promise<ShikiHighlighter> {
  if (!shikiReadyPromise) {
    shikiReadyPromise = Promise.all([
      import('shiki/core'),
      import('shiki/engine/javascript'),
      import('shiki/themes/github-light.mjs'),
      import('shiki/themes/github-dark.mjs'),
      import('shiki/langs/cpp.mjs'),
      import('shiki/langs/python.mjs'),
      import('shiki/langs/typescript.mjs'),
    ]).then(([core, engine, light, dark, cpp, py, ts]) =>
      core.createHighlighterCore({
        themes: [light.default, dark.default],
        langs: [cpp.default, py.default, ts.default],
        engine: engine.createJavaScriptRegexEngine(),
      }) as Promise<ShikiHighlighter>
    )
  }
  return shikiReadyPromise
}

async function refreshTokens() {
  const snippet = activeSnippet.value
  if (!snippet || snippet.language === 'pseudocode') {
    highlightedLines.value = null
    return
  }
  try {
    const hl = await getHighlighter()
    const shikiTheme = props.theme === 'dark' ? 'github-dark' : 'github-light'
    const res = hl.codeToTokens(snippet.code, {
      lang: snippet.language,
      theme: shikiTheme,
    })
    highlightedLines.value = res.tokens
  } catch {
    highlightedLines.value = null
  }
}

onMounted(() => {
  refreshTokens()
})

watch([activeSnippet, () => props.theme], () => {
  refreshTokens()
})

function selectLanguage(lang: CodeLanguage) {
  internalLang.value = lang
  emit('update:modelValue', lang)
}
</script>

<template>
  <section class="af-code-panel" aria-label="Algorithm source code">
    <header class="af-code-header">
      <div class="af-lang-tabs" role="tablist">
        <button
          v-for="snippet in doc.sources"
          :key="snippet.language"
          type="button"
          role="tab"
          class="af-lang-tab"
          :class="{ active: activeSnippet?.language === snippet.language }"
          :aria-selected="activeSnippet?.language === snippet.language"
          @click="selectLanguage(snippet.language)"
        >
          {{ snippet.label }}
        </button>
      </div>
      <span class="af-complexity af-tabular" :title="`Space: ${doc.meta.complexity.space}`">
        {{ doc.meta.complexity.time }}
      </span>
    </header>

    <div class="af-code-body">
      <div
        v-for="(line, idx) in rawLines"
        :key="`${activeSnippet?.language}-${idx}`"
        class="af-code-line"
        :class="{ active: activeLinesSet.has(idx + 1) }"
      >
        <span class="af-ln af-tabular">{{ idx + 1 }}</span>
        <span class="af-code-text">
          <template v-if="highlightedLines && highlightedLines[idx]">
            <span
              v-for="(tok, tIdx) in highlightedLines[idx]"
              :key="tIdx"
              :style="tok.color ? { color: tok.color } : undefined"
            >{{ tok.content }}</span>
          </template>
          <template v-else>{{ line || ' ' }}</template>
        </span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.af-code-panel {
  display: flex;
  flex-direction: column;
  background: var(--af-surface);
  border-bottom: 1px solid var(--af-border);
  min-width: 0;
}

.af-code-header {
  padding: 9px 14px;
  border-bottom: 1px solid var(--af-border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.af-lang-tabs {
  display: inline-flex;
  gap: 3px;
  background: var(--af-bg-well);
  padding: 2px;
  border: 1px solid var(--af-border-subtle);
  border-radius: var(--af-radius);
}

.af-lang-tab {
  border: none;
  background: transparent;
  color: var(--af-muted);
  font-family: var(--af-font-mono);
  font-size: 11px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: var(--af-radius-sm);
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.af-lang-tab:hover {
  color: var(--af-ink);
}

.af-lang-tab.active {
  background: var(--af-surface);
  color: var(--af-ink);
  outline: 1px solid var(--af-border-subtle);
}

.af-complexity {
  font-family: var(--af-font-mono);
  font-size: 10.5px;
  color: var(--af-muted);
  white-space: nowrap;
}

.af-code-body {
  background: var(--af-code-bg);
  padding: 10px 0;
  font-family: var(--af-font-mono);
  font-size: 12px;
  line-height: 1.68;
  overflow-x: auto;
}

.af-code-line {
  display: flex;
  align-items: baseline;
  padding: 0 14px 0 10px;
  border-left: 3px solid transparent;
  white-space: pre;
  transition: background-color 0.15s ease;
}

.af-code-line.active {
  background: var(--af-code-hl);
  border-left-color: var(--af-code-hl-bar);
}

.af-ln {
  width: 24px;
  color: var(--af-muted);
  opacity: 0.6;
  user-select: none;
  flex-shrink: 0;
  font-size: 11px;
}

.af-code-text {
  color: var(--af-ink);
}
</style>
