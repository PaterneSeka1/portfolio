/**
 * Small explanatory diagrams for expertise cards (SVG + CSS, no JS, no text,
 * no fake data). Each one shows what the expertise is about:
 * interface ↔ API, requests between services, related tables, connected
 * components, delivery pipeline, real-time broadcast, document retrieval.
 * Decorative (aria-hidden): the card's title and text carry the meaning.
 * Loops run only while visible (data-ambient) and are static when motion is
 * not allowed (globals.css, "Expertise illustrations").
 */

const KIND_BY_ICON = {
  LayoutTemplate: "fullstack",
  LayoutDashboard: "fullstack",
  MonitorSmartphone: "fullstack",
  Building2: "fullstack",
  Server: "backend",
  Plug: "backend",
  Database: "database",
  Network: "architecture",
  Layers: "architecture",
  Handshake: "architecture",
  Rocket: "devops",
  Boxes: "devops",
  Radio: "realtime",
  Sparkles: "ai",
}

export const illustrationKind = (icon) => KIND_BY_ICON[icon] ?? "architecture"

const stroke = "rgb(255 255 255 / 0.22)"
const soft = "rgb(255 255 255 / 0.08)"

function Fullstack() {
  return (
    <>
      {/* Interface */}
      <rect x="14" y="22" width="88" height="70" rx="8" fill={soft} stroke={stroke} />
      <line x1="14" y1="36" x2="102" y2="36" stroke={stroke} />
      <rect x="24" y="46" width="44" height="6" rx="3" className="ill-seq" style={{ "--d": "0s" }} />
      <rect x="24" y="58" width="64" height="6" rx="3" className="ill-seq" style={{ "--d": ".2s" }} />
      <rect x="24" y="70" width="34" height="10" rx="5" className="ill-accent" />
      {/* API */}
      <rect x="160" y="28" width="66" height="18" rx="5" fill={soft} stroke={stroke} />
      <rect x="160" y="51" width="66" height="18" rx="5" fill={soft} stroke={stroke} />
      <rect x="160" y="74" width="66" height="18" rx="5" fill={soft} stroke={stroke} />
      <line x1="104" y1="57" x2="158" y2="57" stroke={stroke} strokeDasharray="3 4" />
      <circle cx="110" cy="57" r="4" className="ill-packet ill-go" style={{ "--dx": "44px" }} />
      <circle cx="152" cy="57" r="4" className="ill-packet ill-back" style={{ "--dx": "-44px" }} />
    </>
  )
}

function Backend() {
  const nodes = [
    [40, 60],
    [120, 24],
    [120, 96],
    [200, 60],
  ]
  return (
    <>
      <path d="M40 60 L120 24 L200 60 L120 96 Z M120 24 L120 96" fill="none" stroke={stroke} strokeDasharray="3 4" />
      {nodes.map(([x, y], i) => (
        <g key={i}>
          <rect x={x - 18} y={y - 12} width="36" height="24" rx="6" fill="#0f1f30" stroke={stroke} />
          <circle cx={x - 8} cy={y} r="2.5" className="ill-seq" style={{ "--d": `${i * 0.35}s` }} />
        </g>
      ))}
      <circle cx="58" cy="52" r="3.5" className="ill-packet ill-path-a" />
      <circle cx="138" cy="32" r="3.5" className="ill-packet ill-path-b" />
    </>
  )
}

function DatabaseIll() {
  const rows = [0, 1, 2, 3]
  return (
    <>
      {[16, 142].map((x, t) => (
        <g key={x}>
          <rect x={x} y="18" width="82" height="86" rx="7" fill={soft} stroke={stroke} />
          <rect x={x} y="18" width="82" height="16" rx="7" className="ill-accent-soft" />
          {rows.map((r) => (
            <rect
              key={r}
              x={x + 8}
              y={42 + r * 15}
              width={t ? 50 : 64}
              height="7"
              rx="3.5"
              className="ill-seq"
              style={{ "--d": `${(t * 4 + r) * 0.22}s` }}
            />
          ))}
        </g>
      ))}
      <path d="M98 61 H120 V76 H142" fill="none" className="ill-flow" />
      <path d="M136 70 L142 76 L136 82" fill="none" stroke={stroke} />
    </>
  )
}

