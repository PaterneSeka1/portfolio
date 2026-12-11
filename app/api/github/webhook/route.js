import { NextResponse, after } from "next/server"
import { revalidatePath } from "next/cache"
import { verifyWebhookSignature } from "../../../../lib/github/crypto"
import { HANDLED_EVENTS, processWebhook, pruneDeliveries } from "../../../../lib/github/webhooks"

export const dynamic = "force-dynamic"

const MAX_BODY = 2 * 1024 * 1024

/** GitHub App webhook: signature checked on the raw body before anything else. */
export async function POST(request) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET
  if (!secret) return NextResponse.json({ error: "Webhooks non configurés." }, { status: 503 })

  const length = Number(request.headers.get("content-length") ?? 0)
  if (length > MAX_BODY) return NextResponse.json({ error: "Charge trop volumineuse." }, { status: 413 })
  const raw = await request.text()
  if (raw.length > MAX_BODY) return NextResponse.json({ error: "Charge trop volumineuse." }, { status: 413 })

  if (!verifyWebhookSignature(raw, request.headers.get("x-hub-signature-256"), secret)) {
    return NextResponse.json({ error: "Signature invalide." }, { status: 401 })
  }

  const event = request.headers.get("x-github-event") ?? ""
  const deliveryId = request.headers.get("x-github-delivery") ?? ""
  if (!/^[A-Za-z0-9-]{8,80}$/.test(deliveryId)) return NextResponse.json({ error: "Identifiant de livraison manquant." }, { status: 400 })
  if (!HANDLED_EVENTS.has(event)) return NextResponse.json({ status: "ignored" })

  let payload
  try {
    payload = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: "JSON invalide." }, { status: 400 })
  }

  try {
    const result = await processWebhook({ deliveryId, event, payload })
    if (result.revalidate) revalidatePath("/", "layout")
    // Bounded journal: processed deliveries older than 30 days are purged now and then.
    if (Math.random() < 0.05) after(() => pruneDeliveries().catch(() => null))
    return NextResponse.json({ status: result.status })
  } catch {
    // 500 lets GitHub show the failure; "Redeliver" reprocesses it (deduplicated otherwise).
    return NextResponse.json({ error: "Traitement impossible." }, { status: 500 })
  }
}
