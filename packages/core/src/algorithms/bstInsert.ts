import type { AlgorithmDefinition, SourceSnippet, TraceDocument, TraceMeta } from '../ir/types'
import { createTracer } from '../tracer/Tracer'

export interface BSTInsertInput {
  initial: number[]
  insertValue: number
}

const META: TraceMeta = {
  id: 'bst-insert',
  title: { en: 'BST Search & Insert', zh: '二叉搜索树查找与插入' },
  subtitle: { en: 'Explicit binary slots with ∅ null-slot markers', zh: '显式左右槽位与 ∅ 空指针落点演示' },
  category: 'tree',
  difficulty: 'classic',
  complexity: { time: 'O(h) · avg O(log n)', space: 'O(1) iter' },
  tags: ['bst', 'tree', 'binary-search'],
  summary: {
    en: 'Walks down a Binary Search Tree comparing keys left (<) vs. right (>) until landing cleanly into an empty leaf slot.',
    zh: '沿二叉搜索树逐层比较键值（小向左、大向右），直至落入目标空槽位完成插入。',
  },
}

const SOURCES: SourceSnippet[] = [
  {
    language: 'cpp',
    label: 'C++',
    code: `Node* insertBST(Node* root, int key) {
  if (!root) return new Node(key);
  Node* cur = root;
  while (true) {
    if (key < cur->val) {
      if (!cur->left) { cur->left = new Node(key); break; }
      cur = cur->left;
    } else if (key > cur->val) {
      if (!cur->right) { cur->right = new Node(key); break; }
      cur = cur->right;
    } else break; // duplicate
  }
  return root;
}`,
    lineMap: {
      1: [3],
      2: [5, 7],
      3: [6],
      4: [8, 10],
      5: [9],
      6: [11, 13],
    },
  },
  {
    language: 'python',
    label: 'Python',
    code: `def insert_bst(root: Node | None, key: int) -> Node:
    if root is None:
        return Node(key)
    cur = root
    while True:
        if key < cur.val:
            if cur.left is None:
                cur.left = Node(key); break
            cur = cur.left
        elif key > cur.val:
            if cur.right is None:
                cur.right = Node(key); break
            cur = cur.right
        else:
            break
    return root`,
    lineMap: {
      1: [4],
      2: [6, 9],
      3: [7, 8],
      4: [10, 13],
      5: [11, 12],
      6: [15, 16],
    },
  },
  {
    language: 'typescript',
    label: 'TypeScript',
    code: `function insertBST(root: BSTNode | null, key: number): BSTNode {
  if (!root) return { val: key, left: null, right: null }
  let cur = root
  while (true) {
    if (key < cur.val) {
      if (!cur.left) { cur.left = { val: key, left: null, right: null }; break }
      cur = cur.left
    } else if (key > cur.val) {
      if (!cur.right) { cur.right = { val: key, left: null, right: null }; break }
      cur = cur.right
    } else break
  }
  return root
}`,
    lineMap: {
      1: [3],
      2: [5, 7],
      3: [6],
      4: [8, 10],
      5: [9],
      6: [11, 13],
    },
  },
]

interface InternalBSTNode {
  uid: string
  val: number
  parentUid: string | null
  slot?: 'left' | 'right'
  left: InternalBSTNode | null
  right: InternalBSTNode | null
}

