import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { logActivity } from '@/lib/utils'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const data = await req.json()
  const prev = await prisma.task.findUnique({ where: { id: +params.id }, select: { status: true, title: true, projectId: true } })

  const task = await prisma.task.update({ where: { id: +params.id }, data })

  if (prev?.status !== data.status) {
    await logActivity(+session.user.id, prev?.projectId ?? undefined, 'Task', task.id, 'Status Changed', `"${task.title}": ${prev?.status} → ${data.status}`)
  }

  return NextResponse.json(task)
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!['Admin', 'Manager'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  await prisma.task.delete({ where: { id: +params.id } })
  return NextResponse.json({ success: true })
}
