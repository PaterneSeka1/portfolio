"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Bell,
  Briefcase,
  ChevronLeft,
  ExternalLink,
  FileText,
  FolderKanban,
  Github,
  Home,
  Image as ImageIcon,
  LayoutDashboard,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  CalendarRange,
  Smartphone,
  Sparkles,
  UserRound,
  Wrench,
} from "lucide-react"
import Logo from "../../_components/Logo"
import { cx } from "../_ui/primitives"
import { BottomSheet } from "../_ui/overlays"
import LogoutButton from "../_pwa/LogoutButton"
import { InstallButton, useInstallMode } from "../_pwa/InstallPrompt"
import { prefs, usePwa } from "../_pwa/store"

/* ---------- Navigation model (desktop sidebar) ---------- */

const NAV = [
  { items: [{ href: "/admin", label: "Tableau de bord", icon: LayoutDashboard, exact: true }] },
  {
    title: "Contenu",
    items: [
      { href: "/admin/projets", label: "Réalisations", icon: FolderKanban },
      { href: "/admin/experiences", label: "Expérience", icon: Briefcase },
      { href: "/admin/expertises", label: "Expertise", icon: Sparkles },
      { href: "/admin/competences", label: "Technologies", icon: Wrench },
      { href: "/admin/profil", label: "Profil & accueil", icon: UserRound },
    ],
  },
  {
    title: "Site",
    items: [
      { href: "/admin/messages", label: "Messages", icon: MessageSquare, badge: "unread" },
      { href: "/admin/medias", label: "Médiathèque", icon: ImageIcon },
      { href: "/admin/seo", label: "Référencement", icon: Search },
      { href: "/admin/apparence", label: "Apparence", icon: CalendarRange },
    ],
  },
  { title: "Système", items: [{ href: "/admin/parametres", label: "Paramètres", icon: Settings }] },
]

/* ---------- Mobile: bottom navigation + "Plus" menu ---------- */

const TABS = [
  { href: "/admin", label: "Accueil", icon: Home, exact: true },
  { href: "/admin/projets", label: "Projets", icon: FolderKanban, badge: "detected" },
  { href: "/admin/medias", label: "Médias", icon: ImageIcon },
  { href: "/admin/messages", label: "Messages", icon: MessageSquare, badge: "unread" },
]

const MORE = [
  { href: "/admin/experiences", label: "Expériences", icon: Briefcase },
  { href: "/admin/expertises", label: "Expertises", icon: Sparkles },
  { href: "/admin/competences", label: "Technologies", icon: Wrench },
  { href: "/admin/profil", label: "Profil", icon: UserRound },
  { href: "/admin/profil#cv", label: "CV", icon: FileText },
  { href: "/admin/seo", label: "Référencement", icon: Search },
  { href: "/admin/apparence", label: "Apparence & événements", icon: CalendarRange },
  { href: "/admin/parametres#github", label: "GitHub", icon: Github },
  { href: "/admin/parametres#notifications", label: "Notifications", icon: Bell },
  { href: "/admin/parametres", label: "Paramètres", icon: Settings },
]

/** Titles of the mobile top bar, from the most specific path. */
const TITLES = [
  [/^\/admin\/projets\/nouveau/, "Nouvelle réalisation"],
  [/^\/admin\/projets\/[^/]+\/apercu/, "Aperçu"],
  [/^\/admin\/projets\/[^/]+/, "Réalisation"],
  [/^\/admin\/projets/, "Réalisations"],
  [/^\/admin\/messages\/[^/]+/, "Message"],
  [/^\/admin\/messages/, "Messages"],
  [/^\/admin\/medias/, "Médiathèque"],
  [/^\/admin\/experiences/, "Expériences"],
  [/^\/admin\/expertises/, "Expertises"],
  [/^\/admin\/competences/, "Technologies"],
  [/^\/admin\/profil/, "Profil & accueil"],
  [/^\/admin\/seo/, "Référencement"],
  [/^\/admin\/apparence/, "Apparence"],
  [/^\/admin\/parametres/, "Paramètres"],
]

/** Nested screens show a back button to their parent instead of the menu. */
function parentOf(pathname) {
  const preview = pathname.match(/^(\/admin\/projets\/[^/]+)\/apercu/)
  if (preview) return preview[1]
  if (/^\/admin\/projets\/[^/]+/.test(pathname)) return "/admin/projets"
  if (/^\/admin\/messages\/[^/]+/.test(pathname)) return "/admin/messages"
  return null
}

/** Focus screens (editor, preview) replace the bottom bar by their own action bar. */
export const isFocusRoute = (pathname) => /^\/admin\/projets\/(nouveau|[^/]+)(\/|$)/.test(pathname)

const isActive = (pathname, item) => {
  const href = item.href.split("#")[0]
  return item.exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)
}

