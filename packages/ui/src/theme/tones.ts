import type { SemanticTone } from '@algoflow/core'

export interface ToneStyle {
  accent: string
  soft: string
  stroke: string
  text: string
}

export function getToneStyle(tone: SemanticTone = 'default'): ToneStyle {
  switch (tone) {
    case 'active':
      return {
        accent: 'var(--af-active)',
        soft: 'var(--af-active-soft)',
        stroke: 'var(--af-active)',
        text: 'var(--af-active)',
      }
    case 'compare':
      return {
        accent: 'var(--af-compare)',
        soft: 'var(--af-compare-soft)',
        stroke: 'var(--af-compare)',
        text: 'var(--af-compare)',
      }
    case 'mutate':
      return {
        accent: 'var(--af-mutate)',
        soft: 'var(--af-mutate-soft)',
        stroke: 'var(--af-mutate)',
        text: 'var(--af-mutate)',
      }
    case 'done':
      return {
        accent: 'var(--af-done)',
        soft: 'var(--af-done-soft)',
        stroke: 'var(--af-done)',
        text: 'var(--af-done)',
      }
    case 'aux':
      return {
        accent: 'var(--af-aux)',
        soft: 'var(--af-aux-soft)',
        stroke: 'var(--af-aux)',
        text: 'var(--af-aux)',
      }
    case 'muted':
      return {
        accent: 'var(--af-muted)',
        soft: 'var(--af-muted-soft)',
        stroke: 'var(--af-border-subtle)',
        text: 'var(--af-muted)',
      }
    default:
      return {
        accent: 'var(--af-bar-default)',
        soft: 'var(--af-surface-2)',
        stroke: 'var(--af-border-strong)',
        text: 'var(--af-ink)',
      }
  }
}
