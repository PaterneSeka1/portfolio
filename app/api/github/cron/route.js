import { NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { safeEqual } from "../../../../lib/github/crypto"
import { getSyncState, runSyncSlice } from "../../../../lib/github/sync"

export const dynamic = "force-dynamic"
// Vercel: one invocation works for ~50 s, then the run resumes at the next call.
export const maxDuration = 60

/**
 * Daily scheduled sync (vercel.json crons, or a cron on the VPS calling this URL).
 * Protected by CRON_SECRET (Authorization: Bearer …): visitors cannot trigger it.
 */
export async function GET(request) {
  const secret = process.env.CRON_SECRET
  const header = request.headers.get("authorization") ?? ""
  if (!secret || secret.length < 16 || !safeEqual(header, `Bearer ${secret}`)) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 })
  }

  const state = await getSyncState()
  if (!state.autoSync) return NextResponse.json({ skipped: "auto_sync_disabled" })

  const deadline = Date.now() + 50_000
  let result = null
  while (Date.now() < deadline) {
    result = await runSyncSlice({ trigger: "cron", budgetMs: Math.min(20_000, deadline - Date.now()), deps: { revalidate: () => revalidatePath("/", "layout") } })
    if (result.done || result.busy || result.reason) break
  }
  return NextResponse.json(
    { done: Boolean(result?.done), busy: Boolean(result?.busy), reason: result?.reason ?? null, status: result?.run?.status ?? null, phase: result?.run?.phase ?? null },
    { headers: { "Cache-Control": "no-store" } }
  )
}
