import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import bcrypt from 'bcryptjs'
import { logActivity } from '@/lib/utils'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const members = await prisma.user.findMany({
    select: {
      id: true, name: true, email: true, role: true, department: true,
      weeklyCapacityHrs: true, costRatePerHour: true, active: true, createdAt: true,
      _count: { select: { ownedProjects: true, taskAssignments: true } },
    },
    orderBy: { name: 'asc' },
  })

  return NextResponse.json(members)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!['Admin', 'Manager'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { password, ...data } = await req.json()
  const hashed = await bcrypt.hash(password || 'team123', 10)
  const member = await prisma.user.create({ data: { ...data, password: hashed } })
  await logActivity(+session.user.id, undefined, 'User', member.id, 'Created', `${member.name} added`)
  return NextResponse.json({ ...member, password: undefined }, { status: 201 })
}
