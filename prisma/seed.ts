import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding AgencyOS for we2design...')

  // ─── USERS ───
  const pw = (p: string) => bcrypt.hashSync(p, 10)

  const chaitanya = await prisma.user.upsert({
    where: { email: 'chaitanya@we2design.in' },
    update: {},
    create: {
      name: 'Chaitanya Koli',
      email: 'chaitanya@we2design.in',
      password: pw('admin123'),
      role: 'Admin',
      department: 'Founder',
      weeklyCapacityHrs: 50,
    },
  })

  const gungun = await prisma.user.upsert({
    where: { email: 'gungun@we2design.in' },
    update: {},
    create: {
      name: 'Gungun',
      email: 'gungun@we2design.in',
      password: pw('team123'),
      role: 'Manager',
      department: 'Design',
      weeklyCapacityHrs: 40,
    },
  })

  const priya = await prisma.user.upsert({
    where: { email: 'priya@we2design.in' },
    update: {},
    create: {
      name: 'Priya Sharma',
      email: 'priya@we2design.in',
      password: pw('team123'),
      role: 'Team',
      department: 'Content',
      weeklyCapacityHrs: 40,
    },
  })

  const rahul = await prisma.user.upsert({
    where: { email: 'rahul@we2design.in' },
    update: {},
    create: {
      name: 'Rahul Verma',
      email: 'rahul@we2design.in',
      password: pw('team123'),
      role: 'Team',
      department: 'Social',
      weeklyCapacityHrs: 40,
    },
  })

  console.log('✅ Users created')

  // ─── VENDORS ───
  const dev1 = await prisma.vendor.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'Arjun Dev',
      role: 'Website Developer',
      email: 'arjun@freelance.com',
      phone: '+91 98765 43210',
      rateType: 'Fixed',
      rateValue: 25000,
      reliabilityScore: 5,
      notes: 'Expert in WordPress & React. Fast delivery. Trusted partner.',
    },
  })

  const dev2 = await prisma.vendor.upsert({
    where: { id: 2 },
    update: {},
    create: {
      name: 'TechSpark Agency',
      role: 'Agency',
      email: 'hello@techspark.in',
      phone: '+91 87654 32109',
      rateType: 'Fixed',
      rateValue: 40000,
      reliabilityScore: 4,
      notes: 'Good for e-commerce projects. Slightly slower on revisions.',
    },
  })

  const dev3 = await prisma.vendor.upsert({
    where: { id: 3 },
    update: {},
    create: {
      name: 'Karan Nair',
      role: 'Freelancer',
      email: 'karan.nair@dev.com',
      phone: '+91 76543 21098',
      rateType: 'Hourly',
      rateValue: 800,
      reliabilityScore: 3,
      notes: 'Budget option. Good for small landing pages.',
    },
  })

  console.log('✅ Vendors created')

  // ─── CLIENTS ───
  const client1 = await prisma.client.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'Nikhil Agarwal',
      company: 'NovaTech Solutions',
      email: 'nikhil@novatech.in',
      phone: '+91 99001 12345',
      acquisitionSource: 'Referral',
      status: 'Active',
    },
  })

  const client2 = await prisma.client.upsert({
    where: { id: 2 },
    update: {},
    create: {
      name: 'Sneha Joshi',
      company: 'Bloom Cafe',
      email: 'sneha@bloomcafe.in',
      phone: '+91 98112 23456',
      acquisitionSource: 'Instagram',
      status: 'Active',
    },
  })

  const client3 = await prisma.client.upsert({
    where: { id: 3 },
    update: {},
    create: {
      name: 'Ravi Kumar',
      company: 'FitZone Gym',
      email: 'ravi@fitzone.in',
      phone: '+91 87223 34567',
      acquisitionSource: 'Website',
      status: 'Active',
    },
  })

  const client4 = await prisma.client.upsert({
    where: { id: 4 },
    update: {},
    create: {
      name: 'Meera Patel',
      company: 'Zara Jewels',
      email: 'meera@zarajewels.in',
      phone: '+91 76334 45678',
      acquisitionSource: 'Referral',
      status: 'Active',
    },
  })

  const client5 = await prisma.client.upsert({
    where: { id: 5 },
    update: {},
    create: {
      name: 'Deepak Singh',
      company: 'Singh Real Estate',
      email: 'deepak@singhrealty.in',
      phone: '+91 65445 56789',
      acquisitionSource: 'Ads',
      status: 'Active',
    },
  })

  const client6 = await prisma.client.upsert({
    where: { id: 6 },
    update: {},
    create: {
      name: 'Ananya Reddy',
      company: 'The Yoga Studio',
      email: 'ananya@yogastudio.in',
      phone: '+91 54556 67890',
      acquisitionSource: 'Instagram',
      status: 'Inactive',
    },
  })

  console.log('✅ Clients created')

  // ─── PROJECTS ───
  const now = new Date()
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000)
  const daysAhead = (d: number) => new Date(now.getTime() + d * 86400000)

  const p1 = await prisma.project.upsert({
    where: { id: 1 },
    update: {},
    create: {
      clientId: client1.id,
      projectName: 'NovaTech Corporate Website',
      workType: 'Website',
      deliveryModel: 'Outsourced',
      projectStatus: 'Active',
      priority: 'High',
      startDate: daysAgo(15),
      dueDate: daysAhead(20),
      timelineDays: 35,
      ownerId: chaitanya.id,
      vendorId: dev1.id,
      scopeSummary: '5-page corporate site with CMS, contact form, and SEO setup.',
      tags: 'urgent,new client',
      nextFollowupDate: daysAhead(3),
    },
  })

  const p2 = await prisma.project.upsert({
    where: { id: 2 },
    update: {},
    create: {
      clientId: client2.id,
      projectName: 'Bloom Cafe Branding',
      workType: 'Branding',
      deliveryModel: 'Internal',
      projectStatus: 'Active',
      priority: 'High',
      startDate: daysAgo(10),
      dueDate: daysAhead(15),
      timelineDays: 25,
      ownerId: gungun.id,
      scopeSummary: 'Full brand identity: logo, colour palette, typography, brand guide.',
      tags: 'retainer',
      nextFollowupDate: daysAhead(5),
    },
  })

  const p3 = await prisma.project.upsert({
    where: { id: 3 },
    update: {},
    create: {
      clientId: client3.id,
      projectName: 'FitZone Social Media Package',
      workType: 'Social Posts',
      deliveryModel: 'Internal',
      projectStatus: 'Active',
      priority: 'Medium',
      startDate: daysAgo(5),
      dueDate: daysAhead(25),
      timelineDays: 30,
      ownerId: gungun.id,
      scopeSummary: '12 Instagram posts + 4 reels per month. Fitness theme.',
      tags: 'retainer',
      nextFollowupDate: daysAhead(7),
    },
  })

  const p4 = await prisma.project.upsert({
    where: { id: 4 },
    update: {},
    create: {
      clientId: client4.id,
      projectName: 'Zara Jewels E-Commerce Website',
      workType: 'Website',
      deliveryModel: 'Outsourced',
      projectStatus: 'In Discussion',
      priority: 'High',
      startDate: daysAhead(5),
      dueDate: daysAhead(45),
      timelineDays: 40,
      ownerId: chaitanya.id,
      vendorId: dev2.id,
      scopeSummary: 'WooCommerce store with 200+ products, payment gateway, WhatsApp integration.',
      tags: 'new client',
      nextFollowupDate: daysAhead(2),
    },
  })

  const p5 = await prisma.project.upsert({
    where: { id: 5 },
    update: {},
    create: {
      clientId: client5.id,
      projectName: 'Singh Realty Logo Design',
      workType: 'Logo',
      deliveryModel: 'Internal',
      projectStatus: 'Completed',
      priority: 'Low',
      startDate: daysAgo(30),
      dueDate: daysAgo(10),
      timelineDays: 20,
      ownerId: gungun.id,
      scopeSummary: 'Modern logo with 3 variants (horizontal, stacked, icon-only).',
      tags: '',
    },
  })

  const p6 = await prisma.project.upsert({
    where: { id: 6 },
    update: {},
    create: {
      clientId: client1.id,
      projectName: 'NovaTech Product Launch Carousels',
      workType: 'Carousels',
      deliveryModel: 'Internal',
      projectStatus: 'Active',
      priority: 'Medium',
      startDate: daysAgo(3),
      dueDate: daysAhead(10),
      timelineDays: 13,
      ownerId: gungun.id,
      scopeSummary: '5 LinkedIn carousel posts for Q3 product launch.',
      tags: 'urgent',
      nextFollowupDate: daysAhead(4),
    },
  })

  const p7 = await prisma.project.upsert({
    where: { id: 7 },
    update: {},
    create: {
      clientId: client6.id,
      projectName: 'Yoga Studio Website Revamp',
      workType: 'Website',
      deliveryModel: 'Outsourced',
      projectStatus: 'On Hold',
      priority: 'Low',
      startDate: daysAgo(20),
      dueDate: daysAhead(30),
      timelineDays: 50,
      ownerId: chaitanya.id,
      vendorId: dev3.id,
      scopeSummary: 'Redesign existing website. New schedule booking system.',
      tags: '',
      nextFollowupDate: daysAhead(14),
    },
  })

  const p8 = await prisma.project.upsert({
    where: { id: 8 },
    update: {},
    create: {
      clientId: client2.id,
      projectName: 'Bloom Cafe Instagram Ads',
      workType: 'Social Posts',
      deliveryModel: 'Internal',
      projectStatus: 'Lead',
      priority: 'Medium',
      scopeSummary: 'Meta ads campaign for grand re-opening. 2-week burst.',
      tags: 'new client',
      nextFollowupDate: daysAhead(1),
    },
  })

  const p9 = await prisma.project.upsert({
    where: { id: 9 },
    update: {},
    create: {
      clientId: client3.id,
      projectName: 'FitZone Branding Refresh',
      workType: 'Branding',
      deliveryModel: 'Internal',
      projectStatus: 'In Discussion',
      priority: 'Medium',
      startDate: daysAhead(10),
      dueDate: daysAhead(40),
      timelineDays: 30,
      ownerId: gungun.id,
      scopeSummary: 'Update logo, colour scheme, and social templates to modern style.',
      tags: '',
      nextFollowupDate: daysAhead(3),
    },
  })

  const p10 = await prisma.project.upsert({
    where: { id: 10 },
    update: {},
    create: {
      clientId: client5.id,
      projectName: 'Singh Realty Lead-Gen Website',
      workType: 'Website',
      deliveryModel: 'Outsourced',
      projectStatus: 'Active',
      priority: 'High',
      startDate: daysAgo(8),
      dueDate: daysAhead(22),
      timelineDays: 30,
      ownerId: chaitanya.id,
      vendorId: dev1.id,
      scopeSummary: 'Single-page lead generation site with property listings and WhatsApp CTA.',
      tags: 'urgent',
      nextFollowupDate: daysAhead(2),
    },
  })

  console.log('✅ Projects created')

  // ─── ASSIGN TEAM TO PROJECTS ───
  const assignees = [
    { projectId: p2.id, userId: gungun.id },
    { projectId: p2.id, userId: priya.id },
    { projectId: p3.id, userId: rahul.id },
    { projectId: p6.id, userId: gungun.id },
    { projectId: p9.id, userId: gungun.id },
    { projectId: p9.id, userId: priya.id },
  ]
  for (const a of assignees) {
    await prisma.projectAssignee.upsert({
      where: { projectId_userId: { projectId: a.projectId, userId: a.userId } },
      update: {},
      create: a,
    })
  }

  // ─── PAYMENTS ───
  const payments = [
    { projectId: p1.id, quotedAmount: 45000, finalAmount: 45000, paymentModel: 'Milestones', amountReceived: 22500, paymentStatus: 'Partial', expectedPaymentDate: daysAhead(20) },
    { projectId: p2.id, quotedAmount: 35000, finalAmount: 35000, paymentModel: '50-50', amountReceived: 17500, paymentStatus: 'Partial', expectedPaymentDate: daysAhead(15) },
    { projectId: p3.id, quotedAmount: 18000, finalAmount: 18000, paymentModel: 'Monthly Retainer', amountReceived: 18000, paymentStatus: 'Paid' },
    { projectId: p4.id, quotedAmount: 80000, finalAmount: 80000, paymentModel: 'Milestones', amountReceived: 0, paymentStatus: 'Unpaid', expectedPaymentDate: daysAhead(5) },
    { projectId: p5.id, quotedAmount: 12000, finalAmount: 12000, paymentModel: 'Upfront', amountReceived: 12000, paymentStatus: 'Paid' },
    { projectId: p6.id, quotedAmount: 15000, finalAmount: 15000, paymentModel: 'Upfront', amountReceived: 15000, paymentStatus: 'Paid' },
    { projectId: p7.id, quotedAmount: 30000, finalAmount: 30000, paymentModel: '50-50', amountReceived: 15000, paymentStatus: 'Partial', expectedPaymentDate: daysAhead(30) },
    { projectId: p8.id, quotedAmount: 20000, finalAmount: 20000, paymentModel: 'Upfront', amountReceived: 0, paymentStatus: 'Unpaid' },
    { projectId: p9.id, quotedAmount: 28000, finalAmount: 28000, paymentModel: '50-50', amountReceived: 0, paymentStatus: 'Unpaid' },
    { projectId: p10.id, quotedAmount: 55000, finalAmount: 55000, paymentModel: 'Milestones', amountReceived: 27500, paymentStatus: 'Partial', expectedPaymentDate: daysAhead(22) },
  ]
  for (const pay of payments) {
    await prisma.payment.upsert({
      where: { projectId: pay.projectId },
      update: {},
      create: pay,
    })
  }

  console.log('✅ Payments created')

  // ─── TASKS ───
  const tasks = [
    // NovaTech Website
    { projectId: p1.id, title: 'Wireframes & Structure', taskType: 'Design', assignedToUserId: gungun.id, estimatedHours: 6, status: 'Done' },
    { projectId: p1.id, title: 'Frontend Development', taskType: 'Dev', assignedToVendorId: dev1.id, estimatedHours: 30, status: 'Doing', dueDate: daysAhead(15) },
    { projectId: p1.id, title: 'Content Writing', taskType: 'Content', assignedToUserId: priya.id, estimatedHours: 8, status: 'Done' },
    { projectId: p1.id, title: 'Client Final Approval', taskType: 'Client Approval', assignedToUserId: chaitanya.id, estimatedHours: 2, status: 'To Do', dueDate: daysAhead(18) },
    // Bloom Branding
    { projectId: p2.id, title: 'Brand Research & Mood Board', taskType: 'Design', assignedToUserId: gungun.id, estimatedHours: 5, status: 'Done' },
    { projectId: p2.id, title: 'Logo Concepts (3 directions)', taskType: 'Design', assignedToUserId: gungun.id, estimatedHours: 10, status: 'Doing', dueDate: daysAhead(5) },
    { projectId: p2.id, title: 'Brand Guide Document', taskType: 'Design', assignedToUserId: gungun.id, estimatedHours: 8, status: 'To Do', dueDate: daysAhead(12) },
    { projectId: p2.id, title: 'Copy for Brand Guide', taskType: 'Content', assignedToUserId: priya.id, estimatedHours: 4, status: 'Doing', dueDate: daysAhead(8) },
    // FitZone Social
    { projectId: p3.id, title: 'Content Calendar Planning', taskType: 'Content', assignedToUserId: priya.id, estimatedHours: 3, status: 'Done' },
    { projectId: p3.id, title: 'Post Design - Week 1 (4 posts)', taskType: 'Design', assignedToUserId: rahul.id, estimatedHours: 6, status: 'Done' },
    { projectId: p3.id, title: 'Post Design - Week 2 (4 posts)', taskType: 'Design', assignedToUserId: rahul.id, estimatedHours: 6, status: 'Doing', dueDate: daysAhead(7) },
    { projectId: p3.id, title: 'Reel Script & Captions', taskType: 'Content', assignedToUserId: priya.id, estimatedHours: 4, status: 'To Do', dueDate: daysAhead(10) },
    // NovaTech Carousels
    { projectId: p6.id, title: 'Carousel Content & Copy', taskType: 'Content', assignedToUserId: priya.id, estimatedHours: 3, status: 'Doing', dueDate: daysAhead(4) },
    { projectId: p6.id, title: 'Carousel Design (5 posts)', taskType: 'Design', assignedToUserId: gungun.id, estimatedHours: 8, status: 'To Do', dueDate: daysAhead(7) },
    // Singh Realty Website
    { projectId: p10.id, title: 'Design Mockup', taskType: 'Design', assignedToUserId: gungun.id, estimatedHours: 6, status: 'Done' },
    { projectId: p10.id, title: 'Landing Page Development', taskType: 'Dev', assignedToVendorId: dev1.id, estimatedHours: 20, status: 'Doing', dueDate: daysAhead(15) },
    { projectId: p10.id, title: 'SEO Meta Setup', taskType: 'Other', assignedToUserId: priya.id, estimatedHours: 2, status: 'To Do', dueDate: daysAhead(20) },
  ]

  for (let i = 0; i < tasks.length; i++) {
    try {
      await prisma.task.upsert({
        where: { id: i + 1 },
        update: {},
        create: tasks[i],
      })
    } catch {
      await prisma.task.create({ data: tasks[i] })
    }
  }

  console.log('✅ Tasks created')

  // ─── TIME LOGS ───
  const allTasks = await prisma.task.findMany({ where: { status: { in: ['Done', 'Doing'] } } })
  const logDate = (daysBack: number) => new Date(now.getTime() - daysBack * 86400000)

  const logs = [
    { taskId: allTasks[0]?.id, userId: gungun.id, hours: 3, date: logDate(12), note: 'Wireframe draft' },
    { taskId: allTasks[0]?.id, userId: gungun.id, hours: 3, date: logDate(11), note: 'Finalized wireframes' },
    { taskId: allTasks[2]?.id, userId: priya.id, hours: 4, date: logDate(10), note: 'Homepage + About copy' },
    { taskId: allTasks[2]?.id, userId: priya.id, hours: 4, date: logDate(9), note: 'Services + Contact copy' },
    { taskId: allTasks[4]?.id, userId: gungun.id, hours: 5, date: logDate(8), note: 'Mood board and research' },
    { taskId: allTasks[5]?.id, userId: gungun.id, hours: 4, date: logDate(5), note: 'Logo direction 1 & 2' },
    { taskId: allTasks[7]?.id, userId: priya.id, hours: 2, date: logDate(4), note: 'Brand voice draft' },
    { taskId: allTasks[8]?.id, userId: priya.id, hours: 3, date: logDate(3), note: 'Monthly content plan' },
    { taskId: allTasks[9]?.id, userId: rahul.id, hours: 6, date: logDate(6), note: 'Week 1 posts designed' },
    { taskId: allTasks[10]?.id, userId: rahul.id, hours: 3, date: logDate(1), note: 'Week 2 in progress' },
    { taskId: allTasks[12]?.id, userId: priya.id, hours: 2, date: logDate(1), note: 'Carousel copy draft' },
    { taskId: allTasks[14]?.id, userId: gungun.id, hours: 6, date: logDate(7), note: 'Landing page mockup done' },
  ]

  for (const log of logs) {
    if (log.taskId) {
      await prisma.timeLog.create({ data: log as Parameters<typeof prisma.timeLog.create>[0]['data'] })
    }
  }

  console.log('✅ Time logs created')

  // ─── ACTIVITY LOGS ───
  await prisma.activityLog.createMany({
    data: [
      { userId: chaitanya.id, projectId: p1.id, entity: 'Project', entityId: p1.id, action: 'Created', details: 'NovaTech Corporate Website created' },
      { userId: gungun.id, projectId: p2.id, entity: 'Project', entityId: p2.id, action: 'Status Changed', details: 'Status → Active' },
      { userId: chaitanya.id, projectId: p4.id, entity: 'Payment', entityId: p4.id, action: 'Updated', details: 'Payment details added: ₹80,000' },
      { userId: gungun.id, projectId: p5.id, entity: 'Project', entityId: p5.id, action: 'Status Changed', details: 'Status → Completed' },
      { userId: priya.id, entity: 'Task', action: 'Updated', details: 'Content Writing marked Done' },
    ],
    skipDuplicates: true,
  })

  console.log('✅ Activity logs created')
  console.log('\n🎉 we2design AgencyOS seed complete!')
  console.log('\n📧 Login credentials:')
  console.log('   Admin  → chaitanya@we2design.in / admin123')
  console.log('   Manager → gungun@we2design.in / team123')
  console.log('   Team    → priya@we2design.in / team123')
  console.log('   Team    → rahul@we2design.in / team123')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
