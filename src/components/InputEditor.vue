<script setup lang="ts">
import { ref, watch } from 'vue'
import type { AnyAlgorithmDefinition, Locale } from '@algoflow/core'

const props = defineProps<{
  algorithm: AnyAlgorithmDefinition
  currentInput: unknown
  locale: Locale
}>()

const emit = defineEmits<{
  apply: [nextInput: unknown]
  close: []
}>()

const numbersText = ref('')
const extraNumber = ref<number>(0)
const extraNumber2 = ref<number>(0)
const strA = ref('')
const strB = ref('')
const jsonText = ref('')
const errorMsg = ref<string | null>(null)

function isSimpleArrayAlgo(id: string): boolean {
  return id === 'quick-sort' || id === 'merge-sort' || id === 'heap-sort' || id === 'monotonic-stack'
}

function isArrayPlusOneAlgo(id: string): boolean {
  return id === 'binary-search' || id === 'sliding-window' || id === 'bst-insert' || id === 'binary-heap'
}

function isTwoStringAlgo(id: string): boolean {
  return id === 'kmp-matching' || id === 'lcs-dp'
}

function syncFromProps() {
  errorMsg.value = null
  const id = props.algorithm.meta.id
  const inp = props.currentInput as Record<string, unknown>

  if (isSimpleArrayAlgo(id)) {
    numbersText.value = ((inp.values as number[]) ?? []).join(', ')
  } else if (id === 'binary-search') {
    numbersText.value = ((inp.values as number[]) ?? []).join(', ')
    extraNumber.value = Number(inp.target ?? 0)
  } else if (id === 'sliding-window') {
    numbersText.value = ((inp.values as number[]) ?? []).join(', ')
    extraNumber.value = Number(inp.limit ?? 10)
  } else if (id === 'bst-insert') {
    numbersText.value = ((inp.initial as number[]) ?? []).join(', ')
    extraNumber.value = Number(inp.insertValue ?? 0)
  } else if (id === 'binary-heap') {
    numbersText.value = ((inp.values as number[]) ?? []).join(', ')
    extraNumber.value = Number(inp.pushValue ?? 0)
  } else if (id === 'segment-tree') {
    numbersText.value = ((inp.values as number[]) ?? []).join(', ')
    extraNumber.value = Number(inp.queryL ?? 0)
    extraNumber2.value = Number(inp.queryR ?? 0)
  } else if (id === 'kmp-matching') {
    strA.value = String(inp.text ?? '')
    strB.value = String(inp.pattern ?? '')
  } else if (id === 'lcs-dp') {
    strA.value = String(inp.a ?? '')
    strB.value = String(inp.b ?? '')
  } else {
    jsonText.value = JSON.stringify(props.currentInput, null, 2)
  }
}

watch(() => [props.algorithm.meta.id, props.currentInput], syncFromProps, { immediate: true })

function parseNumberList(raw: string): number[] | null {
  const parts = raw
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
  if (parts.length === 0) return null
  const nums = parts.map(Number)
  if (nums.some((n) => !Number.isFinite(n))) return null
  return nums
}

function randomizeArray() {
  const id = props.algorithm.meta.id
  const count = id === 'segment-tree' ? 6 : 7
  const maxVal = id === 'sliding-window' ? 8 : 75
  const rand = Array.from({ length: count }, () => Math.floor(Math.random() * maxVal) + 2)
  if (id === 'binary-search') {
    rand.sort((a, b) => a - b)
    extraNumber.value = rand[Math.floor(Math.random() * rand.length)]
  } else if (id === 'segment-tree') {
    extraNumber.value = 1
    extraNumber2.value = count - 2
  }
  numbersText.value = rand.join(', ')
}

