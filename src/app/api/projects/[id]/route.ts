import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { calcTimelineDays, logActivity } from '@/lib/utils'

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const project = await prisma.project.findUnique({
    where: { id: +params.id },
    include: {
      client: true,
      owner: { select: { id: true, name: true, department: true, email: true } },
      vendor: true,
      assignees: { include: { user: { select: { id: true, name: true, department: true } } } },
      payment: true,
      tasks: {
        include: {
          assignedUser: { select: { id: true, name: true } },
          assignedVendor: { select: { id: true, name: true } },
          timeLogs: {
            include: { user: { select: { id: true, name: true } } },
            orderBy: { date: 'desc' },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
      activityLogs: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 20,
      },
      shareTokens: true,
    },
  })

  if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(project)
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const canEdit =
    session.user.role === 'Admin' ||
    session.user.role === 'Manager' ||
    session.user.role === 'Team'
  if (!canEdit) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { assigneeIds, ...data } = await req.json()

  if (data.startDate && data.dueDate) {
    data.timelineDays = calcTimelineDays(data.startDate, data.dueDate)
  }

  if (data.workType === 'Website' && !data.deliveryModel) {
    data.deliveryModel = 'Outsourced'
  }

  const prev = await prisma.project.findUnique({
    where: { id: +params.id },
    select: { projectStatus: true, projectName: true },
  })

  const project = await prisma.project.update({
    where: { id: +params.id },
    data: {
      ...data,
      ...(assigneeIds !== undefined && {
        assignees: {
          deleteMany: {},
          create: assigneeIds.map((id: number) => ({ userId: id })),
        },
      }),
    },
  })

  const detail =
    prev?.projectStatus !== data.projectStatus
      ? `Status: ${prev?.projectStatus} → ${data.projectStatus}`
      : `${project.projectName} updated`

  await logActivity(+session.user.id, project.id, 'Project', project.id, 'Updated', detail)
  return NextResponse.json(project)
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.user.role !== 'Admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  await prisma.project.delete({ where: { id: +params.id } })
  await logActivity(+session.user.id, undefined, 'Project', +params.id, 'Deleted')
  return NextResponse.json({ success: true })
}
