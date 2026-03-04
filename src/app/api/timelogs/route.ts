import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const taskId = searchParams.get('taskId')
  const userId = searchParams.get('userId')

  const where: Record<string, unknown> = {}
  if (taskId) where.taskId = +taskId
  if (userId) where.userId = +userId

  const logs = await prisma.timeLog.findMany({
    where,
    include: {
      user: { select: { id: true, name: true } },
      task: { select: { id: true, title: true, projectId: true } },
    },
    orderBy: { date: 'desc' },
  })
  return NextResponse.json(logs)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const data = await req.json()
  // Force log to current user if Team role
  if (session.user.role === 'Team') data.userId = +session.user.id
  const log = await prisma.timeLog.create({ data })
  return NextResponse.json(log, { status: 201 })
}
