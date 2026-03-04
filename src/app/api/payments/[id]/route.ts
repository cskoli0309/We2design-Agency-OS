import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { logActivity } from '@/lib/utils'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!['Admin', 'Manager'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await req.json()
  const total = body.finalAmount ?? 0
  const received = body.amountReceived ?? 0
  body.paymentStatus = received <= 0 ? 'Unpaid' : received >= total ? 'Paid' : 'Partial'

  const payment = await prisma.payment.update({ where: { id: +params.id }, data: body })
  await logActivity(
    +session.user.id,
    payment.projectId,
    'Payment',
    payment.id,
    'Updated',
    `Received: ₹${received.toLocaleString()} / ₹${total.toLocaleString()}`,
  )
  return NextResponse.json(payment)
}
