import { requireAdmin } from "../../../lib/auth/current-user"
import { getAttentionCounts } from "../../../lib/pwa/attention"
import AdminShell from "./AdminShell"

export default async function AdminLayout({ children }) {
  const [session, counts] = await Promise.all([requireAdmin(), getAttentionCounts()])

  return (
    <AdminShell email={session.email} unread={counts.unread} detected={counts.detected}>
      {children}
    </AdminShell>
  )
}
