import { useEffect } from 'react'
import brand from '../data/brand.json'

const DEFAULT_TITLE = `${brand.name} | ${brand.tagline.replace(/\.$/, '')}`

/**
 * Sets the browser tab title and the page's meta description for the current screen.
 * Without a title the shop's name and tagline are used; without a description, the shop's
 * "about" text, which says that this is a demo.
 */
export function usePageMeta({ title, description } = {}) {
  useEffect(() => {
    document.title = title ? `${title} | ${brand.name}` : DEFAULT_TITLE
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', description || brand.about)
  }, [title, description])
}
