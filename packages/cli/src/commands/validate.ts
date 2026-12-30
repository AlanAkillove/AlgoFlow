import fs from 'node:fs'
import path from 'node:path'
import Ajv from 'ajv'
import pc from 'picocolors'
import { TRACE_V2_SCHEMA, validateTraceDocument } from '@algoflow/core'

const ajv = new Ajv({ allErrors: true, strict: false })
const validateSchema = ajv.compile(TRACE_V2_SCHEMA)

export interface ValidateResult {
  valid: boolean
  errors: string[]
}

export function validateTraceJson(raw: unknown): ValidateResult {
  const errors: string[] = []
  const schemaOk = validateSchema(raw)
  if (!schemaOk && validateSchema.errors) {
    for (const err of validateSchema.errors) {
      errors.push(`[schema] ${err.instancePath || '/'}: ${err.message ?? 'invalid'}`)
    }
  }
  const semantic = validateTraceDocument(raw)
  for (const issue of semantic.issues) {
    errors.push(`[semantic] ${issue.path}: ${issue.message}`)
  }
  return { valid: errors.length === 0, errors }
}

export function validateCommand(file: string): void {
  const filePath = path.resolve(file)
  if (!fs.existsSync(filePath)) {
    console.error(pc.red(`Error: file not found: ${filePath}`))
    process.exit(1)
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'))
  } catch (err) {
    console.error(pc.red(`Invalid JSON: ${(err as Error).message}`))
    process.exit(1)
  }

  const res = validateTraceJson(parsed)
  if (!res.valid) {
    console.error(pc.red(`✗ Trace IR v2 validation failed (${res.errors.length} issue(s)):`))
    for (const msg of res.errors) {
      console.error(pc.yellow(`  ${msg}`))
    }
    process.exit(1)
  }

  const doc = parsed as { meta?: { id?: string }; frames?: unknown[] }
  console.log(
    pc.green(
      `✓ Valid Trace IR v2 (${doc.meta?.id ?? 'trace'}, ${doc.frames?.length ?? 0} frames)`
    )
  )
}