function submit() {
  errorMsg.value = null
  const id = props.algorithm.meta.id
  let candidate: unknown

  if (isSimpleArrayAlgo(id)) {
    const nums = parseNumberList(numbersText.value)
    if (!nums) {
      errorMsg.value = props.locale === 'zh' ? '请输入以逗号或空格分隔的数字。' : 'Enter numbers separated by commas or spaces.'
      return
    }
    candidate = { values: nums }
  } else if (id === 'binary-search') {
    const nums = parseNumberList(numbersText.value)
    if (!nums) {
      errorMsg.value = props.locale === 'zh' ? '请输入有效数字序列。' : 'Enter a valid number sequence.'
      return
    }
    candidate = { values: nums, target: Number(extraNumber.value) }
  } else if (id === 'sliding-window') {
    const nums = parseNumberList(numbersText.value)
    if (!nums) {
      errorMsg.value = props.locale === 'zh' ? '请输入正整数序列。' : 'Enter positive numbers.'
      return
    }
    candidate = { values: nums, limit: Number(extraNumber.value) }
  } else if (id === 'bst-insert') {
    const nums = parseNumberList(numbersText.value)
    if (!nums) {
      errorMsg.value = props.locale === 'zh' ? '请输入有效初始键值。' : 'Enter valid initial BST keys.'
      return
    }
    candidate = { initial: nums, insertValue: Number(extraNumber.value) }
  } else if (id === 'binary-heap') {
    const nums = parseNumberList(numbersText.value)
    if (!nums) {
      errorMsg.value = props.locale === 'zh' ? '请输入有效堆元素。' : 'Enter valid heap elements.'
      return
    }
    candidate = { values: nums, pushValue: Number(extraNumber.value) }
  } else if (id === 'segment-tree') {
    const nums = parseNumberList(numbersText.value)
    if (!nums) {
      errorMsg.value = props.locale === 'zh' ? '请输入有效数组元素。' : 'Enter valid array values.'
      return
    }
    candidate = { values: nums, queryL: Number(extraNumber.value), queryR: Number(extraNumber2.value) }
  } else if (id === 'kmp-matching') {
    candidate = { text: strA.value.trim().toUpperCase(), pattern: strB.value.trim().toUpperCase() }
  } else if (id === 'lcs-dp') {
    candidate = { a: strA.value.trim().toUpperCase(), b: strB.value.trim().toUpperCase() }
  } else {
    try {
      candidate = JSON.parse(jsonText.value)
    } catch (e) {
      errorMsg.value = (e as Error).message
      return
    }
  }

  const validator = props.algorithm.validateInput as ((input: unknown) => string | null) | undefined
  if (validator) {
    const err = validator(candidate)
    if (err) {
      errorMsg.value = err
      return
    }
  }

  emit('apply', candidate)
}

function extraLabel(): string {
  const id = props.algorithm.meta.id
  if (id === 'binary-search') return props.locale === 'zh' ? '查找目标 target' : 'Target value'
  if (id === 'sliding-window') return props.locale === 'zh' ? '窗口上限 K' : 'Budget K'
  if (id === 'bst-insert') return props.locale === 'zh' ? '待插入键值' : 'Key to insert'
  return props.locale === 'zh' ? '待入堆数值' : 'Value to push'
}
</script>

