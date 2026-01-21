import Link from "next/link"
import { getServerSession } from "next-auth"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { authOptions } from "@/lib/auth"
import { isAdmin } from "@/lib/authz"
import { listAudit } from "@/lib/services/audit"

export const dynamic = "force-dynamic"

function formatActor(name?: string | null, email?: string | null) {
  if (name && email) return `${name} (${email})`
  return name ?? email ?? "Unknown"
}

export default async function AuditLogPage() {
  const session = await getServerSession(authOptions)
  const admin = isAdmin(session)

  if (!session) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Audit Log</h1>
        <Card>
          <CardContent className="py-6">
            <p className="text-muted-foreground">
              Please sign in to view the audit log.
            </p>
            <Button asChild className="mt-4">
              <Link href="/api/auth/signin">Sign in</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!admin) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Audit Log</h1>
        <Card>
          <CardContent className="py-6">
            <p className="text-destructive">You do not have access to this page.</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const logs = await listAudit(100)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Audit Log</h1>
          <p className="text-sm text-muted-foreground">
            Recent admin actions (latest 100).
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/admin">Back to admin</Link>
        </Button>
      </div>

      {logs.length === 0 ? (
        <Card>
          <CardContent className="py-6">
            <p className="text-sm text-muted-foreground">No audit entries yet.</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent entries</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-muted-foreground">
                  <tr className="border-b">
                    <th className="py-2 pr-4">Time</th>
                    <th className="py-2 pr-4">Actor</th>
                    <th className="py-2 pr-4">Action</th>
                    <th className="py-2 pr-4">Entity</th>
                    <th className="py-2 pr-4">Metadata</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => {
                    const meta = log.metadata ? JSON.stringify(log.metadata) : ""
                    return (
                      <tr key={log.id} className="border-b last:border-0">
                        <td className="py-2 pr-4">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="py-2 pr-4">
                          {formatActor(log.actor.name, log.actor.email)}
                        </td>
                        <td className="py-2 pr-4">{log.action}</td>
                        <td className="py-2 pr-4">
                          {log.entityType} · {log.entityId}
                        </td>
                        <td className="py-2 pr-4 text-xs text-muted-foreground">
                          {meta ? meta.slice(0, 120) : "—"}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
