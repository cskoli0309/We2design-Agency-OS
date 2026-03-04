import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { format } from 'date-fns'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type') ?? 'projects'

  if (type === 'projects') {
    const projects = await prisma.project.findMany({
      include: {
        client: { select: { name: true, company: true } },
        owner: { select: { name: true } },
        payment: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    const rows = [
      ['Project', 'Client', 'Company', 'Work Type', 'Status', 'Priority', 'Owner', 'Start Date', 'Due Date', 'Timeline Days', 'Budget', 'Received', 'Pending', 'Payment Status'],
      ...projects.map(p => [
        p.projectName,
        p.client.name,
        p.client.company ?? '',
        p.workType,
        p.projectStatus,
        p.priority,
        p.owner?.name ?? '',
        p.startDate ? format(p.startDate, 'dd/MM/yyyy') : '',
        p.dueDate ? format(p.dueDate, 'dd/MM/yyyy') : '',
        p.timelineDays ?? '',
        p.payment?.finalAmount ?? 0,
        p.payment?.amountReceived ?? 0,
        (p.payment?.finalAmount ?? 0) - (p.payment?.amountReceived ?? 0),
        p.payment?.paymentStatus ?? 'No Payment',
      ]),
    ]

    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n')
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="projects-${Date.now()}.csv"`,
      },
    })
  }

  if (type === 'payments') {
    const payments = await prisma.payment.findMany({
      include: {
        project: { select: { projectName: true, workType: true, client: { select: { name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    })

    const rows = [
      ['Client', 'Project', 'Work Type', 'Currency', 'Quoted', 'Final Amount', 'Received', 'Pending', 'Status', 'Payment Model', 'Expected Date', 'Invoice Link'],
      ...payments.map(p => [
        p.project.client.name,
        p.project.projectName,
        p.project.workType,
        p.currency,
        p.quotedAmount,
        p.finalAmount,
        p.amountReceived,
        p.finalAmount - p.amountReceived,
        p.paymentStatus,
        p.paymentModel,
        p.expectedPaymentDate ? format(p.expectedPaymentDate, 'dd/MM/yyyy') : '',
        p.invoiceLink ?? '',
      ]),
    ]

    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n')
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="payments-${Date.now()}.csv"`,
      },
    })
  }

  return NextResponse.json({ error: 'Invalid export type' }, { status: 400 })
}
