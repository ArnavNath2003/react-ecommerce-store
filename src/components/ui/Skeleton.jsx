import { cx } from '../../lib/cx'

/** A grey block that stands in for content while it loads. Size it with class names. */
export default function Skeleton({ className }) {
  return (
    <div
      className={cx('animate-pulse rounded-control bg-sand motion-reduce:animate-none', className)}
    />
  )
}
