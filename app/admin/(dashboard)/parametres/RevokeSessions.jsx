"use client"

import { useState, useTransition } from "react"
import { ShieldOff } from "lucide-react"
import { Button } from "../../_ui/primitives"
import { ConfirmDialog } from "../../_ui/overlays"
import { revokeAllSessionsAction } from "../../../../lib/auth/actions"
import { clearLocalAdminData } from "../../_pwa/store"

/** "Lost phone" action: ends every session and push subscription of the account. */
export default function RevokeSessions() {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  return (
    <>
      <Button variant="dangerGhost" onClick={() => setOpen(true)}>
        <ShieldOff size={16} aria-hidden="true" />
        Déconnecter tous les appareils
      </Button>
      <ConfirmDialog
        open={open}
        title="Déconnecter tous les appareils ?"
        description="Toutes les sessions sont fermées, y compris celle-ci (navigateurs et applications installées), et les notifications de tous les appareils sont désactivées. Utile en cas de perte d'un téléphone. Aucune donnée n'est supprimée."
        confirmLabel="Tout déconnecter"
        pending={pending}
        onCancel={() => setOpen(false)}
        onConfirm={() =>
          startTransition(async () => {
            await clearLocalAdminData()
            const result = await revokeAllSessionsAction()
            if (result?.success) window.location.replace("/admin/login?revoked=1")
          })
        }
      />
    </>
  )
}
