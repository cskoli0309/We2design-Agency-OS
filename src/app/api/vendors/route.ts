import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { logActivity } from '@/lib/utils'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const vendors = await prisma.vendor.findMany({
    include: {
      _count: { select: { projects: true, vendorTasks: true } },
    },
    orderBy: { name: 'asc' },
  })
  return NextResponse.json(vendors)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!['Admin', 'Manager'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const data = await req.json()
  const vendor = await prisma.vendor.create({ data })
  await logActivity(+session.user.id, undefined, 'Vendor', vendor.id, 'Created', `${vendor.name} added`)
  return NextResponse.json(vendor, { status: 201 })
}
