/**
 * @algoflow/ui — Monograph & Cyanotype Visualization Components for AlgoFlow v2
 */

import './theme/tokens.css'

export { getToneStyle, type ToneStyle } from './theme/tones'
export { lerp, easeOutCubic, easeInOutCubic, swapArcOffset, TweenDriver } from './motion/tween'

export { computeArrayLayout } from './layouts/arrayLayout'
export { computeTreeLayout } from './layouts/treeLayout'
export { computeGraphLayout } from './layouts/graphLayout'
export { computeMatrixLayout } from './layouts/matrixLayout'

export { default as BrandMark } from './assets/BrandMark.vue'
export { default as AlgoIcons, type AlgoIconName } from './assets/AlgoIcons.vue'

export { default as ArrayRenderer } from './renderers/ArrayRenderer.vue'
export { default as LinearRenderer } from './renderers/LinearRenderer.vue'
export { default as TreeRenderer } from './renderers/TreeRenderer.vue'
export { default as GraphRenderer } from './renderers/GraphRenderer.vue'
export { default as MatrixRenderer } from './renderers/MatrixRenderer.vue'

export { default as AlgoStage } from './components/AlgoStage.vue'
export { default as CodePanel } from './components/CodePanel.vue'
export { default as InspectorPanel } from './components/InspectorPanel.vue'
export { default as TimelineBar } from './components/TimelineBar.vue'
export { default as AlgoEmbed } from './components/AlgoEmbed.vue'
