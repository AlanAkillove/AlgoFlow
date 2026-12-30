<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: number
  }>(),
  { size: 28 }
)
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-label="AlgoFlow brand emblem"
  >
    <!-- Monograph Plate Frame -->
    <rect
      x="2"
      y="2"
      width="28"
      height="28"
      rx="2"
      fill="var(--af-surface-2)"
      stroke="var(--af-border-strong)"
      stroke-width="1.5"
    />
    <!-- Corner micro-ticks -->
    <path d="M5 8V5H8M24 5H27V8M5 24V27H8M24 27H27V24" stroke="var(--af-muted)" stroke-width="0.9" opacity="0.55" />
    <!-- Parabolic Swap Arc -->
    <path
      d="M9 21.5 C9 12.2, 23 12.2, 23 21.5"
      stroke="var(--af-mutate)"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-dasharray="2.2 2.6"
    />
    <!-- Flow Graph Chevron -->
    <path
      d="M9 10.5 L16 21.5 L23 10.5"
      stroke="var(--af-active)"
      stroke-width="1.9"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <!-- Graph Vertices -->
    <circle cx="9" cy="10.5" r="2.6" fill="var(--af-surface)" stroke="var(--af-active)" stroke-width="1.8" />
    <circle cx="16" cy="21.5" r="2.9" fill="var(--af-mutate)" />
    <circle cx="23" cy="10.5" r="2.6" fill="var(--af-surface)" stroke="var(--af-active)" stroke-width="1.8" />
  </svg>
</template>
