"use client"

import { useState, useTransition } from "react"
import toast from "react-hot-toast"
import { Search, Trash2 } from "lucide-react"
import { Badge, Button, Card, CardHeader } from "../../_ui/primitives"
import { useConfirm } from "../../_ui/overlays"
import { deleteOrphanFilesAction, findOrphanFilesAction } from "../../../../lib/actions/media"

const size = (bytes) => (bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} Mo` : `${Math.max(1, Math.round(bytes / 1024))} Ko`)

/**
 * Lists stored files that nothing references (project screenshots, library,
 * profile, settings, case study texts, revisions) and are older than 24 h.
 * Nothing is deleted without an explicit confirmation.
 */
export default function OrphanCleanup() {
  const [orphans, setOrphans] = useState(null)
  const [pending, start] = useTransition()
  const { ask, dialog } = useConfirm()

  const scan = () =>
    start(async () => {
      const result = await findOrphanFilesAction()
      if (result.error) toast.error(result.error)
      else setOrphans(result.orphans)
    })

  const remove = () =>
    ask({
      title: `Supprimer ${orphans.length} fichier${orphans.length > 1 ? "s" : ""} inutilisé${orphans.length > 1 ? "s" : ""} ?`,
      description: "Chaque fichier est vérifié une nouvelle fois avant suppression : un fichier encore utilisé n'est jamais supprimé. Cette action est irréversible.",
      confirmLabel: "Supprimer",
      onConfirm: () =>
        start(async () => {
          const result = await deleteOrphanFilesAction(orphans.map((file) => file.ref))
          toast.success(`${result.count} fichier${result.count > 1 ? "s" : ""} supprimé${result.count > 1 ? "s" : ""}.`)
          setOrphans(null)
        }),
    })

  const total = (orphans ?? []).reduce((sum, file) => sum + (file.size ?? 0), 0)
  return (
    <Card className="mt-6" aria-labelledby="orphans">
      <CardHeader
        id="orphans"
        title="Fichiers inutilisés"
        description="Fichiers du stockage qui ne sont plus utilisés nulle part depuis plus de 24 heures."
        actions={
          <Button variant="secondary" size="sm" onClick={scan} pending={pending && !orphans} pendingLabel="Analyse…">
            <Search size={15} aria-hidden="true" />
            Rechercher
          </Button>
        }
      />
      {orphans && (
        <div className="space-y-3 px-5 py-4 sm:px-6">
          {orphans.length === 0 ? (
            <p className="text-sm text-navy/70">Aucun fichier inutilisé.</p>
          ) : (
            <>
              <p className="text-sm text-navy/70">
                {orphans.length} fichier{orphans.length > 1 ? "s" : ""} · {size(total)}
              </p>
              <ul className="max-h-64 divide-y divide-gray-100 overflow-y-auto rounded-lg border border-gray-200 text-sm">
                {orphans.map((file) => (
                  <li key={file.ref} className="flex items-center gap-2 px-3 py-2">
                    <span className="min-w-0 flex-1 truncate font-mono text-xs text-navy/80">{file.name}</span>
                    {file.private && <Badge tone="neutral">Privé</Badge>}
                    <span className="text-xs text-navy/65">{size(file.size)}</span>
                  </li>
                ))}
              </ul>
              <Button variant="danger" size="sm" onClick={remove} pending={pending} pendingLabel="Suppression…">
                <Trash2 size={15} aria-hidden="true" />
                Supprimer ces fichiers
              </Button>
            </>
          )}
        </div>
      )}
      {dialog}
    </Card>
  )
}
