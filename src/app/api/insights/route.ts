import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { differenceInDays, parseISO } from 'date-fns'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // ── Work Type Metrics ──
  const workTypes = ['Website', 'Logo', 'Social Posts', 'Carousels', 'Branding', 'Other']
  const projects = await prisma.project.findMany({
    include: {
      payment: true,
      tasks: { include: { timeLogs: { select: { hours: true } } } },
    },
  })

  const workTypeMetrics = workTypes.map(wt => {
    const ps = projects.filter(p => p.workType === wt)
    const completed = ps.filter(p => p.projectStatus === 'Completed')
    const totalRevenue = ps.reduce((s, p) => s + (p.payment?.amountReceived ?? 0), 0)
    const avgValue = ps.length > 0 ? totalRevenue / ps.length : 0
    const totalHours = ps.reduce(
      (s, p) => s + p.tasks.reduce((ts, t) => ts + t.timeLogs.reduce((ls, l) => ls + l.hours, 0), 0), 0
    )
    const avgHours = ps.length > 0 ? totalHours / ps.length : 0
    const unpaidCount = ps.filter(p => p.payment?.paymentStatus === 'Unpaid' || p.payment?.paymentStatus === 'Partial').length
    const paymentDelayRisk = ps.length > 0 ? Math.round((unpaidCount / ps.length) * 100) : 0

    // Avg delivery days for completed projects
    const deliveryDays = completed
      .filter(p => p.startDate && p.dueDate)
      .map(p => differenceInDays(
        typeof p.dueDate === 'string' ? parseISO(p.dueDate as string) : p.dueDate!,
        typeof p.startDate === 'string' ? parseISO(p.startDate as string) : p.startDate!,
      ))
    const avgDeliveryDays = deliveryDays.length > 0 ? Math.round(deliveryDays.reduce((s, d) => s + d, 0) / deliveryDays.length) : 0
    const blockedTasks = ps.reduce((s, p) => s + p.tasks.filter(t => t.status === 'Blocked').length, 0)

    // Score = higher avg value + lower delivery time + lower payment delay
    const score = Math.round(
      (avgValue / 10000) * 0.4 +
      (avgDeliveryDays > 0 ? (30 / avgDeliveryDays) * 20 : 20) +
      ((100 - paymentDelayRisk) * 0.2)
    )

    return { workType: wt, count: ps.length, completedCount: completed.length, totalRevenue, avgValue: Math.round(avgValue), avgHours: Math.round(avgHours * 10) / 10, avgDeliveryDays, paymentDelayRisk, blockedTasks, score }
  }).filter(m => m.count > 0)

  // ── Recommendations ──
  const sorted = [...workTypeMetrics].sort((a, b) => b.score - a.score)
  const best = sorted[0]
  const worst = sorted[sorted.length - 1]

  const recommendations = []
  if (best) {
    recommendations.push({
      type: 'take_more',
      workType: best.workType,
      reason: `${best.workType} projects have the best score — avg value ₹${best.avgValue.toLocaleString()}, ${best.avgDeliveryDays}d delivery, ${100 - best.paymentDelayRisk}% on-time payment.`,
    })
  }
  if (worst && worst.workType !== best?.workType) {
    recommendations.push({
      type: 'review',
      workType: worst.workType,
      reason: `${worst.workType} scores lowest — review pricing, delivery time, or payment terms.`,
    })
  }

  // Website insight
  const websiteMetric = workTypeMetrics.find(m => m.workType === 'Website')
  if (websiteMetric && websiteMetric.count > 0) {
    recommendations.push({
      type: 'insight',
      workType: 'Website',
      reason: `Websites yield high value (avg ₹${websiteMetric.avgValue.toLocaleString()}) but create vendor dependency. Ensure ${websiteMetric.count} active vendor relationship${websiteMetric.count > 1 ? 's' : ''} are reliable.`,
    })
  }

  // ── Operational Alerts ──
  const alerts = []

  const projectsNoTasks = await prisma.project.count({
    where: { projectStatus: { in: ['Active', 'In Discussion'] }, tasks: { none: {} } },
  })
  if (projectsNoTasks > 0) alerts.push({ type: 'warning', message: `${projectsNoTasks} active/in-discussion project${projectsNoTasks > 1 ? 's' : ''} have no tasks created yet.` })

  const noFollowup = await prisma.project.count({
    where: { projectStatus: { in: ['Lead', 'In Discussion', 'Active'] }, nextFollowupDate: null },
  })
  if (noFollowup > 0) alerts.push({ type: 'warning', message: `${noFollowup} project${noFollowup > 1 ? 's' : ''} have no follow-up date set. You may lose leads.` })

  const highPending = await prisma.payment.findMany({
    where: { paymentStatus: { in: ['Unpaid', 'Partial'] } },
    include: { project: { select: { client: { select: { name: true } } } } },
  })
  const bigPending = highPending.filter(p => (p.finalAmount - p.amountReceived) > 20000)
  if (bigPending.length > 0) {
    const total = bigPending.reduce((s, p) => s + (p.finalAmount - p.amountReceived), 0)
    alerts.push({ type: 'danger', message: `₹${total.toLocaleString()} pending across ${bigPending.length} client${bigPending.length > 1 ? 's' : ''}. Follow up on payments.` })
  }

  const overloadedMembers = await prisma.user.findMany({ where: { active: true }, select: { id: true, name: true, weeklyCapacityHrs: true, taskAssignments: { where: { status: { notIn: ['Done'] } }, select: { estimatedHours: true } } } })
  const overloaded = overloadedMembers.filter(m => {
    const assigned = m.taskAssignments.reduce((s, t) => s + t.estimatedHours, 0)
    return assigned > m.weeklyCapacityHrs * 0.9
  })
  if (overloaded.length > 0) alerts.push({ type: 'danger', message: `${overloaded.map(m => m.name).join(', ')} ${overloaded.length > 1 ? 'are' : 'is'} overloaded. Reassign tasks or extend deadlines.` })

  return NextResponse.json({ workTypeMetrics, recommendations, alerts })
}