const countLabel = (count, one, many) => `${count} ${count > 1 ? many : one}`

function CountBadge({ count, kind, className }) {
  if (!count) return null
  return (
    <span className={cx("rounded-full bg-accent px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white tabular-nums", className)}>
      {count > 99 ? "99+" : count}
      <span className="sr-only"> {kind === "unread" ? (count > 1 ? "non lus" : "non lu") : count > 1 ? "à examiner" : "à examiner"}</span>
    </span>
  )
}

/* ---------- Desktop sidebar ---------- */

function Sidebar({ pathname, email, counts, collapsed, onToggle }) {
  return (
    <div className="flex h-full flex-col">
      <div className={cx("flex h-16 shrink-0 items-center gap-3", collapsed ? "justify-center px-2" : "px-5")}>
        <Logo variant="white" className="h-8 w-8" />
        {!collapsed && (
          <div className="leading-tight">
            <p className="font-heading text-sm font-bold text-white">PS Admin</p>
            <p className="text-xs text-white/50">Paterne SEKA</p>
          </div>
        )}
      </div>

      <nav aria-label="Navigation de l'administration" className={cx("flex-1 space-y-6 overflow-y-auto py-4", collapsed ? "px-2" : "px-3")}>
        {NAV.map((group, index) => (
          <div key={group.title ?? index}>
            {group.title &&
              (collapsed ? (
                <hr className="mx-2 mb-2 border-white/10" />
              ) : (
                <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/40">{group.title}</p>
              ))}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item)
                const Icon = item.icon
                const count = item.badge ? counts[item.badge] : 0
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? item.label : undefined}
                      className={cx(
                        "admin-press group relative flex min-h-10 items-center gap-3 rounded-lg py-2 text-sm font-medium",
                        collapsed ? "justify-center px-2" : "px-3",
                        active ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/6 hover:text-white"
                      )}
                    >
                      <Icon size={18} aria-hidden="true" className={active ? "text-accent-light" : "text-white/50 group-hover:text-white/80"} />
                      <span className={collapsed ? "sr-only" : "flex-1"}>{item.label}</span>
                      <CountBadge count={count} kind={item.badge} className={collapsed ? "absolute -right-0.5 -top-0.5 px-1" : ""} />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className={cx("shrink-0 space-y-1 border-t border-white/10", collapsed ? "p-2" : "p-3")}>
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          title={collapsed ? "Voir le portfolio (nouvel onglet)" : undefined}
          className={cx("admin-press flex min-h-10 items-center gap-3 rounded-lg py-2 text-sm font-medium text-white/65 hover:bg-white/6 hover:text-white", collapsed ? "justify-center px-2" : "px-3")}
        >
          <ExternalLink size={18} aria-hidden="true" className="text-white/50" />
          <span className={collapsed ? "sr-only" : ""}>Voir le portfolio</span>
          <span className="sr-only">(nouvel onglet)</span>
        </a>
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={collapsed}
          title={collapsed ? "Déplier le menu" : undefined}
          className={cx("admin-press flex min-h-10 w-full items-center gap-3 rounded-lg py-2 text-sm font-medium text-white/65 hover:bg-white/6 hover:text-white", collapsed ? "justify-center px-2" : "px-3")}
        >
          {collapsed ? <PanelLeftOpen size={18} aria-hidden="true" className="text-white/50" /> : <PanelLeftClose size={18} aria-hidden="true" className="text-white/50" />}
          <span className={collapsed ? "sr-only" : ""}>{collapsed ? "Déplier le menu" : "Réduire le menu"}</span>
        </button>
        <div className={cx("flex items-center gap-3 rounded-lg py-2", collapsed ? "flex-col px-0" : "px-3")}>
          <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-institutional text-xs font-bold uppercase text-white">
            {email?.[0] ?? "A"}
          </span>
          {!collapsed && (
            <p className="min-w-0 flex-1 truncate text-xs text-white/60" title={email}>
              {email}
            </p>
          )}
          <LogoutButton iconOnly className="admin-press inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white" />
        </div>
      </div>
    </div>
  )
}

/* ---------- Mobile ---------- */

function TopBar({ pathname, counts }) {
  const parent = parentOf(pathname)
  const title = TITLES.find(([pattern]) => pattern.test(pathname))?.[1] ?? "PS Admin"
  const home = pathname === "/admin"
  return (
    <header className="admin-topbar sticky top-0 z-30 bg-navy text-white lg:hidden">
      <div className="flex h-(--admin-topbar-h) items-center gap-2">
        {parent ? (
          <Link href={parent} aria-label="Retour" className="admin-press inline-flex h-11 w-11 items-center justify-center rounded-full text-white/85 hover:bg-white/10">
            <ChevronLeft size={24} aria-hidden="true" />
          </Link>
        ) : (
          <span className="flex h-11 w-11 items-center justify-center">
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-linear-to-br from-[#1d4f9e] to-institutional">
              <Logo variant="white" className="h-4.5 w-4.5" />
            </span>
          </span>
        )}
        <p className="min-w-0 flex-1 truncate font-heading text-[17px] font-semibold">{home ? "PS Admin" : title}</p>
        <Link
          href="/admin/parametres#notifications"
          aria-label={counts.unread + counts.detected > 0 ? `Notifications — ${countLabel(counts.unread + counts.detected, "élément à traiter", "éléments à traiter")}` : "Notifications"}
          className="admin-press relative inline-flex h-11 w-11 items-center justify-center rounded-full text-white/85 hover:bg-white/10"
        >
          <Bell size={21} aria-hidden="true" />
          {counts.unread + counts.detected > 0 && <span aria-hidden="true" className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-accent-light ring-2 ring-navy" />}
        </Link>
      </div>
    </header>
  )
}

function BottomNav({ pathname, counts, moreOpen, onMore }) {
  const tabIndex = TABS.findIndex((tab) => isActive(pathname, tab))
  const activeIndex = moreOpen ? 4 : tabIndex === -1 ? 4 : tabIndex
  return (
    <nav aria-label="Navigation principale" className="admin-bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-gray-200/80 bg-white/95 backdrop-blur-md lg:hidden">
      <div className="relative grid h-(--admin-nav-h) grid-cols-5">
        <span aria-hidden="true" className="admin-nav-indicator" style={{ "--i": activeIndex }} />
        {TABS.map((tab, index) => {
          const active = index === activeIndex
          const Icon = tab.icon
          const count = tab.badge ? counts[tab.badge] : 0
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={tab === TABS[tabIndex] && !moreOpen ? "page" : undefined}
              className={cx("admin-nav-item admin-press relative flex flex-col items-center justify-center gap-1 pt-1 text-[11px] font-medium", active ? "text-accent" : "text-navy/60")}
            >
              <span className="relative flex h-8 items-center justify-center">
                <Icon size={22} strokeWidth={active ? 2.25 : 1.9} aria-hidden="true" />
                <CountBadge count={count} kind={tab.badge} className="absolute -right-3 -top-0.5 min-w-4.5 px-1 text-center ring-2 ring-white" />
              </span>
              {tab.label}
            </Link>
          )
        })}
        <button
          type="button"
          onClick={onMore}
          aria-expanded={moreOpen}
          aria-controls="admin-more"
          aria-current={tabIndex === -1 && !moreOpen ? "page" : undefined}
          className={cx("admin-nav-item admin-press flex flex-col items-center justify-center gap-1 pt-1 text-[11px] font-medium", activeIndex === 4 ? "text-accent" : "text-navy/60")}
        >
          <span className="flex h-8 items-center justify-center">
            <Menu size={22} aria-hidden="true" />
          </span>
          Plus
        </button>
      </div>
    </nav>
  )
}

function MoreSheet({ open, onClose, pathname, email }) {
  const installMode = useInstallMode()
  const { installed } = usePwa()
  return (
    <BottomSheet open={open} onClose={onClose} title="Plus" id="admin-more">
      <ul className="grid grid-cols-3 gap-2">
        {MORE.map((item) => {
          const Icon = item.icon
          const active = !item.href.includes("#") && isActive(pathname, item)
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "admin-press flex min-h-20 flex-col items-center justify-center gap-2 rounded-2xl px-1 py-3 text-center text-xs font-medium",
                  active ? "bg-accent/10 text-accent" : "bg-gray-50 text-navy hover:bg-gray-100"
                )}
              >
                <Icon size={22} aria-hidden="true" className={active ? "" : "text-navy/70"} />
                {item.label}
              </Link>
            </li>
          )
        })}
      </ul>

      <div className="mt-4 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200">
        {(installMode === "prompt" || installMode === "ios") && (
          <InstallButton
            onDone={onClose}
            className="admin-press flex min-h-13 w-full items-center gap-3 px-4 text-left text-sm font-medium text-navy hover:bg-gray-50 [&>svg]:text-accent"
          >
            Installer l&apos;application
          </InstallButton>
        )}
        {installMode === "installed" && (
          <p className="flex min-h-13 items-center gap-3 px-4 text-sm text-navy/70">
            <Smartphone size={18} aria-hidden="true" className="text-emerald-600" />
            Application installée
          </p>
        )}
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="admin-press flex min-h-13 items-center gap-3 px-4 text-sm font-medium text-navy hover:bg-gray-50"
        >
          <ExternalLink size={18} aria-hidden="true" className="text-navy/60" />
          Voir le portfolio
          <span className="ml-auto text-xs font-normal text-navy/50">{installed ? "Navigateur" : "Nouvel onglet"}</span>
        </a>
        <div className="flex min-h-13 items-center gap-3 px-4">
          <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-institutional text-xs font-bold uppercase text-white">
            {email?.[0] ?? "A"}
          </span>
          <p className="min-w-0 flex-1 truncate text-xs text-navy/60">{email}</p>
          <LogoutButton className="admin-press inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-red-600 hover:bg-red-50" label="Déconnexion" />
        </div>
      </div>
    </BottomSheet>
  )
}

