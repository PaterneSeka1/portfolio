/**
 * Loading state of every admin screen (shell stays in place): a neutral page
 * skeleton, announced to screen readers. Shown only while the server answers —
 * no artificial delay.
 */
const Block = ({ className }) => <div aria-hidden="true" className={`admin-skeleton rounded-md ${className}`} />

export default function AdminLoading() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="admin-page-enter">
      <span className="sr-only">Chargement…</span>
      <Block className="h-4 w-28" />
      <Block className="mt-3 h-8 w-56 max-w-full" />
      <Block className="mt-3 h-4 w-80 max-w-full" />
      <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Block key={i} className="h-24 rounded-xl sm:h-28" />
        ))}
      </div>
      <div className="mt-6 space-y-px overflow-hidden rounded-xl border border-gray-200 bg-white">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3.5">
            <Block className="h-9 w-9 shrink-0 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Block className="h-3.5 w-2/3" />
              <Block className="h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
