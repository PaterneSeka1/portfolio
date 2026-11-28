"use client"

import { useRef, useState } from "react"
import { Loader2, LogOut } from "lucide-react"
import { clearLocalAdminData } from "./store"

/**
 * Logout: clears what PS Admin may have left on the device (session storage,
 * badge, runtime caches), then posts natively to /admin/deconnexion — a full
 * navigation, so no private page survives in memory or behind the back button.
 */
export default function LogoutButton({ className, children, iconOnly = false, label = "Se déconnecter" }) {
  const formRef = useRef(null)
  const [pending, setPending] = useState(false)

  const onSubmit = async (event) => {
    if (pending) {
      event.preventDefault()
      return
    }
    event.preventDefault()
    setPending(true)
    await Promise.race([clearLocalAdminData(), new Promise((resolve) => setTimeout(resolve, 800))])
    formRef.current?.submit()
  }

  return (
    <form ref={formRef} method="post" action="/admin/deconnexion" onSubmit={onSubmit}>
      <button type="submit" aria-label={iconOnly ? label : undefined} title={iconOnly ? label : undefined} className={className} disabled={pending}>
        {pending ? <Loader2 size={17} aria-hidden="true" className="animate-spin" /> : <LogOut size={17} aria-hidden="true" />}
        {!iconOnly && (children ?? label)}
      </button>
    </form>
  )
}
