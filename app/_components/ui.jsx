import Link from "next/link"
import SplitText from "./motion/text/SplitText"
import {
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Building2,
  Database,
  GitBranch,
  Hammer,
  Handshake,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  MonitorSmartphone,
  Network,
  Package,
  Plug,
  Radio,
  Rocket,
  Server,
  ShieldCheck,
  Sparkles,
} from "lucide-react"

const ICONS = {
  Boxes,
  Building2,
  Database,
  GitBranch,
  Hammer,
  Handshake,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  MonitorSmartphone,
  Network,
  Package,
  Plug,
  Radio,
  Rocket,
  Server,
  ShieldCheck,
  Sparkles,
}

export function Icon({ name, size = 20, className = "" }) {
  const Component = ICONS[name] ?? Building2
  return <Component size={size} className={className} aria-hidden="true" />
}

export function Container({ children, className = "" }) {
  return <div className={`mx-auto w-full max-w-page px-4 sm:px-6 ${className}`}>{children}</div>
}

/**
 * Scroll-reveal wrapper (see MotionObserver and motion/styles/motion.css).
 * `variant`: fade, fade-up (default), fade-down, fade-left, fade-right, scale,
 * blur, mask, clip, image. `index` staggers siblings; `stagger` reveals the
 * direct children one after the other instead. Reveals animate translate /
 * scale / clip-path, so a hover `transform` on the same element is safe, but
 * never a hover `translate` utility: wrap the element instead.
 */
export function Reveal({ as: Tag = "div", index, stagger = false, variant, delay, className = "", style, children, ...props }) {
  const attributes = stagger ? { "data-reveal-children": "" } : { "data-reveal": variant ?? "" }
  const vars = { ...(index !== undefined ? { "--i": index } : {}), ...(delay !== undefined ? { "--reveal-delay-base": `${delay}ms` } : {}) }
  return (
    <Tag {...attributes} className={className} style={{ ...vars, ...style }} {...props}>
      {children}
    </Tag>
  )
}

export function Eyebrow({ children, className = "" }) {
  return (
    <p
      className={`flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] ${className.includes("text-") ? "" : "text-accent-light"} ${className}`}
    >
      <span aria-hidden="true" className="eyebrow-line h-px w-5 bg-current opacity-60" />
      {children}
    </p>
  )
}

/**
 * Section heading with the signature reveal (S1): the title's words rise from
 * a baseline mask, then the intro follows. `size` "display" is the large
 * editorial scale used for page titles and key sections.
 */
export function SectionHeader({ eyebrow, title, intro, as: Heading = "h2", id, className = "", reveal = true, size = "section", trigger = "view", tone = "ink" }) {
  const paper = tone === "paper"
  const titleColor = paper ? "text-navy" : "text-white"
  const introColor = paper ? "text-navy/70" : "text-white/70"
  const titleClass =
    size === "display"
      ? `font-heading text-[2.5rem] font-bold leading-[0.98] tracking-[-0.03em] text-balance ${titleColor} xs:text-5xl sm:text-6xl lg:text-[4.75rem]`
      : `font-heading text-[2rem] font-bold leading-[1.04] tracking-[-0.025em] text-balance ${titleColor} sm:text-[2.6rem] lg:text-[3.25rem]`
  return (
    <div className={`max-w-3xl ${className}`}>
      {eyebrow &&
        (reveal ? (
          <Reveal variant="fade" className="mb-5">
            <Eyebrow className={paper ? "text-institutional" : ""}>{eyebrow}</Eyebrow>
          </Reveal>
        ) : (
          <Eyebrow className={`mb-5 ${paper ? "text-institutional" : ""}`}>{eyebrow}</Eyebrow>
        ))}
      {reveal ? (
        <SplitText
          as={Heading}
          id={id}
          text={title}
          trigger={trigger}
          className={titleClass}
          delay={trigger === "load" ? 80 : 60}
          // On load the title is the LCP candidate: starting partly visible
          // (R2: 40 %) lets it count at first paint instead of after the rise.
          from={trigger === "load" ? "45%" : undefined}
        />
      ) : (
        <Heading id={id} className={titleClass}>
          {title}
        </Heading>
      )}
      {intro &&
        (reveal ? (
          trigger === "load" ? (
            <p className={`load-in mt-5 max-w-2xl text-base leading-relaxed text-pretty ${introColor} sm:text-lg`} style={{ "--d": "300ms" }}>
              {intro}
            </p>
          ) : (
            <Reveal as="p" delay={260} className={`mt-5 max-w-2xl text-base leading-relaxed text-pretty ${introColor} sm:text-lg`}>
              {intro}
            </Reveal>
          )
        ) : (
          <p className={`mt-5 max-w-2xl text-base leading-relaxed text-pretty ${introColor} sm:text-lg`}>{intro}</p>
        ))}
    </div>
  )
}

