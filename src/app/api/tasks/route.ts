import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { logActivity } from '@/lib/utils'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const projectId = searchParams.get('projectId')
  const userId = searchParams.get('userId')
  const status = searchParams.get('status')

  const where: Record<string, unknown> = {}
  if (projectId) where.projectId = +projectId
  if (userId) where.assignedToUserId = +userId
  if (status) where.status = status

  const tasks = await prisma.task.findMany({
    where,
    include: {
      project: { select: { id: true, projectName: true, client: { select: { name: true } } } },
      assignedUser: { select: { id: true, name: true } },
      assignedVendor: { select: { id: true, name: true } },
      timeLogs: { select: { hours: true } },
    },
    orderBy: { createdAt: 'asc' },
  })

  return NextResponse.json(tasks)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const data = await req.json()

  // Rule: non-website tasks can't have vendor assignment
  if (data.assignedToVendorId) {
    const project = await prisma.project.findUnique({ where: { id: data.projectId }, select: { workType: true } })
    if (project && project.workType !== 'Website') {
      return NextResponse.json({ error: 'Vendor tasks only allowed for Website projects' }, { status: 400 })
    }
  }

  const task = await prisma.task.create({ data })
  await logActivity(+session.user.id, data.projectId, 'Task', task.id, 'Created', task.title)
  return NextResponse.json(task, { status: 201 })
}
