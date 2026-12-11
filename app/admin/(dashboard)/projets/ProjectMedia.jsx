"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { ArrowDown, ArrowUp, Camera, CheckCircle2, GripVertical, ImagePlus, Library, Loader2, RefreshCw, RotateCcw, Star, Trash2, Upload, XCircle } from "lucide-react"
import { Badge, Button, FormSection, IconButton, cx, inputBase } from "../../_ui/primitives"
import { Sheet, useAction, useConfirm } from "../../_ui/overlays"
import {
  addProjectImageAction,
  attachMediaToProjectAction,
  deleteProjectImageAction,
  moveProjectImageAction,
  reorderProjectImagesAction,
  replaceProjectImageAction,
  updateProjectImageAction,
} from "@/features/projects/actions/images"
import { UPLOAD_MAX_BYTES, fileKey, needsPreparation, prepareImage } from "@/features/media/client/image-prep"
import { markBusy } from "../../_pwa/store"

const MAX_SIZE = UPLOAD_MAX_BYTES
const TYPES = ["image/png", "image/jpeg", "image/webp"]
const DEVICES = [
  { value: "", label: "Appareil : auto" },
  { value: "desktop", label: "Ordinateur" },
  { value: "mobile", label: "Mobile" },
]

function checkFile(file) {
  // Heavy phone photos and other image formats are prepared on the device (features/media/client/image-prep.js).
  if (needsPreparation(file)) return null
  if (!TYPES.includes(file.type)) return "Format non pris en charge (PNG, JPEG ou WebP)."
  if (file.size > MAX_SIZE) return `Image trop lourde (${(file.size / 1024 / 1024).toFixed(1)} Mo, 4 Mo maximum).`
  return null
}

const STATUS_TEXT = { waiting: "En attente", preparing: "Préparation de l'image…", uploading: "Envoi…", done: "Ajoutée" }

/** Alt text proposed for a bulk upload, to review afterwards (never empty). */
const defaultAlt = (title, index) => `Capture d'écran ${index} — ${title || "projet"}`

function moveInArray(list, id, delta) {
  const next = [...list]
  const index = next.indexOf(id)
  const target = index + delta
  if (index < 0 || target < 0 || target >= next.length) return next
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}

function UploadQueue({ queue, onRetry, busy }) {
  if (!queue.length) return null
  const finished = queue.filter((item) => item.status === "done" || item.status === "error").length
  const failed = queue.filter((item) => item.status === "error" && item.retryable)
  return (
    <div className="space-y-2.5 rounded-lg border border-gray-200 bg-white p-3">
      <div className="flex items-center justify-between gap-3 text-xs text-navy/70">
        <span aria-live="polite">
          {busy ? `Envoi ${Math.min(finished + 1, queue.length)} sur ${queue.length}` : `${queue.filter((item) => item.status === "done").length} sur ${queue.length} ajoutée${queue.length > 1 ? "s" : ""}`}
        </span>
        {!busy && failed.length > 0 && (
          <button type="button" onClick={onRetry} className="admin-press inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 font-semibold text-accent hover:bg-accent/5">
            <RotateCcw size={14} aria-hidden="true" />
            Réessayer ({failed.length})
          </button>
        )}
      </div>
      <div
        className="admin-progress"
        role="progressbar"
        aria-label="Progression des envois"
        aria-valuemin={0}
        aria-valuemax={queue.length}
        aria-valuenow={finished}
      >
        <span style={{ width: `${(finished / queue.length) * 100}%` }} />
      </div>
      <ul className="space-y-1.5">
        {queue.map((item) => (
          <li key={item.key} className="flex items-center gap-2.5 text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {item.thumb ? <img src={item.thumb} alt="" className="h-9 w-9 shrink-0 rounded-md bg-gray-100 object-cover" /> : <span className="h-9 w-9 shrink-0 rounded-md bg-gray-100" />}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-navy/80">{item.name}</span>
              <span className={cx("block text-xs", item.status === "error" ? "text-red-600" : "text-navy/60")}>{item.status === "error" ? item.error : STATUS_TEXT[item.status]}</span>
            </span>
            {(item.status === "uploading" || item.status === "preparing") && <Loader2 size={16} aria-hidden="true" className="shrink-0 animate-spin text-accent" />}
            {item.status === "waiting" && <span className="h-4 w-4 shrink-0 rounded-full border-2 border-gray-300" aria-hidden="true" />}
            {item.status === "done" && <CheckCircle2 size={16} aria-hidden="true" className="admin-pop shrink-0 text-emerald-600" />}
            {item.status === "error" && <XCircle size={16} aria-hidden="true" className="shrink-0 text-red-600" />}
          </li>
        ))}
      </ul>
    </div>
  )
}

