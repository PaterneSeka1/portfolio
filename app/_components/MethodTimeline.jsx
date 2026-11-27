import StickyStory from "./motion/scroll/StickyStory"

/**
 * "How I work" as a narrative (paper tone section).
 * - Desktop: a sticky panel shows the active step in large type with a
 *   progress line and an index to jump to any step; the steps scroll by on the
 *   right and the one crossing the middle becomes active (StickyStory).
 * - Mobile: a vertical list along a line.
 * Content never depends on the scroll position: every step is in the list,
 * readable and reachable with the keyboard; the panel only emphasises.
 */
export default function MethodTimeline({ steps, indexLabel }) {
  const number = (index) => String(index + 1).padStart(2, "0")
  return (
    <StickyStory className="method-story relative mt-14 grid gap-10 lg:mt-20 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-20">
      <div aria-hidden="true" className="hidden lg:block">
        <div className="sticky top-28">
          <div data-story-panel="" className="method-panel">
            {steps.map((step, index) => (
              <div key={step.title} {...(index === 0 ? { "data-active": "" } : {})}>
                <p className="method-number font-heading leading-none font-extrabold tracking-[-0.06em] text-institutional">
                  {number(index)}
                </p>
                <p className="mt-2 font-heading text-3xl font-bold tracking-tight text-navy">{step.title}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 h-px w-full max-w-sm overflow-hidden bg-navy/15">
            <span className="method-progress block h-full origin-left bg-accent" />
          </div>
        </div>
      </div>

      <div>
        {indexLabel && (
          <nav aria-label={indexLabel} className="mb-8 hidden flex-wrap gap-2 lg:flex">
            {steps.map((step, index) => (
              <a
                key={step.title}
                href={`#method-step-${index + 1}`}
                className="inline-flex min-h-9 items-center rounded-full border border-navy/15 px-3 text-xs font-semibold text-navy/70 transition-surface hover:border-accent hover:text-accent"
              >
                {number(index)} · {step.title}
              </a>
            ))}
          </nav>
        )}
        <ol className="method-list relative">
          {steps.map((step, index) => (
            <li
              key={step.title}
              id={`method-step-${index + 1}`}
              data-story-step=""
              tabIndex={-1}
              className="method-step relative border-t border-navy/10 py-8 pl-14 outline-none lg:min-h-[30vh] lg:py-10 lg:pl-0"
            >
              <span
                aria-hidden="true"
                className="absolute top-8 left-0 flex h-9 w-9 items-center justify-center rounded-full border border-institutional/30 bg-gray-light font-heading text-xs font-bold text-institutional lg:static lg:mb-5"
              >
                {number(index)}
              </span>
              <h3 className="font-heading text-xl font-semibold text-navy sm:text-2xl">{step.title}</h3>
              <p className="mt-3 max-w-md text-base leading-relaxed text-navy/70 sm:text-[17px]">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </StickyStory>
  )
}
