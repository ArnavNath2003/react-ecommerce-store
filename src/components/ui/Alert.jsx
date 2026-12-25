import { cx } from '../../lib/cx'
import Icon from './Icon'

const TONES = {
  danger: 'border-danger/40 bg-danger/5 text-danger',
  info: 'border-line bg-white text-ink',
}

/** A message box. With tone "danger" it is announced to screen readers as soon as it appears. */
export default function Alert({ tone = 'danger', className, children }) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'note'}
      className={cx('flex gap-3 rounded-control border px-4 py-3 text-sm', TONES[tone], className)}
    >
      <Icon name="alert" className="mt-0.5 size-5 shrink-0" />
      <div className="font-medium">{children}</div>
    </div>
  )
}