<template>
  <div class="af-editor-bar">
    <div class="af-editor-fields">
      <template
        v-if="
          isSimpleArrayAlgo(algorithm.meta.id) ||
          isArrayPlusOneAlgo(algorithm.meta.id) ||
          algorithm.meta.id === 'segment-tree'
        "
      >
        <label class="af-field af-field-grow">
          <span>{{ locale === 'zh' ? '输入序列（逗号或空格分隔）' : 'Values (comma or space separated)' }}</span>
          <input v-model="numbersText" type="text" class="af-input af-tabular" @keydown.enter="submit" />
        </label>
        <label v-if="isArrayPlusOneAlgo(algorithm.meta.id)" class="af-field af-field-num">
          <span>{{ extraLabel() }}</span>
          <input v-model.number="extraNumber" type="number" class="af-input af-tabular" @keydown.enter="submit" />
        </label>
        <template v-if="algorithm.meta.id === 'segment-tree'">
          <label class="af-field af-field-sm">
            <span>ql</span>
            <input v-model.number="extraNumber" type="number" class="af-input af-tabular" @keydown.enter="submit" />
          </label>
          <label class="af-field af-field-sm">
            <span>qr</span>
            <input v-model.number="extraNumber2" type="number" class="af-input af-tabular" @keydown.enter="submit" />
          </label>
        </template>
        <button type="button" class="af-ebtn" @click="randomizeArray">
          {{ locale === 'zh' ? '随机生成' : 'Random' }}
        </button>
      </template>

      <template v-else-if="isTwoStringAlgo(algorithm.meta.id)">
        <label class="af-field af-field-grow">
          <span>{{ algorithm.meta.id === 'kmp-matching' ? (locale === 'zh' ? '文本串 T' : 'Text T') : (locale === 'zh' ? '字符串 A' : 'String A') }}</span>
          <input v-model="strA" type="text" class="af-input af-tabular" @keydown.enter="submit" />
        </label>
        <label class="af-field af-field-grow">
          <span>{{ algorithm.meta.id === 'kmp-matching' ? (locale === 'zh' ? '模式串 P' : 'Pattern P') : (locale === 'zh' ? '字符串 B' : 'String B') }}</span>
          <input v-model="strB" type="text" class="af-input af-tabular" @keydown.enter="submit" />
        </label>
      </template>

      <template v-else>
        <label class="af-field af-field-grow">
          <span>{{ locale === 'zh' ? '结构化 JSON 输入（图 / 背包参数）' : 'Structured JSON Input (Graph / Knapsack)' }}</span>
          <textarea v-model="jsonText" rows="4" class="af-textarea af-tabular" />
        </label>
      </template>

      <div class="af-editor-actions">
        <button type="button" class="af-ebtn af-ebtn-primary" @click="submit">
          {{ locale === 'zh' ? '重新运行' : 'Run Trace' }}
        </button>
        <button type="button" class="af-ebtn" @click="emit('close')">
          {{ locale === 'zh' ? '收起' : 'Close' }}
        </button>
      </div>
    </div>

    <div v-if="errorMsg" class="af-editor-error">
      {{ errorMsg }}
    </div>
  </div>
</template>

<style scoped>
.af-editor-bar {
  background: var(--af-surface-2);
  border-bottom: 1px solid var(--af-border);
  padding: 12px 18px;
}

.af-editor-fields {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 10px;
}

.af-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.af-field span {
  font-family: var(--af-font-mono);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--af-muted);
}

.af-field-grow {
  flex: 1;
  min-width: 200px;
}

.af-field-num {
  width: 130px;
}

.af-field-sm {
  width: 82px;
}

.af-input,
.af-textarea {
  font-family: var(--af-font-mono);
  font-size: 12.5px;
  padding: 6px 10px;
  border: 1px solid var(--af-border);
  border-radius: var(--af-radius);
  background: var(--af-surface);
  color: var(--af-ink);
}

.af-input:focus,
.af-textarea:focus {
  outline: 1.5px solid var(--af-active);
  border-color: var(--af-active);
}

.af-editor-actions {
  display: flex;
  gap: 6px;
}

.af-ebtn {
  font-family: var(--af-font-mono);
  font-size: 11.5px;
  font-weight: 600;
  padding: 7px 12px;
  border-radius: var(--af-radius);
  border: 1px solid var(--af-border);
  background: var(--af-surface);
  color: var(--af-ink);
  cursor: pointer;
}

.af-ebtn:hover {
  border-color: var(--af-active);
  color: var(--af-active);
}

.af-ebtn-primary {
  background: var(--af-active);
  border-color: var(--af-active);
  color: var(--af-on-accent);
}

.af-ebtn-primary:hover {
  color: var(--af-on-accent);
  opacity: 0.92;
}

.af-editor-error {
  margin-top: 8px;
  font-family: var(--af-font-mono);
  font-size: 11.5px;
  color: var(--af-mutate);
}
</style>
