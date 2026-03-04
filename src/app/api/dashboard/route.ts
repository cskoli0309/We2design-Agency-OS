import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { monthRange, isOverdue } from '@/lib/utils'
import { startOfWeek, endOfWeek } from 'date-fns'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { start: thisStart, end: thisEnd } = monthRange(0)
  const { start: lastStart, end: lastEnd } = monthRange(1)
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 })
  const weekEnd = endOfWeek(new Date(), { weekStartsOn: 1 })

  // Revenue this month vs last month
  const [thisMonthPay, lastMonthPay] = await Promise.all([
    prisma.payment.findMany({
      where: { updatedAt: { gte: thisStart, lte: thisEnd } },
      select: { amountReceived: true },
    }),
    prisma.payment.findMany({
      where: { updatedAt: { gte: lastStart, lte: lastEnd } },
      select: { amountReceived: true },
    }),
  ])

  const revenueThis = thisMonthPay.reduce((s, p) => s + p.amountReceived, 0)
  const revenueLast = lastMonthPay.reduce((s, p) => s + p.amountReceived, 0)

  // New clients
  const [newClientsThis, newClientsLast] = await Promise.all([
    prisma.client.count({ where: { createdAt: { gte: thisStart, lte: thisEnd } } }),
    prisma.client.count({ where: { createdAt: { gte: lastStart, lte: lastEnd } } }),
  ])

  // Completed projects
  const [completedThis, completedLast] = await Promise.all([
    prisma.project.count({ where: { projectStatus: 'Completed', updatedAt: { gte: thisStart, lte: thisEnd } } }),
    prisma.project.count({ where: { projectStatus: 'Completed', updatedAt: { gte: lastStart, lte: lastEnd } } }),
  ])

  // Pipeline
  const [leads, inDiscussion, activeProjects, totalClients] = await Promise.all([
    prisma.project.count({ where: { projectStatus: 'Lead' } }),
    prisma.project.count({ where: { projectStatus: 'In Discussion' } }),
    prisma.project.count({ where: { projectStatus: 'Active' } }),
    prisma.client.count({ where: { status: 'Active' } }),
  ])

  // Payments summary
  const allPayments = await prisma.payment.findMany({
    select: { finalAmount: true, amountReceived: true, paymentStatus: true, expectedPaymentDate: true, projectId: true },
  })
  const totalBudget = allPayments.reduce((s, p) => s + p.finalAmount, 0)
  const totalReceived = allPayments.reduce((s, p) => s + p.amountReceived, 0)
  const totalPending = totalBudget - totalReceived

  // Upcoming payments (due in next 14 days)
  const upcomingPayments = await prisma.payment.findMany({
    where: {
      paymentStatus: { in: ['Unpaid', 'Partial'] },
      expectedPaymentDate: { gte: new Date(), lte: new Date(Date.now() + 14 * 86400000) },
    },
    include: {
      project: { select: { projectName: true, client: { select: { name: true } } } },
    },
    orderBy: { expectedPaymentDate: 'asc' },
    take: 5,
  })

  // Projects due this week
  const dueThisWeek = await prisma.project.findMany({
    where: {
      dueDate: { gte: weekStart, lte: weekEnd },
      projectStatus: { notIn: ['Completed', 'Cancelled'] },
    },
    include: {
      client: { select: { name: true } },
      payment: { select: { amountReceived: true, finalAmount: true, paymentStatus: true } },
    },
    take: 10,
  })

  // Blocked tasks
  const blockedTasks = await prisma.task.count({ where: { status: 'Blocked' } })

  // Projects with no follow-up
  const noFollowup = await prisma.project.count({
    where: {
      projectStatus: { in: ['Lead', 'In Discussion', 'Active'] },
      nextFollowupDate: null,
    },
  })

  // Team workload (this week)
  const teamMembers = await prisma.user.findMany({
    where: { active: true },
    select: {
      id: true, name: true, department: true, weeklyCapacityHrs: true,
      taskAssignments: {
        where: { status: { notIn: ['Done'] } },
        select: { estimatedHours: true },
      },
    },
  })

  const weeklyLogs = await prisma.timeLog.groupBy({
    by: ['userId'],
    where: { date: { gte: weekStart, lte: weekEnd } },
    _sum: { hours: true },
  })

  const workload = teamMembers.map(m => {
    const assigned = m.taskAssignments.reduce((s, t) => s + t.estimatedHours, 0)
    const logged = weeklyLogs.find(l => l.userId === m.id)?._sum.hours ?? 0
    const util = m.weeklyCapacityHrs > 0 ? (assigned / m.weeklyCapacityHrs) * 100 : 0
    const status = util > 90 ? 'Overloaded' : util >= 60 ? 'Balanced' : 'Underutilized'
    return { id: m.id, name: m.name, department: m.department, capacity: m.weeklyCapacityHrs, assigned, logged, util: Math.round(util), status }
  })

  // Monthly revenue chart (last 6 months)
  const monthlyRevenue = []
  for (let i = 5; i >= 0; i--) {
    const { start, end } = monthRange(i)
    const pays = await prisma.payment.findMany({
      where: { updatedAt: { gte: start, lte: end } },
      select: { amountReceived: true, finalAmount: true },
    })
    monthlyRevenue.push({
      month: start.toLocaleString('default', { month: 'short', year: '2-digit' }),
      received: pays.reduce((s, p) => s + p.amountReceived, 0),
      total: pays.reduce((s, p) => s + p.finalAmount, 0),
    })
  }

  // Overdue projects (risk alerts)
  const allActiveProjects = await prisma.project.findMany({
    where: { projectStatus: { notIn: ['Completed', 'Cancelled'] }, dueDate: { not: null } },
    select: { id: true, projectName: true, dueDate: true, projectStatus: true, nextFollowupDate: true, client: { select: { name: true } } },
  })
  const overdueProjects = allActiveProjects.filter(p => isOverdue(p.dueDate, p.projectStatus))

  return NextResponse.json({
    revenueThis, revenueLast,
    revenueMoM: revenueLast > 0 ? Math.round(((revenueThis - revenueLast) / revenueLast) * 100) : 0,
    newClientsThis, newClientsLast,
    completedThis, completedLast,
    leads, inDiscussion, activeProjects, totalClients,
    totalBudget, totalReceived, totalPending,
    upcomingPayments, dueThisWeek, blockedTasks, noFollowup,
    workload, monthlyRevenue, overdueProjects,
  })
}