function LibraryPicker({ open, onClose, library, onPick }) {
  return (
    <Sheet open={open} onClose={onClose} title="Réutiliser une image de la médiathèque" description="L'image reste dans la médiathèque ; elle est seulement ajoutée aux captures.">
      {library.length === 0 ? (
        <p className="text-sm text-navy/70">La médiathèque ne contient pas d&apos;image utilisable (PNG, JPEG ou WebP).</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3">
          {library.map((media) => (
            <li key={media.id}>
              <button
                type="button"
                onClick={() => onPick(media.id)}
                className="block w-full overflow-hidden rounded-lg border border-gray-200 text-left hover:border-accent focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-none"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={media.url} alt="" className="aspect-16/10 w-full bg-gray-100 object-cover object-top" loading="lazy" />
                <span className="block truncate px-2 py-1.5 text-xs text-navy/70">{media.alt || "Sans description"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  )
}

/**
 * Screenshots of a project. Rendered inside the project form, so it uses no
 * <form> of its own: fields have no name and changes are saved immediately.
 * New screenshots are stored privately until the project is published.
 */
export default function ProjectMedia({ projectId, projectTitle, images, library = [] }) {
  const router = useRouter()
  const { run } = useAction()
  const { ask, dialog } = useConfirm()
  const inputRef = useRef(null)
  const cameraRef = useRef(null)
  const replaceRef = useRef(null)
  const replaceTarget = useRef(null)
  const [queue, setQueue] = useState([])
  const [busy, setBusy] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [order, setOrder] = useState(() => images.map((image) => image.id))
  const [dragId, setDragId] = useState(null)
  const [picker, setPicker] = useState(false)
  const imagesKey = images.map((image) => image.id).join("|")

  // The server order wins after each refresh (state adjusted during render, no effect).
  const [syncedKey, setSyncedKey] = useState(imagesKey)
  if (syncedKey !== imagesKey) {
    setSyncedKey(imagesKey)
    setOrder(images.map((image) => image.id))
  }
  const byId = Object.fromEntries(images.map((image) => [image.id, image]))
  const ordered = order.map((id) => byId[id]).filter(Boolean)

  const uploadFiles = useCallback(
    async (fileList) => {
      // The same file picked twice in one selection is sent once.
      const seen = new Set()
      const files = [...fileList].filter((file) => {
        const key = fileKey(file)
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      if (!files.length || busy) return
      if (!navigator.onLine) {
        toast.error("Hors connexion : les captures pourront être envoyées quand le réseau sera revenu.")
        return
      }
      setQueue((current) => {
        current.forEach((item) => item.thumb && URL.revokeObjectURL(item.thumb))
        return []
      })
      const items = files.map((file, index) => {
        const error = checkFile(file)
        return { key: `${Date.now()}-${index}`, name: file.name || `Capture ${index + 1}`, file, status: error ? "error" : "waiting", error, retryable: false, thumb: URL.createObjectURL(file) }
      })
      setQueue(items)
      setBusy(true)
      markBusy("project-upload", true)
      const update = (key, patch) => setQueue((current) => current.map((q) => (q.key === key ? { ...q, ...patch } : q)))
      let added = 0
      let warned = false
      try {
        for (const item of items) {
          if (item.error) continue
          let file = item.file
          if (needsPreparation(file)) {
            update(item.key, { status: "preparing" })
            const prepared = await prepareImage(file)
            if (prepared.error) {
              update(item.key, { status: "error", error: prepared.error })
              continue
            }
            file = prepared.file
          }
          update(item.key, { status: "uploading" })
          const data = new FormData()
          data.set("file", file)
          data.set("alt", defaultAlt(projectTitle, images.length + added + 1))
          let result
          try {
            result = await addProjectImageAction(projectId, null, data)
          } catch {
            result = { error: navigator.onLine ? "Envoi interrompu (serveur indisponible)." : "Envoi interrompu : connexion perdue.", retryable: true }
          }
          // Success is shown only once the server has confirmed the upload.
          if (!result || result.error) {
            update(item.key, { status: "error", error: result?.error ?? "Réponse inattendue du serveur.", retryable: result?.retryable ?? true })
            continue
          }
          if (result.warning && !warned) {
            warned = true
            toast(result.message, { icon: "⚠️", duration: 8000 })
          }
          added += 1
          update(item.key, { status: "done" })
        }
      } finally {
        setBusy(false)
        markBusy("project-upload", false)
      }
      if (added) {
        toast.success(added > 1 ? `${added} captures ajoutées. Vérifiez leurs textes alternatifs.` : "Capture ajoutée. Vérifiez son texte alternatif.")
        router.refresh()
      }
      setTimeout(() => setQueue((current) => current.filter((q) => q.status === "error")), 4000)
    },
    [busy, images.length, projectId, projectTitle, router]
  )

  const retryFailed = () => uploadFiles(queue.filter((item) => item.status === "error" && item.retryable).map((item) => item.file))

  // Paste screenshots from the clipboard anywhere on the editor page (not inside a text field).
  useEffect(() => {
    const onPaste = (event) => {
      const files = [...(event.clipboardData?.files ?? [])].filter((file) => file.type.startsWith("image/"))
      if (!files.length) return
      const target = event.target
      if (target instanceof HTMLElement && (target.tagName === "TEXTAREA" || (target.tagName === "INPUT" && target.type !== "file"))) return
      event.preventDefault()
      uploadFiles(files)
    }
    window.addEventListener("paste", onPaste)
    return () => window.removeEventListener("paste", onPaste)
  }, [uploadFiles])

  const saveOrder = (next) => {
    setOrder(next)
    run(() => reorderProjectImagesAction(projectId, next), { success: "Ordre des captures enregistré." })
  }
  const onDropItem = (targetId) => {
    if (!dragId || dragId === targetId) return
    const next = order.filter((id) => id !== dragId)
    next.splice(next.indexOf(targetId), 0, dragId)
    setDragId(null)
    saveOrder(next)
  }
  const saveField = (image, field, value) => {
    if ((image[field] ?? "") === value) return
    run(() => updateProjectImageAction(projectId, image.id, { [field]: value }), { success: "Capture mise à jour." })
  }

  return (
    <FormSection
      id="media-section"
      title="Captures"
      description="La première image sert de couverture. Les captures restent privées tant que le projet n'est pas publié. Anonymisez noms, e-mails, montants et données personnelles avant l'envoi."
    >
      {/* Edits here are saved immediately and must not mark the project form as edited. */}
      <div className="space-y-5" onChange={(event) => event.stopPropagation()}>
        <div
          onDragOver={(event) => {
            if (!event.dataTransfer.types.includes("Files")) return
            event.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(event) => {
            if (!event.dataTransfer.files?.length) return
            event.preventDefault()
            setDragOver(false)
            uploadFiles(event.dataTransfer.files)
          }}
          className={cx("rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors", dragOver ? "border-accent bg-accent/5" : "border-gray-300 bg-gray-50/60")}
        >
          <Upload size={22} aria-hidden="true" className="mx-auto text-navy/40" />
          <p className="admin-pointer-fine mt-2 text-sm font-medium text-navy">Glissez vos captures ici, collez-les (Ctrl+V) ou</p>
          <p className="admin-pointer-coarse mt-2 text-sm font-medium text-navy">Ajoutez vos captures depuis la galerie, l&apos;appareil photo ou vos fichiers</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Button size="sm" onClick={() => inputRef.current?.click()} pending={busy} pendingLabel="Envoi en cours…">
              <ImagePlus size={15} aria-hidden="true" />
              Choisir des images
            </Button>
            <Button size="sm" variant="secondary" className="admin-pointer-coarse" onClick={() => cameraRef.current?.click()} disabled={busy}>
              <Camera size={15} aria-hidden="true" />
              Prendre une photo
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setPicker(true)} disabled={busy}>
              <Library size={15} aria-hidden="true" />
              Depuis la médiathèque
            </Button>
          </div>
          <p className="mt-2 text-xs text-navy/65">
            PNG, JPEG ou WebP — 4 Mo max. par image. Optimisées automatiquement (WebP, métadonnées retirées) sans perte de netteté des textes.
          </p>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={TYPES.join(",")}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => {
              uploadFiles(event.target.files ?? [])
              event.target.value = ""
            }}
          />
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => {
              uploadFiles(event.target.files ?? [])
              event.target.value = ""
            }}
          />
          <input
            ref={replaceRef}
            type="file"
            accept={TYPES.join(",")}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={async (event) => {
              let file = event.target.files?.[0]
              event.target.value = ""
              const imageId = replaceTarget.current
              if (!file || !imageId) return
              const error = checkFile(file)
              if (error) {
                toast.error(error)
                return
              }
              if (needsPreparation(file)) {
                const prepared = await prepareImage(file)
                if (prepared.error) {
                  toast.error(prepared.error)
                  return
                }
                file = prepared.file
              }
              const data = new FormData()
              data.set("file", file)
              run(() => replaceProjectImageAction(projectId, imageId, data), { success: "Capture remplacée." })
            }}
          />
        </div>
        <UploadQueue queue={queue} onRetry={retryFailed} busy={busy} />

        {ordered.length > 0 ? (
          <ul className="grid gap-4 sm:grid-cols-2">
            {ordered.map((image, index) => (
              <li
                key={image.id}
                draggable
                onDragStart={(event) => {
                  setDragId(image.id)
                  event.dataTransfer.effectAllowed = "move"
                }}
                onDragOver={(event) => {
                  if (dragId) event.preventDefault()
                }}
                onDrop={(event) => {
                  if (!dragId) return
                  event.preventDefault()
                  onDropItem(image.id)
                }}
                onDragEnd={() => setDragId(null)}
                className={cx("overflow-hidden rounded-lg border border-gray-200 bg-white transition-shadow", dragId === image.id && "opacity-50 ring-2 ring-accent/40")}
              >
                <div className="relative aspect-16/10 bg-gray-100">
                  {/* Admin preview: private screenshots use a signed URL. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image.previewUrl} alt={image.alt ?? ""} loading="lazy" className="h-full w-full object-cover object-top" />
                  <span className="absolute left-2 top-2 flex flex-wrap gap-1">
                    {index === 0 && <Badge tone="accent">Couverture</Badge>}
                    {image.private && <Badge tone="neutral">Privée tant que non publiée</Badge>}
                  </span>
                  <span className="absolute right-2 top-2 cursor-grab rounded bg-white/90 p-1 text-navy/70" aria-hidden="true" title="Glisser pour réordonner">
                    <GripVertical size={16} />
                  </span>
                </div>
                <div className="space-y-2 p-3">
                  <label htmlFor={`alt-${image.id}`} className="sr-only">
                    Texte alternatif
                  </label>
                  <input
                    id={`alt-${image.id}`}
                    defaultValue={image.alt ?? ""}
                    placeholder="Texte alternatif (obligatoire)"
                    className={cx(inputBase, "py-2 text-base sm:text-sm", /^Capture d'écran \d+ — /.test(image.alt ?? "") && "border-amber-300")}
                    onBlur={(event) => saveField(image, "alt", event.target.value.trim())}
                  />
                  <label htmlFor={`caption-${image.id}`} className="sr-only">
                    Légende
                  </label>
                  <input
                    id={`caption-${image.id}`}
                    defaultValue={image.caption ?? ""}
                    placeholder="Légende (facultative)"
                    className={cx(inputBase, "py-2 text-base sm:text-sm")}
                    onBlur={(event) => saveField(image, "caption", event.target.value.trim())}
                  />
                  <label htmlFor={`device-${image.id}`} className="sr-only">
                    Type d&apos;écran
                  </label>
                  <select
                    id={`device-${image.id}`}
                    defaultValue={image.device ?? ""}
                    onChange={(event) => saveField(image, "device", event.target.value)}
                    className={cx(inputBase, "py-2 text-base sm:text-sm")}
                  >
                    {DEVICES.map((device) => (
                      <option key={device.value} value={device.value}>
                        {device.label}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-0.5">
                    {index > 0 && (
                      <IconButton icon={Star} label="Utiliser comme couverture" onClick={() => run(() => moveProjectImageAction(projectId, image.id, "cover"), { success: "Couverture mise à jour." })} />
                    )}
                    <IconButton icon={ArrowUp} label="Déplacer avant" disabled={index === 0} onClick={() => saveOrder(moveInArray(order, image.id, -1))} />
                    <IconButton icon={ArrowDown} label="Déplacer après" disabled={index === ordered.length - 1} onClick={() => saveOrder(moveInArray(order, image.id, 1))} />
                    <IconButton
                      icon={RefreshCw}
                      label="Remplacer l'image"
                      onClick={() => {
                        replaceTarget.current = image.id
                        replaceRef.current?.click()
                      }}
                    />
                    <IconButton
                      icon={Trash2}
                      tone="danger"
                      label="Supprimer la capture"
                      className="ml-auto"
                      onClick={() =>
                        ask({
                          title: "Supprimer cette capture ?",
                          description: "La capture est retirée du projet. Le fichier est supprimé s'il n'est utilisé nulle part ailleurs.",
                          onConfirm: () => run(() => deleteProjectImageAction(projectId, image.id), { success: "Capture supprimée." }),
                        })
                      }
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-navy/70">
            Aucune capture : le site affiche une illustration abstraite à la place. Pour une bibliothèque ou une contribution sans interface, c&apos;est suffisant.
          </p>
        )}
      </div>
      <LibraryPicker
        open={picker}
        onClose={() => setPicker(false)}
        library={library}
        onPick={(mediaId) => {
          setPicker(false)
          run(() => attachMediaToProjectAction(projectId, mediaId), { success: "Image ajoutée aux captures." })
        }}
      />
      {dialog}
    </FormSection>
  )
}
