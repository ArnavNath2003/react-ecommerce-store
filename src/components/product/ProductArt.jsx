import { createElement } from 'react'
import artwork from '../../data/art.json'

/** art.json abbreviates some attribute names; these are their SVG names as React props. */
const PROP_NAMES = {
  w: 'width',
  h: 'height',
  sw: 'strokeWidth',
  o: 'opacity',
  cap: 'strokeLinecap',
}

/**
 * Turns one shape of art.json into props for an SVG element. A fill or stroke that names a
 * colour slot (bg, a, b, c, d, e) takes that colour from the product; any other value, such
 * as #FFFFFF or none, is used as written. Lines and stroke-only shapes get no fill.
 */
function shapeProps(shape, colors) {
  const props = {}
  for (const [key, value] of Object.entries(shape)) {
    if (key === 't') continue
    const isPaint = key === 'fill' || key === 'stroke'
    props[PROP_NAMES[key] ?? key] = isPaint && Object.hasOwn(colors, value) ? colors[value] : value
  }
  if (shape.t === 'line' || (shape.fill === undefined && shape.stroke !== undefined)) {
    props.fill = 'none'
  }
  return props
}

/**
 * A product illustration drawn as inline SVG from the shared art data: `art.kind` selects the
 * list of shapes and `art.colors` paints them. With a `label` the drawing is announced as an
 * image; without one it is decorative and hidden from screen readers. The drawing is square;
 * in a box of another shape the product's background colour fills the rest.
 */
export default function ProductArt({ art, label, className }) {
  const shapes = artwork.kinds[art.kind] ?? []

  return (
    <svg
      viewBox={artwork.viewBox}
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      style={{ backgroundColor: art.colors.bg }}
    >
      <rect width="200" height="200" fill={art.colors.bg} />
      {shapes.map((shape, index) =>
        createElement(shape.t, { key: index, ...shapeProps(shape, art.colors) }),
      )}
    </svg>
  )
}
