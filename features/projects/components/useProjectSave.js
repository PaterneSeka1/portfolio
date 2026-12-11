"use client"

import { useEffect, useRef, useState } from "react"

/**
 * Save controller of the project editor (audit ADM-04).
 *
 * - Every edit increments `editVersion`. A request carries the version of the
 *   snapshot it sends (`mutation`); only a successful response acknowledges
 *   that version. Edits made while a request is in flight keep the form
 *   dirty and are saved by the next request: "saved" always means "the
 *   content currently typed has been acknowledged".
 * - Autosave and explicit saves share one serialized queue: never two writes
 *   at once, and each write sends the latest acknowledged revision.
 * - Errors and conflicts never clear the form; autosave pauses on a conflict.
 *
 * @param {{ formRef: React.RefObject<HTMLFormElement>, save: (formData: FormData) => Promise<any>,
 *           initialRevision: number, enabled: boolean, delay?: number }} options
 */
export function useProjectSave({ formRef, save, initialRevision, enabled, delay = 4000 }) {
  const editVersion = useRef(0)
  const ackVersion = useRef(0)
  const revision = useRef(initialRevision ?? 0)
  const queue = useRef(Promise.resolve())
  const timer = useRef(null)
  const paused = useRef(false)
  const [snapshot, setSnapshot] = useState({ edit: 0, ack: 0, revision: initialRevision ?? 0 })
  const [status, setStatus] = useState({ state: "idle", message: "", at: 0 })
  const [result, setResult] = useState(null)
  const [busyIntent, setBusyIntent] = useState(null)

  const publish = () => setSnapshot({ edit: editVersion.current, ack: ackVersion.current, revision: revision.current })

  // Latest options, read by the queued jobs (they may run after a re-render).
  const options = useRef({ formRef, save, enabled, delay })
  useEffect(() => {
    options.current = { formRef, save, enabled, delay }
  })

  function schedule() {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => runSave("autosave"), options.current.delay)
  }

  function runSave(intent) {
    const job = queue.current.then(async () => {
      const form = options.current.formRef.current
      if (!form) return null
      const sent = editVersion.current
      const data = new FormData(form)
      data.set("intent", intent)
      data.set("revision", String(revision.current))
      data.set("mutation", String(sent))
      if (intent !== "autosave") setBusyIntent(intent)
      setStatus((current) => ({ ...current, state: "saving" }))
      let response
      try {
        response = await options.current.save(data)
      } catch {
        setBusyIntent(null)
        setStatus({ state: "error", message: "Enregistrement impossible (connexion). Vos saisies restent dans la page.", at: Date.now() })
        return null
      }
      setBusyIntent(null)
      if (typeof response?.revision === "number") revision.current = Math.max(revision.current, response.revision)
      if (response?.success || response?.issues) {
        // A refused publication still kept the content (draft / pending revision).
        ackVersion.current = Math.max(ackVersion.current, sent)
        setStatus({ state: "saved", message: "", at: Date.now() })
      } else if (response?.conflict) {
        paused.current = true
        setStatus({ state: "conflict", message: response.error, at: Date.now() })
      } else if (response?.error) {
        setStatus({
          state: intent === "autosave" ? "paused" : "error",
          message: intent === "autosave" ? "Enregistrement automatique en pause : des champs sont à corriger." : response.error,
          at: Date.now(),
        })
      }
      publish()
      if (intent !== "autosave" || response?.error) setResult(response)
      // Edits typed during the request: saved by a follow-up autosave.
      if (options.current.enabled && !paused.current && editVersion.current > ackVersion.current && response?.success) schedule()
      return response
    })
    queue.current = job.catch(() => null)
    return job
  }

  function markEdited() {
    editVersion.current += 1
    publish()
    setStatus((current) => (current.state === "paused" ? { state: "idle", message: "", at: Date.now() } : current))
    if (options.current.enabled && !paused.current) schedule()
  }

  /** Explicit save: cancels the pending autosave, then goes through the same queue. */
  function saveNow(intent) {
    clearTimeout(timer.current)
    return runSave(intent)
  }

  /** Saves pending edits (if any) and resolves once the queue is idle. */
  async function flush() {
    clearTimeout(timer.current)
    if (editVersion.current > ackVersion.current && !paused.current) await runSave("autosave")
    await queue.current
    return editVersion.current <= ackVersion.current
  }

  /** After an action outside the form changed the revision (discard, restore, AI). */
  function adoptRevision(value) {
    if (typeof value === "number") revision.current = Math.max(revision.current, value)
    paused.current = false
    publish()
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  return {
    dirty: snapshot.edit > snapshot.ack,
    revision: snapshot.revision,
    revisionRef: revision,
    status,
    result,
    busyIntent,
    markEdited,
    saveNow,
    flush,
    adoptRevision,
  }
}

/**
 * Asks before leaving the page with unsaved changes: tab close / reload
 * (beforeunload) and internal links (click capture), not only the former.
 */
export function useLeaveGuard(dirty, message = "Des modifications ne sont pas encore enregistrées. Quitter quand même ?") {
  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (event) => {
      event.preventDefault()
      event.returnValue = ""
    }
    const onClick = (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return
      const url = new URL(link.href, window.location.href)
      if (url.origin !== window.location.origin) return
      if (url.pathname === window.location.pathname && url.hash) return
      if (!window.confirm(message)) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    document.addEventListener("click", onClick, true)
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload)
      document.removeEventListener("click", onClick, true)
    }
  }, [dirty, message])
}
