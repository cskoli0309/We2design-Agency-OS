import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { calcTimelineDays, logActivity } from '@/lib/utils'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const workType = searchParams.get('workType')
  const status = searchParams.get('status')
  const priority = searchParams.get('priority')
  const ownerId = searchParams.get('ownerId')
  const vendorId = searchParams.get('vendorId')
  const paymentStatus = searchParams.get('paymentStatus')
  const search = searchParams.get('search')

  const where: Record<string, unknown> = {}
  if (workType) where.workType = workType
  if (status) where.projectStatus = status
  if (priority) where.priority = priority
  if (ownerId) where.ownerId = +ownerId
  if (vendorId) where.vendorId = +vendorId
  if (search) {
    where.OR = [
      { projectName: { contains: search } },
      { client: { name: { contains: search } } },
    ]
  }
  if (paymentStatus) {
    where.payment = { paymentStatus }
  }

  const projects = await prisma.project.findMany({
    where,
    include: {
      client: { select: { id: true, name: true, company: true } },
      owner: { select: { id: true, name: true, department: true } },
      vendor: { select: { id: true, name: true } },
      assignees: { include: { user: { select: { id: true, name: true, department: true } } } },
      payment: true,
      tasks: { select: { id: true, status: true, estimatedHours: true } },
    },
    orderBy: { updatedAt: 'desc' },
  })

  return NextResponse.json(projects)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!['Admin', 'Manager'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { assigneeIds, paymentData, ...data } = await req.json()

  // Auto-set delivery model
  if (data.workType === 'Website') data.deliveryModel = data.deliveryModel ?? 'Outsourced'
  else data.deliveryModel = data.deliveryModel ?? 'Internal'

  // Auto-calc timeline
  if (data.startDate && data.dueDate) {
    data.timelineDays = calcTimelineDays(data.startDate, data.dueDate)
  }

  const project = await prisma.project.create({
    data: {
      ...data,
      assignees: assigneeIds?.length
        ? { create: assigneeIds.map((id: number) => ({ userId: id })) }
        : undefined,
    },
  })

  // Create payment record
  if (paymentData) {
    const total = paymentData.finalAmount ?? 0
    const received = paymentData.amountReceived ?? 0
    const status = received <= 0 ? 'Unpaid' : received >= total ? 'Paid' : 'Partial'
    await prisma.payment.create({
      data: { ...paymentData, projectId: project.id, paymentStatus: status },
    })
  }

  await logActivity(+session.user.id, project.id, 'Project', project.id, 'Created', `${project.projectName}`)
  return NextResponse.json(project, { status: 201 })
}
