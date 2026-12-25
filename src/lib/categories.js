import brand from '../data/brand.json'

/** The shop's categories as { slug, name, blurb }, in display order. */
export const CATEGORIES = brand.categories

/** The display name for a category slug; an unknown slug is shown as it is. */
export function categoryName(slug) {
  return CATEGORIES.find((category) => category.slug === slug)?.name ?? slug
}
