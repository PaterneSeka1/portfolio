import { requireAdmin } from "@/server/auth/current-user"
import { getAttentionCounts } from "@/features/notifications/server/attention"
import AdminShell from "./AdminShell"

export default async function AdminLayout({ children }) {
  const [session, counts] = await Promise.all([requireAdmin(), getAttentionCounts()])

  return (
    <AdminShell email={session.email} unread={counts.unread} detected={counts.detected}>
      {children}
    </AdminShell>
  )
}
