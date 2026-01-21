import { AuditAction, Prisma } from "@prisma/client"

import { prisma } from "@/lib/db"

type WriteAuditInput = {
  actorId: string
  action: AuditAction
  entityType: string
  entityId: string
  metadata?: Prisma.InputJsonValue
  ip?: string | null
  userAgent?: string | null
}

function ensureDb() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured")
  }
}

export async function writeAudit(input: WriteAuditInput) {
  ensureDb()
  return prisma.auditLog.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      metadata: input.metadata ?? undefined,
      ip: input.ip ?? null,
      userAgent: input.userAgent ?? null,
    },
  })
}

export async function listAudit(limit = 100) {
  ensureDb()
  return prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      actor: { select: { id: true, name: true, email: true } },
    },
  })
}