export function runBSTInsert(input: BSTInsertInput): TraceDocument {
  const { initial, insertValue } = input
  const tracer = createTracer({
    meta: META,
    sources: SOURCES,
    inputSummary: `tree=[${initial.join(', ')}] · insert(${insertValue})`,
  })

  const treeView = tracer.tree('bst', 'bst', {
    title: { en: 'Binary Search Tree', zh: '二叉搜索树 (BST)' },
  })

  let uidCounter = 0
  let root: InternalBSTNode | null = null

  const insertQuiet = (val: number) => {
    if (!root) {
      root = { uid: `n-${uidCounter++}`, val, parentUid: null, left: null, right: null }
      treeView.setNode({ uid: root.uid, parentUid: null, value: val })
      return
    }
    let cur: InternalBSTNode | null = root
    while (cur !== null) {
      if (val < cur.val) {
        if (!cur.left) {
          const node: InternalBSTNode = {
            uid: `n-${uidCounter++}`,
            val,
            parentUid: cur.uid,
            slot: 'left',
            left: null,
            right: null,
          }
          cur.left = node
          treeView.setNode({ uid: node.uid, parentUid: cur.uid, slot: 'left', value: val })
          return
        }
        cur = cur.left
      } else if (val > cur.val) {
        if (!cur.right) {
          const node: InternalBSTNode = {
            uid: `n-${uidCounter++}`,
            val,
            parentUid: cur.uid,
            slot: 'right',
            left: null,
            right: null,
          }
          cur.right = node
          treeView.setNode({ uid: node.uid, parentUid: cur.uid, slot: 'right', value: val })
          return
        }
        cur = cur.right
      } else {
        return
      }
    }
  }

  for (const v of initial) insertQuiet(v)

  tracer.setMetric('comparisons', 0)
  tracer.setMetric('depth', 0)

  const rootNode = root as InternalBSTNode | null
  if (!rootNode) {
    const newNodeUid = `n-${uidCounter++}`
    treeView.setNode({ uid: newNodeUid, parentUid: null, value: insertValue, tone: 'mutate' })
    tracer.snapshot({
      stepLine: 1,
      callout: {
        badge: 'INSERT ROOT',
        message: { en: `Tree empty; insert ${insertValue} as root.`, zh: `树为空，插入 ${insertValue} 作为根节点。` },
        tone: 'mutate',
      },
      variables: { key: insertValue },
    })
    return tracer.build()
  }

  tracer.snapshot({
    stepLine: 1,
    callout: {
      badge: 'START',
      message: {
        en: `Begin at root ${rootNode.val} to insert key = ${insertValue}.`,
        zh: `从根节点 ${rootNode.val} 出发，准备插入键值 ${insertValue}。`,
      },
      tone: 'active',
    },
    variables: { key: insertValue, cur: rootNode.val },
    motion: { kind: 'instant', durationMs: 0 },
  })

  let cur: InternalBSTNode | null = rootNode
  const pathEdges: Array<{ from: string; to: string; tone: 'active' | 'mutate' }> = []
  let depth = 0

  while (cur !== null) {
    tracer.incrementMetric('comparisons', 1)
    tracer.setMetric('depth', depth)
    treeView.setTone(cur.uid, 'active')
    treeView.setActiveEdges(pathEdges)

    if (insertValue < cur.val) {
      if (!cur.left) {
        const newUid = `n-${uidCounter++}`
        treeView.setNode({
          uid: newUid,
          parentUid: cur.uid,
          slot: 'left',
          value: insertValue,
          tone: 'mutate',
        })
        pathEdges.push({ from: cur.uid, to: newUid, tone: 'mutate' })
        treeView.setActiveEdges(pathEdges)
        tracer.snapshot({
          stepLine: 3,
          callout: {
            badge: 'INSERT LEFT',
            message: {
              en: `${insertValue} < ${cur.val} and left slot is ∅: attach ${insertValue} as left child of ${cur.val}.`,
              zh: `${insertValue} < ${cur.val} 且左槽位为空 ∅：将 ${insertValue} 挂载为 ${cur.val} 的左子节点。`,
            },
            tone: 'mutate',
          },
          variables: { key: insertValue, parent: cur.val, slot: 'left' },
          motion: { kind: 'pulse', durationMs: 480 },
        })
        break
      }

      tracer.snapshot({
        stepLine: 2,
        callout: {
          badge: 'GO LEFT',
          message: {
            en: `${insertValue} < ${cur.val}: descend to left child ${cur.left.val}.`,
            zh: `${insertValue} < ${cur.val}：转向左子节点 ${cur.left.val}。`,
          },
          tone: 'compare',
        },
        variables: { key: insertValue, cur: cur.val, next: cur.left.val },
        motion: { kind: 'glide', durationMs: 400 },
      })
      pathEdges.push({ from: cur.uid, to: cur.left.uid, tone: 'active' })
      cur = cur.left
      depth++
    } else if (insertValue > cur.val) {
      if (!cur.right) {
        const newUid = `n-${uidCounter++}`
        treeView.setNode({
          uid: newUid,
          parentUid: cur.uid,
          slot: 'right',
          value: insertValue,
          tone: 'mutate',
        })
        pathEdges.push({ from: cur.uid, to: newUid, tone: 'mutate' })
        treeView.setActiveEdges(pathEdges)
        tracer.snapshot({
          stepLine: 5,
          callout: {
            badge: 'INSERT RIGHT',
            message: {
              en: `${insertValue} > ${cur.val} and right slot is ∅: attach ${insertValue} as right child of ${cur.val}.`,
              zh: `${insertValue} > ${cur.val} 且右槽位为空 ∅：将 ${insertValue} 挂载为 ${cur.val} 的右子节点。`,
            },
            tone: 'mutate',
          },
          variables: { key: insertValue, parent: cur.val, slot: 'right' },
          motion: { kind: 'pulse', durationMs: 480 },
        })
        break
      }

      tracer.snapshot({
        stepLine: 4,
        callout: {
          badge: 'GO RIGHT',
          message: {
            en: `${insertValue} > ${cur.val}: descend to right child ${cur.right.val}.`,
            zh: `${insertValue} > ${cur.val}：转向右子节点 ${cur.right.val}。`,
          },
          tone: 'compare',
        },
        variables: { key: insertValue, cur: cur.val, next: cur.right.val },
        motion: { kind: 'glide', durationMs: 400 },
      })
      pathEdges.push({ from: cur.uid, to: cur.right.uid, tone: 'active' })
      cur = cur.right
      depth++
    } else {
      treeView.setTone(cur.uid, 'done')
      tracer.snapshot({
        stepLine: 6,
        callout: {
          badge: 'EXISTS',
          message: {
            en: `Key ${insertValue} already exists in the BST. No insertion needed.`,
            zh: `键值 ${insertValue} 已存在于二叉搜索树中，无需重复插入。`,
          },
          tone: 'done',
        },
        variables: { key: insertValue, found: cur.val },
        motion: { kind: 'pulse', durationMs: 400 },
      })
      break
    }
  }

  return tracer.build()
}

export const bstInsertAlgorithm: AlgorithmDefinition<BSTInsertInput> = {
  meta: META,
  sources: SOURCES,
  presets: [
    {
      id: 'insert-right',
      label: { en: 'Insert 88 (Right Slot)', zh: '插入 88（显式右槽位）' },
      input: { initial: [50, 24, 72, 11], insertValue: 88 },
    },
    {
      id: 'insert-deep',
      label: { en: 'Insert 36 (Mid Subtree)', zh: '插入 36（子树深层落点）' },
      input: { initial: [50, 24, 72, 11, 40, 62, 85], insertValue: 36 },
    },
  ],
  validateInput(input) {
    if (!Array.isArray(input.initial) || input.initial.length < 1 || input.initial.length > 15) {
      return 'Provide between 1 and 15 initial BST keys.'
    }
    if (typeof input.insertValue !== 'number' || !Number.isFinite(input.insertValue)) {
      return 'Insert key must be a finite number.'
    }
    return null
  },
  run: runBSTInsert,
}
