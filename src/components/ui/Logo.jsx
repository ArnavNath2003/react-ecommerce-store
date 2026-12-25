import brand from '../../data/brand.json'

/** The shop's mark (the same drawing as the favicon) with its name beside it. */
export default function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 sm:gap-2.5 ${className}`}>
      <svg
        viewBox="0 0 64 64"
        className="size-8 shrink-0 sm:size-9"
        aria-hidden="true"
        focusable="false"
      >
        <rect width="64" height="64" rx="14" fill="#1F4D3A" />
        <path d="M47 13C27 12 14 26 19 49C39 51 49 36 47 13Z" fill="#F6F1E7" />
        <path
          d="M21 47Q30 31 42 19"
          fill="none"
          stroke="#1F4D3A"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M40 53H52" fill="none" stroke="#C8643C" strokeWidth="4" strokeLinecap="round" />
      </svg>
      <span className="text-base font-extrabold tracking-tight whitespace-nowrap sm:text-lg">
        {brand.name}
      </span>
    </span>
  )
}
