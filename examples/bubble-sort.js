// Example AlgoFlow v2 JS Trace Script
// Run: pnpm cli trace examples/bubble-sort.js -o bubble.trace.json

algoflow.setMeta({
  id: 'custom-bubble-sort',
  title: 'Bubble Sort (Custom JS Trace)',
  category: 'sorting',
  complexity: { time: 'O(n²)', space: 'O(1)' },
})

const a = algoflow.array('main', [42, 18, 27, 11, 34], {
  title: 'Array · Bar Elevation',
  mode: 'bars',
})

algoflow.snapshot({
  line: 11,
  badge: 'INIT',
  callout: 'Initial array ready for Bubble Sort.',
  variables: { n: a.length },
  motion: { kind: 'instant', durationMs: 0 },
})

for (let i = 0; i < a.length - 1; i++) {
  for (let j = 0; j < a.length - 1 - i; j++) {
    a.setPointer('j', j, 'j', 'compare', 'top')
    if (a.compare(j, j + 1, { line: 27, variables: { i, j } }) > 0) {
      a.swap(j, j + 1, { line: 28, variables: { i, j } })
    }
  }
  a.markDone(a.length - 1 - i)
}

a.markDone(0)
a.clearTransient()
a.removePointer('j')
algoflow.snapshot({
  line: 35,
  badge: 'DONE',
  tone: 'done',
  callout: 'Sorted: [' + a.values().join(', ') + ']',
})
