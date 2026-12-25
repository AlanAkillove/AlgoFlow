import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Ajv from 'ajv'
import addFormats from 'ajv-formats'
import schema from './animation.json'

const ajv = new Ajv({ allErrors: true })
addFormats(ajv)
const validate = ajv.compile(schema)

const here = path.dirname(fileURLToPath(import.meta.url))
const examplesDir = path.resolve(here, '../../../../slides/examples')
const fixturesDir = path.resolve(here, '../../tests/fixtures')

describe('Example animation files', () => {
  const exampleFiles = fs.readdirSync(examplesDir).filter((file) => file.endsWith('.json'))

  it('ships example JSON files', () => {
    expect(exampleFiles.length).toBeGreaterThan(0)
  })

  it.each(exampleFiles)('slides/examples/%s conforms to the animation schema', (file) => {
    const data = JSON.parse(fs.readFileSync(path.join(examplesDir, file), 'utf-8'))
    const valid = validate(data)
    if (!valid) console.error(validate.errors)
    expect(valid).toBe(true)
  })

  it('packages/cli/tests/fixtures/test-bubble.json conforms to the animation schema', () => {
    const data = JSON.parse(fs.readFileSync(path.join(fixturesDir, 'test-bubble.json'), 'utf-8'))
    const valid = validate(data)
    if (!valid) console.error(validate.errors)
    expect(valid).toBe(true)
  })
})
