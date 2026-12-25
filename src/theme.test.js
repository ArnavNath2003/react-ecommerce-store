import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import brand from './data/brand.json'

const sourceFolder = dirname(fileURLToPath(import.meta.url))
const stylesheet = readFileSync(join(sourceFolder, 'index.css'), 'utf8')

/** The value of a CSS custom property declared in the stylesheet's @theme block. */
function themeValue(name) {
  const match = stylesheet.match(new RegExp(`${name}:\\s*([^;]+);`))
  return match ? match[1].trim() : null
}

const kebab = (name) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

describe('the Tailwind theme', () => {
  it.each(Object.entries(brand.colors))('uses the brand colour %s (%s)', (name, hex) => {
    expect(themeValue(`--color-${kebab(name)}`)).toBe(hex.toLowerCase())
  })

  it.each(Object.entries(brand.radius))('uses the brand radius %s (%s px)', (name, pixels) => {
    expect(themeValue(`--radius-${name}`)).toBe(`${pixels}px`)
  })

  it('starts the font stack with the brand font and its fallbacks', () => {
    const fonts = themeValue('--font-sans').replaceAll("'", '')
    expect(fonts).toBe(`${brand.font.family}, ${brand.font.fallback}`)
  })

  it('defines no colours besides the brand palette', () => {
    const declared = [...stylesheet.matchAll(/--color-([a-z-]+):/g)].map(([, name]) => name)
    expect(declared.sort()).toEqual(Object.keys(brand.colors).map(kebab).sort())
    expect(stylesheet).toContain('--color-*: initial;')
  })
})
