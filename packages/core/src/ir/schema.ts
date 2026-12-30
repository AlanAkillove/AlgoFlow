/**
 * JSON Schema Draft-07 specification for AlgoFlow Trace IR v2.
 * Can be used directly with Ajv in CLI/tests or exported for external tools.
 */

const DISPLAY_TEXT_SCHEMA = {
  oneOf: [
    { type: 'string' },
    {
      type: 'object',
      required: ['en', 'zh'],
      additionalProperties: false,
      properties: {
        en: { type: 'string' },
        zh: { type: 'string' },
      },
    },
  ],
} as const

const SEMANTIC_TONE_SCHEMA = {
  type: 'string',
  enum: ['default', 'active', 'compare', 'mutate', 'done', 'aux', 'muted'],
} as const

const SCALAR_VALUE_SCHEMA = {
  oneOf: [{ type: 'number' }, { type: 'string' }],
} as const

export const TRACE_V2_SCHEMA = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  title: 'AlgoFlow Trace IR v2',
  description: 'Identity-keyed immutable frame snapshot schema for AlgoFlow v2',
  type: 'object',
  required: ['version', 'meta', 'sources', 'frames'],
  additionalProperties: false,
  properties: {
    version: { type: 'string', const: '2.0' },
    inputSummary: { type: 'string' },
    meta: {
      type: 'object',
      required: ['id', 'title', 'category', 'complexity', 'tags'],
      additionalProperties: false,
      properties: {
        id: { type: 'string', minLength: 1 },
        title: DISPLAY_TEXT_SCHEMA,
        subtitle: DISPLAY_TEXT_SCHEMA,
        category: {
          type: 'string',
          enum: ['sorting', 'linear', 'tree', 'graph', 'dp', 'custom'],
        },
        difficulty: {
          type: 'string',
          enum: ['intro', 'classic', 'acm'],
        },
        complexity: {
          type: 'object',
          required: ['time', 'space'],
          additionalProperties: false,
          properties: {
            time: { type: 'string' },
            space: { type: 'string' },
          },
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
        },
        summary: DISPLAY_TEXT_SCHEMA,
      },
    },
    sources: {
      type: 'array',
      items: {
        type: 'object',
        required: ['language', 'label', 'code'],
        additionalProperties: false,
        properties: {
          language: {
            type: 'string',
            enum: ['cpp', 'python', 'typescript', 'pseudocode'],
          },
          label: { type: 'string' },
          code: { type: 'string' },
          lineMap: {
            type: 'object',
            additionalProperties: {
              type: 'array',
              items: { type: 'integer', minimum: 1 },
            },
          },
        },
      },
    },
    frames: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['index', 'callout', 'views'],
        additionalProperties: false,
        properties: {
          index: { type: 'integer', minimum: 0 },
          stepLine: { type: 'integer', minimum: 1 },
          activeLines: {
            type: 'array',
            items: { type: 'integer', minimum: 1 },
          },
          callout: {
            type: 'object',
            required: ['message'],
            additionalProperties: false,
            properties: {
              badge: { type: 'string' },
              message: DISPLAY_TEXT_SCHEMA,
              tone: SEMANTIC_TONE_SCHEMA,
            },
          },
          variables: {
            type: 'array',
            items: {
              type: 'object',
              required: ['name', 'value'],
              additionalProperties: false,
              properties: {
                name: { type: 'string' },
                value: { type: 'string' },
                changed: { type: 'boolean' },
              },
            },
          },
          callStack: {
            type: 'array',
            items: {
              type: 'object',
              required: ['fn', 'args', 'depth'],
              additionalProperties: false,
              properties: {
                fn: { type: 'string' },
                args: { type: 'string' },
                depth: { type: 'integer', minimum: 0 },
              },
            },
          },
          metrics: {
            type: 'object',
            additionalProperties: { type: 'number' },
          },
          motion: {
            type: 'object',
            required: ['kind'],
            additionalProperties: false,
            properties: {
              kind: {
                type: 'string',
                enum: ['instant', 'glide', 'swap-arc', 'pulse', 'relax-edge'],
              },
              durationMs: { type: 'number', minimum: 0 },
            },
          },
          views: {
            type: 'array',
            minItems: 1,
            items: {
              oneOf: [
                {
                  type: 'object',
                  required: ['id', 'kind', 'mode', 'items'],
                  additionalProperties: false,
                  properties: {
                    id: { type: 'string', minLength: 1 },
                    title: DISPLAY_TEXT_SCHEMA,
                    kind: { type: 'string', const: 'array' },
                    mode: { type: 'string', enum: ['bars', 'cells'] },
                    items: {
                      type: 'array',
                      items: {
                        type: 'object',
                        required: ['uid', 'value'],
                        additionalProperties: false,
                        properties: {
                          uid: { type: 'string', minLength: 1 },
                          value: SCALAR_VALUE_SCHEMA,
                          tone: SEMANTIC_TONE_SCHEMA,
                          subLabel: { type: 'string' },
                        },
                      },
                    },
                    pointers: {
                      type: 'array',
                      items: {
                        type: 'object',
                        required: ['id', 'label', 'index'],
                        additionalProperties: false,
                        properties: {
                          id: { type: 'string', minLength: 1 },
                          label: { type: 'string' },
                          index: { type: 'integer', minimum: 0 },
                          position: { type: 'string', enum: ['top', 'bottom'] },
                          tone: SEMANTIC_TONE_SCHEMA,
                        },
                      },
                    },
                    ranges: {
                      type: 'array',
                      items: {
                        type: 'object',
                        required: ['id', 'from', 'to'],
                        additionalProperties: false,
                        properties: {
                          id: { type: 'string', minLength: 1 },
                          from: { type: 'integer', minimum: 0 },
                          to: { type: 'integer', minimum: 0 },
                          label: { type: 'string' },
                          tone: SEMANTIC_TONE_SCHEMA,
                        },
                      },
                    },
                  },
                },
                {
                  type: 'object',
                  required: ['id', 'kind', 'items'],
                  additionalProperties: false,
                  properties: {
                    id: { type: 'string', minLength: 1 },
                    title: DISPLAY_TEXT_SCHEMA,
                    kind: {
                      type: 'string',
                      enum: ['stack', 'queue', 'priority-queue'],
                    },
                    capacity: { type: 'integer', minimum: 1 },
                    items: {
                      type: 'array',
                      items: {
                        type: 'object',
                        required: ['uid', 'value'],
                        additionalProperties: false,
                        properties: {
                          uid: { type: 'string', minLength: 1 },
                          value: SCALAR_VALUE_SCHEMA,
                          subtitle: { type: 'string' },
                          priority: { type: 'number' },
                          tone: SEMANTIC_TONE_SCHEMA,
                        },
                      },
                    },
                  },
                },
                {
                  type: 'object',
                  required: ['id', 'kind', 'nodes'],
                  additionalProperties: false,
                  properties: {
                    id: { type: 'string', minLength: 1 },
                    title: DISPLAY_TEXT_SCHEMA,
                    kind: { type: 'string', enum: ['tree', 'bst', 'heap'] },
                    nodes: {
                      type: 'array',
                      items: {
                        type: 'object',
                        required: ['uid', 'parentUid', 'value'],
                        additionalProperties: false,
                        properties: {
                          uid: { type: 'string', minLength: 1 },
                          parentUid: {
                            oneOf: [{ type: 'string', minLength: 1 }, { type: 'null' }],
                          },
                          slot: { type: 'string', enum: ['left', 'right'] },
                          value: SCALAR_VALUE_SCHEMA,
                          badge: { type: 'string' },
                          tone: SEMANTIC_TONE_SCHEMA,
                        },
                      },
                    },
                    activeEdges: {
                      type: 'array',
                      items: {
                        type: 'object',
                        required: ['from', 'to'],
                        additionalProperties: false,
                        properties: {
                          from: { type: 'string', minLength: 1 },
                          to: { type: 'string', minLength: 1 },
                          tone: SEMANTIC_TONE_SCHEMA,
                        },
                      },
                    },
                  },
                },
                {
                  type: 'object',
                  required: ['id', 'kind', 'directed', 'weighted', 'layoutHint', 'nodes', 'edges'],
                  additionalProperties: false,
                  properties: {
                    id: { type: 'string', minLength: 1 },
                    title: DISPLAY_TEXT_SCHEMA,
                    kind: { type: 'string', const: 'graph' },
                    directed: { type: 'boolean' },
                    weighted: { type: 'boolean' },
                    layoutHint: {
                      type: 'string',
                      enum: ['preset', 'circular', 'layered', 'seeded-force'],
                    },
                    seed: { type: 'number' },
                    nodes: {
                      type: 'array',
                      items: {
                        type: 'object',
                        required: ['uid', 'label'],
                        additionalProperties: false,
                        properties: {
                          uid: { type: 'string', minLength: 1 },
                          label: { type: 'string' },
                          x: { type: 'number' },
                          y: { type: 'number' },
                          badge: { type: 'string' },
                          tone: SEMANTIC_TONE_SCHEMA,
                        },
                      },
                    },
                    edges: {
                      type: 'array',
                      items: {
                        type: 'object',
                        required: ['uid', 'from', 'to'],
                        additionalProperties: false,
                        properties: {
                          uid: { type: 'string', minLength: 1 },
                          from: { type: 'string', minLength: 1 },
                          to: { type: 'string', minLength: 1 },
                          weight: SCALAR_VALUE_SCHEMA,
                          tone: SEMANTIC_TONE_SCHEMA,
                          curved: { type: 'boolean' },
                        },
                      },
                    },
                  },
                },
                {
                  type: 'object',
                  required: ['id', 'kind', 'cells'],
                  additionalProperties: false,
                  properties: {
                    id: { type: 'string', minLength: 1 },
                    title: DISPLAY_TEXT_SCHEMA,
                    kind: { type: 'string', const: 'matrix' },
                    rowHeaders: { type: 'array', items: { type: 'string' } },
                    colHeaders: { type: 'array', items: { type: 'string' } },
                    cells: {
                      type: 'array',
                      items: {
                        type: 'array',
                        items: {
                          type: 'object',
                          required: ['uid', 'value'],
                          additionalProperties: false,
                          properties: {
                            uid: { type: 'string', minLength: 1 },
                            value: SCALAR_VALUE_SCHEMA,
                            tone: SEMANTIC_TONE_SCHEMA,
                          },
                        },
                      },
                    },
                    transitions: {
                      type: 'array',
                      items: {
                        type: 'object',
                        required: ['from', 'to'],
                        additionalProperties: false,
                        properties: {
                          from: {
                            type: 'array',
                            minItems: 2,
                            maxItems: 2,
                            items: { type: 'integer', minimum: 0 },
                          },
                          to: {
                            type: 'array',
                            minItems: 2,
                            maxItems: 2,
                            items: { type: 'integer', minimum: 0 },
                          },
                          label: { type: 'string' },
                          tone: SEMANTIC_TONE_SCHEMA,
                        },
                      },
                    },
                  },
                },
              ],
            },
          },
        },
      },
    },
  },
} as const
