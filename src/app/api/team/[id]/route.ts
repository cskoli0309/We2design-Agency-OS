import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import bcrypt from 'bcryptjs'
import { logActivity } from '@/lib/utils'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!['Admin', 'Manager'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { password, ...data } = await req.json()
  if (password) data.password = await bcrypt.hash(password, 10)

  const member = await prisma.user.update({ where: { id: +params.id }, data })
  await logActivity(+session.user.id, undefined, 'User', member.id, 'Updated', `${member.name} updated`)
  return NextResponse.json({ ...member, password: undefined })
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.user.role !== 'Admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  await prisma.user.update({ where: { id: +params.id }, data: { active: false } })
  await logActivity(+session.user.id, undefined, 'User', +params.id, 'Deactivated')
  return NextResponse.json({ success: true })
}
