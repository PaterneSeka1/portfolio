import { Lock, Radio, ShieldCheck, Server } from "lucide-react"
import PointerTilt from "@/shared/motion/interactions/PointerTilt"
import ScrollScene from "@/shared/motion/scroll/ScrollScene"
import { PhoneFrame, ProductWindow, sketchVariant } from "./ProductFrames"
import { isPrivateProject } from "@/features/projects/domain/presentation"
import { seq } from "@/shared/motion/scenes/sequence"

function Chip({ icon: IconComponent, children, className = "", depth, index }) {
  return (
    <span
      className={`showcase-chip tilt-layer absolute inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-surface-2/90 px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-white/85 shadow-raised backdrop-blur sm:px-3 sm:py-1.5 sm:text-xs ${className}`}
      style={{ "--depth": depth, "--ci": index }}
    >
      <IconComponent size={13} aria-hidden="true" className="text-accent-light" />
      {children}
    </span>
  )
}

/**
 * Product stage under the hero: real product windows (screenshots uploaded in
 * the admin, explicit schematics otherwise) in a perspective scene.
 * - Scroll (all screens): the stage straightens from a tilted plane (rotateX)
 *   while it enters the viewport, each layer at its own depth (--progress).
 * - Pointer (fine pointers ≥ 1024 px): PointerTilt with inertia.
 * - Reduced motion / no JS: flat, static composition.
 * - V2 pinned hero (<html data-pin>): the stage is a layer of the hero scene;
 *   the seq() steps below rise it from a tilted plane (perspective), separate
 *   the layers in depth, grow the main window to centre stage (immersion),
 *   then zoom through it towards the projects (transition).
 */
export default function HeroShowcase({ projects, labels }) {
  const [back, front, mobile] = projects
  if (!back) return null
  const sketchAlt = (project) => (project.images?.[0] ? project.title : `${labels.sketchNote} — ${project.title}`)

  return (
    <figure
      className="hero-stage-figure relative mx-auto w-full max-w-5xl"
      {...seq(
        [
          {
            at: 0.14,
            dur: 0.42,
            from: { opacity: 0, y: "62vh", rotationX: 58, scale: 0.62, transformPerspective: 1600, transformOrigin: "50% 100%" },
            to: { opacity: 1, y: 0, rotationX: 14, scale: 0.9, ease: "power3.out" },
            label: "stage rises (perspective)",
          },
          { at: 0.56, dur: 0.3, to: { rotationX: 0, scale: 1.04, y: "-2vh", ease: "power2.inOut" }, label: "plane straightens" },
          { at: 0.86, dur: 0.14, to: { scale: 1.22, y: "-6vh", ease: "power1.in" }, label: "zoom through (transition)" },
        ],
        { initial: "hidden" },
      )}
    >
      <figcaption className="sr-only">
        {labels.label} : {projects.map((project) => project.title).join(", ")}
      </figcaption>

      <ScrollScene className="showcase-scene relative">
        {/* Soft brand glow behind the composition. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-10 -inset-y-16 bg-[radial-gradient(55%_50%_at_50%_45%,rgb(37_99_235/0.24),transparent_70%)]"
        />
        <PointerTilt intensity={0.9} maxRotateX={4} maxRotateY={6}>
          <div className="showcase-plane relative aspect-16/10 sm:aspect-video">
            <div
              className="showcase-layer absolute top-0 left-0 w-[66%]"
              style={{ "--layer": 0 }}
              {...seq([
                { at: 0.2, dur: 0.36, from: { xPercent: -30, z: -200 }, to: { xPercent: -6, z: 0, ease: "power3.out" } },
                { at: 0.56, dur: 0.3, to: { xPercent: 26, yPercent: 14, scale: 1.32, zIndex: 5, ease: "power2.inOut" }, label: "main window grows" },
              ])}
            >
              <div className="tilt-layer opacity-95" style={{ "--depth": 6 }}>
                <ProductWindow
                  image={back.images?.[0]}
                  alt={sketchAlt(back)}
                  label={back.title}
                  isPrivate={isPrivateProject(back)}
                  variant={sketchVariant(back)}
                  sizes="(max-width: 1024px) 62vw, 640px"
                />
              </div>
            </div>

            {front && (
              <div
                className="showcase-layer absolute top-[22%] right-0 w-[60%]"
                style={{ "--layer": 1 }}
                {...seq([
                  { at: 0.24, dur: 0.34, from: { xPercent: 40, yPercent: 30, rotationY: -24 }, to: { xPercent: 8, yPercent: 0, rotationY: 0, ease: "power3.out" } },
                  { at: 0.58, dur: 0.28, to: { xPercent: 70, yPercent: 30, rotationY: -30, opacity: 0.25, ease: "power2.in" }, label: "secondary window moves aside" },
                ])}
              >
                <div className="tilt-layer" style={{ "--depth": 16 }}>
                  <ProductWindow
                    image={front.images?.[0]}
                    alt={sketchAlt(front)}
                    label={front.title}
                    isPrivate={isPrivateProject(front)}
                    variant={sketchVariant(front)}
                    sizes="(max-width: 1024px) 58vw, 600px"
                  />
                </div>
              </div>
            )}

            {mobile && (
              <div
                className="showcase-layer absolute bottom-[-4%] left-[8%] w-[15%]"
                style={{ "--layer": 2 }}
                {...seq([
                  { at: 0.3, dur: 0.3, from: { yPercent: 160, rotation: -18 }, to: { yPercent: 0, rotation: 0, ease: "back.out(1.4)" } },
                  { at: 0.58, dur: 0.26, to: { xPercent: -160, yPercent: 60, rotation: -24, opacity: 0, ease: "power2.in" } },
                ])}
              >
                <div className="tilt-layer" style={{ "--depth": 26 }}>
                  <PhoneFrame alt={`${labels.sketchNote} — ${mobile.title}`} />
                </div>
              </div>
            )}

            {/* Absolute wrapper: chip entrances never move their containing block. */}
            <div
              className="absolute inset-0"
              {...seq([
                { at: 0.4, dur: 0.16, targets: ".showcase-chip", from: { scale: 0.4, opacity: 0 }, to: { scale: 1, opacity: 1, ease: "back.out(2)" }, stagger: 0.03, label: "chips pop" },
                { at: 0.6, dur: 0.24, targets: ".showcase-chip", to: { x: "random(-260, 260)", y: "random(-220, 160)", opacity: 0, ease: "power2.in" }, stagger: 0.02 },
              ])}
            >
              <Chip icon={Radio} depth={30} index={0} className="top-[3%] right-[4%]">
                <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-success opacity-60 motion-safe:animate-ping motion-safe:[animation-iteration-count:3]" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-success" />
                </span>
                {labels.chips.realtime}
              </Chip>
              <Chip icon={ShieldCheck} depth={34} index={1} className="top-[30%] left-[-1%] sm:left-[2%]">
                {labels.chips.rbac}
              </Chip>
              <Chip icon={Server} depth={38} index={2} className="right-[6%] bottom-[2%]">
                {labels.chips.production}
              </Chip>
            </div>
          </div>
        </PointerTilt>
      </ScrollScene>

      {/* Private projects: make clear the windows are illustrations, not data. */}
      {projects.some((project) => !project.images?.[0]) && (
        <p className="mt-8 flex items-center justify-center gap-1.5 text-center text-xs text-white/60">
          <Lock size={11} aria-hidden="true" />
          {labels.illustrationNote}
        </p>
      )}
    </figure>
  )
}
