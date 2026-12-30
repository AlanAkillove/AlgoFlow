<script setup lang="ts">
export type AlgoIconName =
  | 'play'
  | 'pause'
  | 'step-back'
  | 'step-forward'
  | 'reset'
  | 'sun'
  | 'moon'
  | 'export'
  | 'copy'
  | 'check'
  | 'sliders'
  | 'globe'
  | 'code'
  | 'cat-sorting'
  | 'cat-linear'
  | 'cat-tree'
  | 'cat-graph'
  | 'cat-dp'

withDefaults(
  defineProps<{
    name: AlgoIconName
    size?: number
  }>(),
  { size: 15 }
)
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <template v-if="name === 'play'">
      <path d="M5 3.3L12.8 8 5 12.7Z" fill="currentColor" stroke="none" />
    </template>
    <template v-else-if="name === 'pause'">
      <rect x="4" y="3.2" width="2.8" height="9.6" rx="0.6" fill="currentColor" stroke="none" />
      <rect x="9.2" y="3.2" width="2.8" height="9.6" rx="0.6" fill="currentColor" stroke="none" />
    </template>
    <template v-else-if="name === 'step-back'">
      <path d="M11.5 3.5L6.5 8l5 4.5" />
      <path d="M4.5 3.8v8.4" />
    </template>
    <template v-else-if="name === 'step-forward'">
      <path d="M4.5 3.5L9.5 8l-5 4.5" />
      <path d="M11.5 3.8v8.4" />
    </template>
    <template v-else-if="name === 'reset'">
      <path d="M3 8a5 5 0 1 0 1.4-3.5L3 6" />
      <path d="M3 2.8V6h3.2" />
    </template>
    <template v-else-if="name === 'sun'">
      <circle cx="8" cy="8" r="2.8" />
      <path d="M8 1.8v1.4M8 12.8v1.4M1.8 8h1.4M12.8 8h1.4M3.6 3.6l1 1M11.4 11.4l1 1M12.4 3.6l-1 1M4.6 11.4l-1 1" />
    </template>
    <template v-else-if="name === 'moon'">
      <path d="M12.8 9.6A5.2 5.2 0 0 1 6.4 3.2a5.2 5.2 0 1 0 6.4 6.4Z" />
    </template>
    <template v-else-if="name === 'export'">
      <path d="M8 2.5v7.5M5.2 5.2L8 2.5l2.8 2.7" />
      <path d="M2.8 10.5v2.2a1 1 0 0 0 1 1h8.4a1 1 0 0 0 1-1v-2.2" />
    </template>
    <template v-else-if="name === 'copy'">
      <rect x="5.2" y="5.2" width="8" height="8" rx="1" />
      <path d="M3.2 10.5V3.8a1 1 0 0 1 1-1h6.7" />
    </template>
    <template v-else-if="name === 'check'">
      <path d="M3.2 8.4L6.4 11.6L13 4.6" />
    </template>
    <template v-else-if="name === 'sliders'">
      <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />
      <circle cx="5.5" cy="4.5" r="1.4" fill="var(--af-surface)" />
      <circle cx="10.5" cy="8" r="1.4" fill="var(--af-surface)" />
      <circle cx="7" cy="11.5" r="1.4" fill="var(--af-surface)" />
    </template>
    <template v-else-if="name === 'globe'">
      <circle cx="8" cy="8" r="5.6" />
      <path d="M2.6 8h10.8M8 2.4c1.7 1.6 2.5 3.5 2.5 5.6s-.8 4-2.5 5.6C6.3 12 5.5 10.1 5.5 8S6.3 4 8 2.4Z" />
    </template>
    <template v-else-if="name === 'code'">
      <path d="M5.5 4.5L2.2 8l3.3 3.5M10.5 4.5L13.8 8l-3.3 3.5M9 3.2L7 12.8" />
    </template>
    <!-- Bespoke Category Geometric Emblems -->
    <template v-else-if="name === 'cat-sorting'">
      <path d="M2.5 13h11" />
      <rect x="3.2" y="8" width="2.2" height="5" />
      <rect x="6.9" y="5.2" width="2.2" height="7.8" />
      <rect x="10.6" y="3" width="2.2" height="10" />
    </template>
    <template v-else-if="name === 'cat-linear'">
      <rect x="2.5" y="5.5" width="3.5" height="5" />
      <rect x="6.2" y="5.5" width="3.5" height="5" />
      <rect x="10" y="5.5" width="3.5" height="5" />
      <path d="M8 2.5v2.2" />
    </template>
    <template v-else-if="name === 'cat-tree'">
      <circle cx="8" cy="3.5" r="1.6" />
      <circle cx="4.2" cy="11.5" r="1.6" />
      <circle cx="11.8" cy="11.5" r="1.6" />
      <path d="M7.1 4.9L5 10M8.9 4.9L11 10" />
    </template>
    <template v-else-if="name === 'cat-graph'">
      <circle cx="3.8" cy="4.2" r="1.6" />
      <circle cx="12.2" cy="4.2" r="1.6" />
      <circle cx="8" cy="12" r="1.6" />
      <path d="M5.4 4.2h5.2M4.7 5.6l2.5 4.9M11.3 5.6l-2.5 4.9" />
    </template>
    <template v-else-if="name === 'cat-dp'">
      <rect x="2.5" y="2.5" width="11" height="11" />
      <path d="M2.5 6.2h11M2.5 9.8h11M6.2 2.5v11M9.8 2.5v11" />
    </template>
  </svg>
</template>
