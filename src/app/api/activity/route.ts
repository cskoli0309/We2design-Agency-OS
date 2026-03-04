import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const limit = +(searchParams.get('limit') ?? '50')
  const projectId = searchParams.get('projectId')

  const where: Record<string, unknown> = {}
  if (projectId) where.projectId = +projectId

  const logs = await prisma.activityLog.findMany({
    where,
    include: {
      user: { select: { id: true, name: true, department: true } },
      project: { select: { id: true, projectName: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  })

  return NextResponse.json(logs)
}