function Architecture() {
  const nodes = [
    [120, 22],
    [52, 60],
    [188, 60],
    [86, 100],
    [154, 100],
  ]
  const edges = [
    [0, 1],
    [0, 2],
    [1, 3],
    [2, 4],
    [3, 4],
    [1, 2],
  ]
  return (
    <>
      {edges.map(([a, b], i) => (
        <line
          key={i}
          x1={nodes[a][0]}
          y1={nodes[a][1]}
          x2={nodes[b][0]}
          y2={nodes[b][1]}
          className="ill-flow"
          style={{ "--d": `${i * 0.25}s` }}
        />
      ))}
      {nodes.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="12" fill="#0f1f30" stroke={stroke} />
          <circle cx={x} cy={y} r="4.5" className="ill-seq" style={{ "--d": `${i * 0.3}s` }} />
        </g>
      ))}
    </>
  )
}

function Devops() {
  const stages = [36, 92, 148, 204]
  return (
    <>
      <line x1="36" y1="48" x2="204" y2="48" stroke={stroke} />
      <line x1="36" y1="48" x2="204" y2="48" className="ill-progress" />
      {stages.map((x, i) => (
        <g key={x}>
          <circle cx={x} cy="48" r="13" fill="#0f1f30" stroke={stroke} />
          <circle cx={x} cy="48" r="6" className="ill-stage" style={{ "--d": `${i * 0.55}s` }} />
        </g>
      ))}
      {/* Containers delivered at the end of the pipeline */}
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={150 + i * 20}
          y="80"
          width="16"
          height="16"
          rx="3"
          className="ill-box"
          style={{ "--d": `${2.2 + i * 0.15}s` }}
        />
      ))}
    </>
  )
}

function Realtime() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <circle key={i} cx="120" cy="60" r="18" fill="none" className="ill-wave" style={{ "--d": `${i * 0.8}s` }} />
      ))}
      <circle cx="120" cy="60" r="10" className="ill-accent" />
      {[
        [36, 28],
        [204, 28],
        [36, 92],
        [204, 92],
      ].map(([x, y], i) => (
        <g key={i}>
          <rect x={x - 16} y={y - 11} width="32" height="22" rx="5" fill={soft} stroke={stroke} />
          <circle cx={x} cy={y} r="3" className="ill-seq" style={{ "--d": `${0.6 + (i % 2) * 0.2}s` }} />
        </g>
      ))}
    </>
  )
}

function Ai() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <rect key={i} x={16 + i * 8} y={26 + i * 10} width="40" height="52" rx="5" fill="#0f1f30" stroke={stroke} />
      ))}
      <path d="M78 60 H104" className="ill-flow" fill="none" />
      {Array.from({ length: 12 }, (_, i) => (
        <circle
          key={i}
          cx={116 + (i % 4) * 14}
          cy={38 + Math.floor(i / 4) * 22}
          r="3.5"
          className="ill-seq"
          style={{ "--d": `${((i * 5) % 12) * 0.12}s` }}
        />
      ))}
      <path d="M176 60 H196" className="ill-flow" fill="none" />
      <rect x="198" y="40" width="30" height="40" rx="8" className="ill-accent-soft" stroke={stroke} />
    </>
  )
}

const ILLUSTRATIONS = {
  fullstack: Fullstack,
  backend: Backend,
  database: DatabaseIll,
  architecture: Architecture,
  devops: Devops,
  realtime: Realtime,
  ai: Ai,
}

export default function ExpertiseIllustration({ icon, className = "" }) {
  const kind = illustrationKind(icon)
  const Illustration = ILLUSTRATIONS[kind]
  return (
    <svg viewBox="0 0 240 120" aria-hidden="true" focusable="false" data-ambient="" data-ill={kind} className={`ill ${className}`}>
      <Illustration />
    </svg>
  )
}
