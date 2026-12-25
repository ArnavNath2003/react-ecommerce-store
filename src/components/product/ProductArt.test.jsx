import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import artwork from '../../data/art.json'
import catalogue from '../../data/catalogue.json'
import ProductArt from './ProductArt'

const snakePlant = catalogue.find((product) => product.slug === 'snake-plant')
const { colors } = snakePlant.art

function draw(art, props = {}) {
  const { container } = render(<ProductArt art={art} {...props} />)
  return container.querySelector('svg')
}

describe('ProductArt', () => {
  it('draws the background and then every shape of the kind, in order', () => {
    const svg = draw(snakePlant.art)
    const [background, ...shapes] = svg.children

    expect(svg).toHaveAttribute('viewBox', '0 0 200 200')
    expect(background.tagName).toBe('rect')
    expect(background).toHaveAttribute('width', '200')
    expect(background).toHaveAttribute('height', '200')
    expect(background).toHaveAttribute('fill', colors.bg)
    expect(shapes.map((shape) => shape.tagName)).toEqual(
      artwork.kinds['plant-snake'].map((shape) => shape.t),
    )
  })

  it("replaces colour slots with the product's colours and keeps literal colours", () => {
    const [, shadow, leaf] = draw(snakePlant.art).children

    expect(shadow).toHaveAttribute('fill', '#000000')
    expect(shadow).toHaveAttribute('opacity', '0.12')
    expect(leaf).toHaveAttribute('fill', colors.b)
  })

  it('translates the short attribute names of the art data', () => {
    const svg = draw(snakePlant.art)
    const vein = svg.querySelector('path[stroke]')
    const rim = svg.querySelector('rect[rx]')

    expect(vein).toHaveAttribute('stroke', colors.e)
    expect(vein).toHaveAttribute('stroke-width', '2')
    expect(vein).toHaveAttribute('stroke-linecap', 'round')
    expect(vein).toHaveAttribute('fill', 'none')
    expect(rim).toHaveAttribute('width', '72')
    expect(rim).toHaveAttribute('height', '14')
    expect(rim).toHaveAttribute('fill', colors.d)
  })

  it('gives lines and stroke-only shapes no fill', () => {
    const art = { kind: 'planter-stand', colors }
    const svg = draw(art)
    const lines = [...svg.querySelectorAll('line')]

    expect(lines.length).toBeGreaterThan(0)
    for (const line of lines) expect(line).toHaveAttribute('fill', 'none')
  })

  it('can draw every product in the catalogue', () => {
    for (const product of catalogue) {
      const svg = draw(product.art)
      expect(svg.children).toHaveLength(artwork.kinds[product.art.kind].length + 1)
      expect(svg.innerHTML).not.toMatch(/(fill|stroke)="(bg|a|b|c|d|e)"/)
    }
  })

  it('is decorative unless it is given a label', () => {
    expect(draw(snakePlant.art)).toHaveAttribute('aria-hidden', 'true')

    const labelled = draw(snakePlant.art, { label: 'Illustration of Snake Plant' })
    expect(labelled).toHaveAttribute('role', 'img')
    expect(labelled).toHaveAccessibleName('Illustration of Snake Plant')
    expect(labelled).not.toHaveAttribute('aria-hidden')
  })

  it('draws only the background for a kind it does not know', () => {
    expect(draw({ kind: 'hologram', colors }).children).toHaveLength(1)
  })
})
