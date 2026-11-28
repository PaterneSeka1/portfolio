"use client"

import { useActionState, useState } from "react"
import Link from "next/link"
import { AlertCircle, ArrowUpRight, Eye, EyeOff, Info, WifiOff } from "lucide-react"
import Logo from "../../_components/Logo"
import { loginAction } from "../../../lib/auth/actions"
import { Button, TextInput, cx, inputBase } from "../_ui/primitives"
import { usePwa } from "../_pwa/store"

export default function LoginForm({ next, notice }) {
  const [state, formAction, isPending] = useActionState(loginAction, null)
  const [showPassword, setShowPassword] = useState(false)
  const { online, installed } = usePwa()
  const fieldErrors = state?.fieldErrors ?? {}

  return (
    <div className="flex min-h-dvh flex-col bg-navy lg:items-center lg:justify-center lg:bg-[#f5f6f8] lg:px-4 lg:py-10">
      {/* Brand header: full bleed on mobile (under the status bar), compact on desktop. */}
      <header
        className="flex flex-col items-center px-6 pb-10 text-center text-white lg:pb-8 lg:pt-0! lg:text-navy"
        style={{ paddingTop: "calc(var(--safe-top) + 3rem)" }}
      >
        <span className="admin-pop flex h-16 w-16 items-center justify-center rounded-[22px] bg-linear-to-br from-[#1d4f9e] to-institutional shadow-lg shadow-black/25 lg:h-14 lg:w-14 lg:rounded-2xl">
          <Logo variant="white" className="h-9 w-9 lg:h-8 lg:w-8" />
        </span>
        <h1 className="mt-5 font-heading text-2xl font-bold">PS Admin</h1>
        <p className="mt-1.5 text-sm text-white/75 lg:text-navy/70">Espace d&apos;administration du portfolio</p>
      </header>

      <main
        className="admin-page-enter flex-1 rounded-t-[28px] bg-[#f5f6f8] px-5 pt-7 lg:w-full lg:max-w-[400px] lg:flex-none lg:rounded-none lg:bg-transparent lg:p-0!"
        style={{ paddingBottom: "calc(var(--safe-bottom) + 1.5rem)" }}
      >
        <div className="mx-auto w-full max-w-[400px]">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8">
            {notice && !state && (
              <p
                role="status"
                className={cx(
                  "mb-5 flex gap-2.5 rounded-lg px-3.5 py-3 text-sm",
                  notice.tone === "warning" ? "bg-amber-50 text-amber-900" : "bg-blue-50 text-blue-900"
                )}
              >
                <Info size={18} className="mt-px shrink-0" aria-hidden="true" />
                {notice.text}
              </p>
            )}
            {state?.error && (
              <p role="alert" className="mb-5 flex gap-2.5 rounded-lg bg-red-50 px-3.5 py-3 text-sm text-red-800">
                <AlertCircle size={18} className="mt-px shrink-0" aria-hidden="true" />
                {state.error}
              </p>
            )}
            {!online && (
              <p role="status" className="mb-5 flex gap-2.5 rounded-lg bg-gray-100 px-3.5 py-3 text-sm text-navy/80">
                <WifiOff size={18} className="mt-px shrink-0" aria-hidden="true" />
                Connexion impossible hors ligne : la vérification se fait toujours sur le serveur.
              </p>
            )}

            <form action={formAction} className="space-y-5" noValidate>
              <input type="hidden" name="next" value={next} />
              <TextInput
                name="email"
                type="email"
                label="E-mail"
                autoComplete="username"
                inputMode="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
                required
                defaultValue={state?.email ?? ""}
                error={fieldErrors.email}
              />

              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-navy">
                  Mot de passe <span className="text-red-600" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    enterKeyHint="go"
                    required
                    aria-invalid={fieldErrors.password ? "true" : undefined}
                    aria-describedby={fieldErrors.password ? "password-error" : undefined}
                    className={cx(inputBase, "pr-12")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-navy/50 hover:text-navy"
                  >
                    {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p id="password-error" className="mt-1.5 text-sm text-red-600">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <label htmlFor="remember" className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg">
                <input id="remember" name="remember" type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 rounded border-gray-300 accent-accent" />
                <span className="text-sm">
                  <span className="block font-medium text-navy">Rester connecté 30 jours</span>
                  <span className="block text-xs text-navy/65">Sur cet appareil uniquement. Sinon, la session se termine après 12 heures.</span>
                </span>
              </label>

              <Button type="submit" size="lg" className="w-full" pending={isPending} pendingLabel="Connexion…" disabled={!online}>
                Se connecter
              </Button>
            </form>
          </div>

          <Link
            href="/"
            target={installed ? "_blank" : undefined}
            rel={installed ? "noopener noreferrer" : undefined}
            className="mx-auto mt-6 flex min-h-11 w-fit items-center gap-1.5 rounded px-2 text-sm text-navy/70 hover:text-navy"
          >
            Voir le portfolio
            <ArrowUpRight size={15} aria-hidden="true" />
            {installed && <span className="sr-only">(s&apos;ouvre dans le navigateur)</span>}
          </Link>
        </div>
      </main>
    </div>
  )
}