/* ---------- Shell ---------- */

/** Collapsed sidebar: a per-device UI preference (localStorage), read without hydration mismatch. */
const SIDEBAR_EVENT = "ps-admin:sidebar"
function subscribeSidebar(listener) {
  window.addEventListener(SIDEBAR_EVENT, listener)
  return () => window.removeEventListener(SIDEBAR_EVENT, listener)
}
const useSidebarCollapsed = () =>
  useSyncExternalStore(subscribeSidebar, () => Boolean(prefs.get("sidebar-collapsed", false)), () => false)

export default function AdminShell({ children, email, unread = 0, detected = 0 }) {
  const pathname = usePathname() ?? "/admin"
  const [moreOpen, setMoreOpen] = useState(false)
  const [moreAt, setMoreAt] = useState(pathname)
  const collapsed = useSidebarCollapsed()
  const counts = { unread, detected }
  const focus = isFocusRoute(pathname)

  // Close the "Plus" sheet after a navigation (state adjusted during render, no effect).
  if (moreOpen && moreAt !== pathname) setMoreOpen(false)

  // App icon badge: real counts only (unread messages + projects to review).
  useEffect(() => {
    if (!("setAppBadge" in navigator)) return
    const total = unread + detected
    ;(total > 0 ? navigator.setAppBadge(total) : navigator.clearAppBadge()).catch(() => undefined)
  }, [unread, detected])

  // Virtual keyboard: hide the bottom bar while a text field has the focus on touch screens.
  useEffect(() => {
    const coarse = window.matchMedia?.("(pointer: coarse)")
    const isField = (el) =>
      el instanceof HTMLElement &&
      (el.isContentEditable || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || (el.tagName === "INPUT" && !["checkbox", "radio", "button", "submit", "file", "range", "color", "reset"].includes(el.type)))
    const onFocusIn = (event) => {
      if (coarse?.matches && isField(event.target)) document.documentElement.setAttribute("data-admin-kbd", "")
    }
    const onFocusOut = () => {
      setTimeout(() => {
        if (!isField(document.activeElement)) document.documentElement.removeAttribute("data-admin-kbd")
      }, 50)
    }
    document.addEventListener("focusin", onFocusIn)
    document.addEventListener("focusout", onFocusOut)
    return () => {
      document.removeEventListener("focusin", onFocusIn)
      document.removeEventListener("focusout", onFocusOut)
      document.documentElement.removeAttribute("data-admin-kbd")
    }
  }, [])

  const toggleCollapsed = () => {
    prefs.set("sidebar-collapsed", !collapsed)
    window.dispatchEvent(new Event(SIDEBAR_EVENT))
  }

  return (
    <div className="min-h-dvh bg-[#f5f6f8]" data-sidebar={collapsed ? "collapsed" : "expanded"}>
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-80 focus:rounded-lg focus:bg-navy focus:px-4 focus:py-2 focus:text-white"
      >
        Aller au contenu
      </a>

      {/* Desktop sidebar (≥ 1024 px), collapsible to an icon rail. */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-(--admin-sidebar-w) bg-navy transition-[width] duration-(--pm-duration-component) ease-(--pm-ease-expo) lg:block">
        <Sidebar pathname={pathname} email={email} counts={counts} collapsed={collapsed} onToggle={toggleCollapsed} />
      </aside>

      <TopBar pathname={pathname} counts={counts} />

      <main
        id="admin-main"
        tabIndex={-1}
        data-admin-focus={focus ? "" : undefined}
        className="admin-main outline-none transition-[padding] duration-(--pm-duration-component) ease-(--pm-ease-expo) lg:pl-(--admin-sidebar-w)"
      >
        <div key={pathname} className="admin-page-enter mx-auto w-full max-w-6xl py-5 pl-[max(1rem,var(--safe-left))] pr-[max(1rem,var(--safe-right))] sm:px-6 sm:py-8 lg:px-10 lg:py-10">
          {children}
        </div>
      </main>

      {!focus && (
        <BottomNav
          pathname={pathname}
          counts={counts}
          moreOpen={moreOpen}
          onMore={() => {
            setMoreAt(pathname)
            setMoreOpen(true)
          }}
        />
      )}
      <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} pathname={pathname} email={email} />
    </div>
  )
}
