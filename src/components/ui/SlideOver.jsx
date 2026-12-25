import { useEffect, useId, useRef } from 'react'
import { cx } from '../../lib/cx'
import Icon from './Icon'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * A panel that slides in from the side, built on the native <dialog> element.
 *
 * showModal() supplies most of what a modal needs: focus moves into the panel, the page behind
 * becomes inert, Escape closes it, and closing returns focus to the control that opened it.
 * A click on the dimmed backdrop also closes it. Tab and Shift+Tab wrap around inside the
 * panel, so focus never leaves it for the browser's own controls.
 */
export default function SlideOver({ open, onClose, title, side = 'right', footer, children }) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  function closeOnBackdropClick(event) {
    if (event.target === event.currentTarget) onClose()
  }

  function keepFocusInside(event) {
    if (event.key !== 'Tab') return
    const focusable = [...event.currentTarget.querySelectorAll(FOCUSABLE)]
    const first = focusable[0]
    const last = focusable.at(-1)
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={closeOnBackdropClick}
      onKeyDown={keepFocusInside}
      className={cx('slide-over', side === 'left' ? 'slide-over-left' : 'slide-over-right')}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-line py-3 pr-3 pl-5">
          <h2 id={titleId} className="text-lg font-extrabold tracking-tight">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title.toLowerCase()}`}
            className="grid size-11 place-items-center rounded-control hover:bg-primary-soft"
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="border-t border-line px-5 py-4">{footer}</div>}
      </div>
    </dialog>
  )
}
