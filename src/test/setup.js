import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// findBy and waitFor give up after one second by default. A busy CI machine can need longer to
// render a whole page; a wait still ends as soon as what it looks for is on the screen.
configure({ asyncUtilTimeout: 4000 })

// jsdom has no layout, so it implements neither the modal methods of <dialog> nor scrolling.
// The tests only need a dialog's open state and its "close" event.
HTMLDialogElement.prototype.showModal = function showModal() {
  this.setAttribute('open', '')
}
HTMLDialogElement.prototype.close = function close() {
  this.removeAttribute('open')
  this.dispatchEvent(new Event('close'))
}
window.scrollTo = vi.fn()

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})