export function Tag({ children, tone = "default" }) {
  const tones = {
    default: "border-white/10 bg-white/[0.04] text-white/75",
    accent: "border-accent/40 bg-accent/10 text-accent-light",
    muted: "border-white/10 bg-transparent text-white/60",
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  )
}

export function TagList({ items, label, tone }) {
  if (!items?.length) return null
  return (
    <ul className="flex flex-wrap gap-2" aria-label={label}>
      {items.map((item) => (
        <li key={item}>
          <Tag tone={tone}>{item}</Tag>
        </li>
      ))}
    </ul>
  )
}

/** Technologies as secondary information: plain text, never the main message. */
export function TechLine({ items, label, className = "" }) {
  if (!items?.length) return null
  return (
    <p className={`text-[13px] leading-relaxed text-white/50 ${className}`}>
      <span className="sr-only">{label} : </span>
      {items.join(" · ")}
    </p>
  )
}

const BUTTON_VARIANTS = {
  primary:
    "bg-accent text-white shadow-[0_10px_30px_-12px_rgb(37_99_235/0.7)] hover:bg-[#1d4fd8] hover:shadow-[0_14px_34px_-12px_rgb(37_99_235/0.85)]",
  secondary: "border border-white/20 text-white hover:border-white/40 hover:bg-white/[0.06]",
  ghost: "text-white/75 hover:bg-white/[0.06] hover:text-white",
}

const BUTTON_BASE =
  "group inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-5 py-2.5 text-sm font-semibold transition-surface active:translate-y-px sm:text-[15px] disabled:pointer-events-none disabled:opacity-60"

export function buttonClasses(variant = "primary", className = "") {
  return `${BUTTON_BASE} ${BUTTON_VARIANTS[variant]} ${className}`
}

/**
 * Link styled as a button. `arrow` adds an animated trailing arrow
 * (↗ for external links). Internal links go through next/link.
 */
export function ButtonLink({ href, children, variant = "primary", arrow = false, className = "", ...props }) {
  const isInternal = href.startsWith("/") && !props.download
  const isExternal = /^https?:\/\//.test(href)
  const ArrowIcon = isExternal ? ArrowUpRight : ArrowRight
  const content = (
    <>
      {children}
      {arrow && <ArrowIcon size={17} aria-hidden="true" className="arrow-nudge" />}
    </>
  )
  if (isInternal) {
    return (
      <Link href={href} className={buttonClasses(variant, className)} {...props}>
        {content}
      </Link>
    )
  }
  return (
    <a href={href} className={buttonClasses(variant, className)} {...props}>
      {content}
    </a>
  )
}

export function TextLink({ href, children, className = "" }) {
  return (
    <Link
      href={href}
      className={`group inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent-light transition-surface hover:text-white ${className}`}
    >
      {children}
      <ArrowRight size={16} aria-hidden="true" className="arrow-nudge" />
    </Link>
  )
}

/** Placeholder block for loading states; the pulse is dropped under reduced motion. */
export function Skeleton({ className = "" }) {
  return <div aria-hidden="true" className={`rounded-control bg-white/[0.06] motion-safe:animate-pulse ${className}`} />
}

/** Accessible wrapper of a loading state: announced once, hidden blocks below. */
export function LoadingRegion({ label, children, className = "" }) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  )
}
