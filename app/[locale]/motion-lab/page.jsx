import { notFound } from "next/navigation"
import MotionLab from "./MotionLab"
import { getSession } from "@/server/auth/current-user"
import { isMotionLabEnabled } from "@/shared/motion/lab-access"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Motion Lab",
  robots: { index: false, follow: false },
}

/**
 * Paterne Motion Kit playground. Not linked from the site, not in the sitemap.
 * Production: 404 unless MOTION_LAB=1 and an admin session (shared/motion/lab-access.js).
 * Internal tool: French interface only.
 */
export default async function MotionLabPage() {
  const enabled = isMotionLabEnabled({
    nodeEnv: process.env.NODE_ENV,
    flag: process.env.MOTION_LAB,
    hasSession: process.env.NODE_ENV === "production" ? Boolean(await getSession()) : false,
  })
  if (!enabled) notFound()
  return <MotionLab />
}
