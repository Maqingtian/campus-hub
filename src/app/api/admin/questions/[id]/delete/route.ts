import { AuditAction } from "@prisma/client"
import { NextResponse } from "next/server"
import { z } from "zod"

import { requireAdmin } from "@/lib/authz"
import { writeAudit } from "@/lib/services/audit"
import { softDeleteQuestion } from "@/lib/services/admin"

export const dynamic = "force-dynamic"

const paramsSchema = z.object({
  id: z.string().min(1),
})

type RouteContext = {
  params: { id: string }
}

export async function POST(req: Request, context: RouteContext) {
  try {
    const session = await requireAdmin()
    const parsed = paramsSchema.safeParse(context.params)
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Invalid question id" },
        { status: 400 }
      )
    }

    await softDeleteQuestion(parsed.data.id)
    const actorId = (session.user as { id?: string } | undefined)?.id
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null
    const userAgent = req.headers.get("user-agent")

    if (actorId) {
      await writeAudit({
        actorId,
        action: AuditAction.QUESTION_DELETE,
        entityType: "Question",
        entityId: parsed.data.id,
        ip,
        userAgent,
      })
    }
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error(error)
    const message = error instanceof Error ? error.message : "Failed to delete"
    const status = message === "Forbidden" ? 403 : 500
    return NextResponse.json({ ok: false, error: message }, { status })
  }
}
