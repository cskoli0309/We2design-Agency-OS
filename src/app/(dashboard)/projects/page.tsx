'use client'
import { useEffect, useState, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import {
  Plus, Search, SlidersHorizontal, LayoutList, Columns,
  Download, AlertTriangle, CalendarDays, Zap, Edit2, Trash2, MoreHorizontal,
} from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { Badge, projectStatusVariant, priorityVariant, paymentVariant } from '@/components/ui/Badge'
import { formatCurrency, formatDate, daysLeft, isOverdue, calcRiskScore } from '@/lib/utils'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import EmptyState from '@/components/ui/EmptyState'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import Link from 'next/link'

const STATUSES = ['Lead', 'In Discussion', 'Active', 'On Hold', 'Completed', 'Cancelled']
const WORK_TYPES = ['Website', 'Logo', 'Social Posts', 'Carousels', 'Branding', 'Other']
const PRIORITIES = ['Low', 'Medium', 'High']
const PAYMENT_MODELS = ['Upfront', '50-50', 'Milestones', 'Monthly Retainer', 'Custom']

type Project = {
  id: number; projectName: string; workType: string; deliveryModel: string
  projectStatus: string; priority: string; startDate?: string; dueDate?: string
  timelineDays?: number; nextFollowupDate?: string; tags?: string; scopeSummary?: string; notes?: string
  client: { id: number; name: string; company?: string }
  owner?: { id: number; name: string; department: string }
  vendor?: { id: number; name: string }
  assignees: { user: { id: number; name: string; department: string } }[]
  payment?: { id: number; quotedAmount: number; finalAmount: number; amountReceived: number; paymentStatus: string; paymentModel: string; expectedPaymentDate?: string }
  tasks: { id: number; status: string; estimatedHours: number }[]
  vendorId?: number; ownerId?: number
}

type Member = { id: number; name: string; department: string }
type Client = { id: number; name: string; company?: string }
type Vendor = { id: number; name: string }

const KANBAN_COLS: { status: string; color: string }[] = [
  { status: 'Lead', color: 'border-blue-300 bg-blue-50' },
  { status: 'In Discussion', color: 'border-violet-300 bg-violet-50' },
  { status: 'Active', color: 'border-emerald-300 bg-emerald-50' },
  { status: 'On Hold', color: 'border-amber-300 bg-amber-50' },
  { status: 'Completed', color: 'border-slate-300 bg-slate-50' },
  { status: 'Cancelled', color: 'border-red-300 bg-red-50' },
]

function ProjectFormModal({ open, onClose, onSave, initial, clients, members, vendors }: {
  open: boolean; onClose: () => void; onSave: (data: Record<string, unknown>) => void
  initial?: Project | null; clients: Client[]; members: Member[]; vendors: Vendor[]
}) {
  const [form, setForm] = useState<Record<string, unknown>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (initial) {
      setForm({
        clientId: initial.client.id, projectName: initial.projectName, workType: initial.workType,
        projectStatus: initial.projectStatus, priority: initial.priority, deliveryModel: initial.deliveryModel,
        startDate: initial.startDate ? initial.startDate.slice(0, 10) : '',
        dueDate: initial.dueDate ? initial.dueDate.slice(0, 10) : '',
        ownerId: initial.ownerId ?? '', vendorId: initial.vendorId ?? '',
        scopeSummary: initial.scopeSummary ?? '', notes: initial.notes ?? '',
        nextFollowupDate: initial.nextFollowupDate ? initial.nextFollowupDate.slice(0, 10) : '',
        tags: initial.tags ?? '',
        assigneeIds: initial.assignees.map(a => a.user.id),
        quotedAmount: initial.payment?.quotedAmount ?? '',
        finalAmount: initial.payment?.finalAmount ?? '',
        amountReceived: initial.payment?.amountReceived ?? '',
        paymentModel: initial.payment?.paymentModel ?? 'Upfront',
        expectedPaymentDate: initial.payment?.expectedPaymentDate ? initial.payment.expectedPaymentDate.slice(0, 10) : '',
      })
    } else {
      setForm({ projectStatus: 'Lead', priority: 'Medium', workType: 'Branding', paymentModel: 'Upfront', assigneeIds: [] })
    }
  }, [initial, open])

  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(prev => ({ ...prev, [k]: e.target.value }))

  const toggleAssignee = (id: number) => {
    const ids = (form.assigneeIds as number[]) ?? []
    setForm(prev => ({ ...prev, assigneeIds: ids.includes(id) ? ids.filter(i => i !== id) : [...ids, id] }))
  }

  async function submit() {
    setSaving(true)
    const { quotedAmount, finalAmount, amountReceived, paymentModel, expectedPaymentDate, ...rest } = form
    const payload = {
      ...rest,
      clientId: +rest.clientId,
      ownerId: rest.ownerId ? +rest.ownerId : null,
      vendorId: rest.vendorId ? +rest.vendorId : null,
      startDate: rest.startDate || null,
      dueDate: rest.dueDate || null,
      nextFollowupDate: rest.nextFollowupDate || null,
      paymentData: {
        quotedAmount: +(quotedAmount ?? 0), finalAmount: +(finalAmount ?? 0),
        amountReceived: +(amountReceived ?? 0), paymentModel,
        expectedPaymentDate: expectedPaymentDate || null,
      },
    }
    await onSave(payload)
    setSaving(false)
  }

  const isWebsite = form.workType === 'Website'

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit Project' : 'New Project'} size="xl"
      footer={
        <>
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={submit} disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save Project'}</button>
        </>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="label">Client *</label>
          <select className="input" value={form.clientId as string ?? ''} onChange={f('clientId')}>
            <option value="">Select client…</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.name}{c.company ? ` (${c.company})` : ''}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Project Name *</label>
          <input className="input" value={form.projectName as string ?? ''} onChange={f('projectName')} placeholder="e.g. Bloom Cafe Website" />
        </div>
        <div>
          <label className="label">Work Type *</label>
          <select className="input" value={form.workType as string ?? ''} onChange={f('workType')}>
            {WORK_TYPES.map(t => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Status</label>
          <select className="input" value={form.projectStatus as string ?? ''} onChange={f('projectStatus')}>
            {STATUSES.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Priority</label>
          <select className="input" value={form.priority as string ?? ''} onChange={f('priority')}>
            {PRIORITIES.map(p => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Project Owner (Internal)</label>
          <select className="input" value={form.ownerId as string ?? ''} onChange={f('ownerId')}>
            <option value="">None</option>
            {members.map(m => <option key={m.id} value={m.id}>{m.name} · {m.department}</option>)}
          </select>
        </div>
        {isWebsite && (
          <div>
            <label className="label">Outsource Vendor <span className="text-red-500">*</span></label>
            <select className="input" value={form.vendorId as string ?? ''} onChange={f('vendorId')}>
              <option value="">Select vendor…</option>
              {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </div>
        )}
        <div>
          <label className="label">Start Date</label>
          <input className="input" type="date" value={form.startDate as string ?? ''} onChange={f('startDate')} />
        </div>
        <div>
          <label className="label">Due Date</label>
          <input className="input" type="date" value={form.dueDate as string ?? ''} onChange={f('dueDate')} />
        </div>
        <div>
          <label className="label">Next Follow-up</label>
          <input className="input" type="date" value={form.nextFollowupDate as string ?? ''} onChange={f('nextFollowupDate')} />
        </div>
        <div>
          <label className="label">Tags (comma separated)</label>
          <input className="input" value={form.tags as string ?? ''} onChange={f('tags')} placeholder="urgent, retainer, new client" />
        </div>
        <div className="md:col-span-2">
          <label className="label">Scope Summary</label>
          <textarea className="input" rows={2} value={form.scopeSummary as string ?? ''} onChange={f('scopeSummary')} placeholder="Brief description of deliverables…" />
        </div>
        <div className="md:col-span-2">
          <label className="label">Internal Team (multi-select)</label>
          <div className="flex flex-wrap gap-2 mt-1">
            {members.map(m => {
              const ids = (form.assigneeIds as number[]) ?? []
              const sel = ids.includes(m.id)
              return (
                <button key={m.id} type="button" onClick={() => toggleAssignee(m.id)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${sel ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300'}`}>
                  {m.name}
                </button>
              )
            })}
          </div>
        </div>

        {/* Payment section */}
        <div className="md:col-span-2 border-t pt-4 mt-2">
          <p className="text-sm font-semibold text-slate-600 mb-3">Budget & Payment</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="label">Quoted (₹)</label>
              <input className="input" type="number" value={form.quotedAmount as string ?? ''} onChange={f('quotedAmount')} placeholder="0" />
            </div>
            <div>
              <label className="label">Final Amount (₹)</label>
              <input className="input" type="number" value={form.finalAmount as string ?? ''} onChange={f('finalAmount')} placeholder="0" />
            </div>
            <div>
              <label className="label">Received (₹)</label>
              <input className="input" type="number" value={form.amountReceived as string ?? ''} onChange={f('amountReceived')} placeholder="0" />
            </div>
            <div>
              <label className="label">Payment Model</label>
              <select className="input" value={form.paymentModel as string ?? ''} onChange={f('paymentModel')}>
                {PAYMENT_MODELS.map(m => <option key={m}>{m}</option>)}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="label">Expected Payment Date</label>
              <input className="input" type="date" value={form.expectedPaymentDate as string ?? ''} onChange={f('expectedPaymentDate')} />
            </div>
          </div>
        </div>
      </div>
    </Modal>
  )
}

function RiskDot({ score }: { score: number }) {
  if (score === 0) return null
  const color = score >= 3 ? 'bg-red-500' : score >= 2 ? 'bg-amber-400' : 'bg-yellow-300'
  return <span className={`inline-block w-2 h-2 rounded-full ${color} flex-shrink-0`} title={`Risk score: ${score}`} />
}

export default function ProjectsPage() {
  const { data: session } = useSession()
  const [projects, setProjects] = useState<Project[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<'table' | 'kanban'>('table')
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterPriority, setFilterPriority] = useState('')
  const [filterPayment, setFilterPayment] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editProject, setEditProject] = useState<Project | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [showFilters, setShowFilters] = useState(false)

  const canEdit = ['Admin', 'Manager'].includes(session?.user?.role ?? '')

  const load = useCallback(() => {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (filterStatus) params.set('status', filterStatus)
    if (filterType) params.set('workType', filterType)
    if (filterPriority) params.set('priority', filterPriority)
    if (filterPayment) params.set('paymentStatus', filterPayment)
    Promise.all([
      fetch(`/api/projects?${params}`).then(r => r.json()),
      fetch('/api/team').then(r => r.json()),
      fetch('/api/clients').then(r => r.json()),
      fetch('/api/vendors').then(r => r.json()),
    ]).then(([p, m, c, v]) => { setProjects(p); setMembers(m); setClients(c); setVendors(v) })
      .finally(() => setLoading(false))
  }, [search, filterStatus, filterType, filterPriority, filterPayment])

  useEffect(() => { load() }, [load])

  async function handleSave(data: Record<string, unknown>) {
    const url = editProject ? `/api/projects/${editProject.id}` : '/api/projects'
    const method = editProject ? 'PATCH' : 'POST'
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
    setShowForm(false); setEditProject(null); load()
  }

  async function handleDelete() {
    if (!deleteId) return
    await fetch(`/api/projects/${deleteId}`, { method: 'DELETE' })
    setDeleteId(null); load()
  }

  const filtered = projects

  return (
    <div className="space-y-5 fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Projects</h1>
          <p className="text-sm text-slate-500 mt-0.5">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex items-center gap-2">
          <a href="/api/export?type=projects" className="btn-secondary btn-sm"><Download className="w-3.5 h-3.5" /> Export CSV</a>
          {canEdit && (
            <button onClick={() => { setEditProject(null); setShowForm(true) }} className="btn-primary">
              <Plus className="w-4 h-4" /> New Project
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4 space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input className="input pl-9" placeholder="Search projects or clients…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <button onClick={() => setShowFilters(!showFilters)} className={`btn-secondary ${showFilters ? 'bg-brand-50 border-brand-200 text-brand-700' : ''}`}>
            <SlidersHorizontal className="w-4 h-4" /> Filters
          </button>
          <div className="flex rounded-lg border border-slate-200 overflow-hidden">
            <button onClick={() => setView('table')} className={`px-3 py-1.5 text-sm transition-colors ${view === 'table' ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}>
              <LayoutList className="w-4 h-4" />
            </button>
            <button onClick={() => setView('kanban')} className={`px-3 py-1.5 text-sm transition-colors ${view === 'kanban' ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}>
              <Columns className="w-4 h-4" />
            </button>
          </div>
        </div>
        {showFilters && (
          <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-100">
            <select className="input w-auto" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="">All Status</option>
              {STATUSES.map(s => <option key={s}>{s}</option>)}
            </select>
            <select className="input w-auto" value={filterType} onChange={e => setFilterType(e.target.value)}>
              <option value="">All Types</option>
              {WORK_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
            <select className="input w-auto" value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
              <option value="">All Priority</option>
              {PRIORITIES.map(p => <option key={p}>{p}</option>)}
            </select>
            <select className="input w-auto" value={filterPayment} onChange={e => setFilterPayment(e.target.value)}>
              <option value="">All Payments</option>
              {['Unpaid', 'Partial', 'Paid'].map(p => <option key={p}>{p}</option>)}
            </select>
            {(filterStatus || filterType || filterPriority || filterPayment) && (
              <button onClick={() => { setFilterStatus(''); setFilterType(''); setFilterPriority(''); setFilterPayment('') }} className="text-xs text-red-500 hover:underline">Clear filters</button>
            )}
          </div>
        )}
      </div>

      {loading ? <LoadingSpinner /> : view === 'table' ? (
        /* TABLE VIEW */
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  {['Client / Project', 'Type', 'Status', 'Priority', 'Owner', 'Budget', 'Pending', 'Payment', 'Timeline', 'Follow-up', ''].map(h => (
                    <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.length === 0 ? (
                  <tr><td colSpan={11} className="px-4 py-8 text-center text-slate-400 text-sm">No projects found.</td></tr>
                ) : filtered.map(p => {
                  const pending = (p.payment?.finalAmount ?? 0) - (p.payment?.amountReceived ?? 0)
                  const risk = calcRiskScore({ dueDate: p.dueDate, projectStatus: p.projectStatus, nextFollowupDate: p.nextFollowupDate, payment: p.payment ? { amountReceived: p.payment.amountReceived, finalAmount: p.payment.finalAmount } : null, tasks: p.tasks })
                  const overdue = isOverdue(p.dueDate, p.projectStatus)
                  return (
                    <tr key={p.id} className={`table-row-hover ${overdue ? 'bg-red-50/30' : ''}`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <RiskDot score={risk} />
                          <div>
                            <Link href={`/projects/${p.id}`} className="font-medium text-slate-800 hover:text-brand-600">{p.projectName}</Link>
                            <div className="text-xs text-slate-400">{p.client.name}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3"><span className="badge bg-slate-100 text-slate-600">{p.workType}</span></td>
                      <td className="px-4 py-3"><Badge variant={projectStatusVariant(p.projectStatus)}>{p.projectStatus}</Badge></td>
                      <td className="px-4 py-3"><Badge variant={priorityVariant(p.priority)}>{p.priority}</Badge></td>
                      <td className="px-4 py-3 text-xs text-slate-600">{p.owner?.name ?? '—'}</td>
                      <td className="px-4 py-3 font-medium text-slate-700">{p.payment ? formatCurrency(p.payment.finalAmount) : '—'}</td>
                      <td className="px-4 py-3 font-semibold text-amber-600">{pending > 0 ? formatCurrency(pending) : <span className="text-emerald-500">✓</span>}</td>
                      <td className="px-4 py-3">{p.payment ? <Badge variant={paymentVariant(p.payment.paymentStatus)}>{p.payment.paymentStatus}</Badge> : '—'}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {p.dueDate ? (
                          <span className={overdue ? 'text-red-500 font-medium' : ''}>
                            {overdue ? '⚠ ' : ''}{formatDate(p.dueDate)}
                          </span>
                        ) : '—'}
                        {p.timelineDays && <div className="text-slate-400">{p.timelineDays}d</div>}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{formatDate(p.nextFollowupDate) !== '—' ? formatDate(p.nextFollowupDate) : <span className="text-amber-400">Not set</span>}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Link href={`/projects/${p.id}`} className="btn-ghost btn-sm"><MoreHorizontal className="w-3.5 h-3.5" /></Link>
                          {canEdit && (
                            <>
                              <button onClick={() => { setEditProject(p); setShowForm(true) }} className="btn-ghost btn-sm"><Edit2 className="w-3.5 h-3.5" /></button>
                              <button onClick={() => setDeleteId(p.id)} className="btn-ghost btn-sm text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* KANBAN VIEW */
        <div className="flex gap-4 overflow-x-auto pb-4">
          {KANBAN_COLS.map(col => {
            const cols = filtered.filter(p => p.projectStatus === col.status)
            return (
              <div key={col.status} className="flex-shrink-0 w-72">
                <div className={`rounded-xl border-2 ${col.color} p-3`}>
                  <div className="flex items-center justify-between mb-3">
                    <Badge variant={projectStatusVariant(col.status)}>{col.status}</Badge>
                    <span className="text-xs font-bold text-slate-500">{cols.length}</span>
                  </div>
                  <div className="space-y-2">
                    {cols.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-4">No projects</p>
                    ) : cols.map(p => (
                      <Link key={p.id} href={`/projects/${p.id}`}>
                        <div className="bg-white rounded-lg p-3 shadow-sm border border-slate-100 hover:border-brand-200 transition-all group cursor-pointer">
                          <div className="flex items-start justify-between gap-1 mb-1">
                            <p className="text-sm font-medium text-slate-800 group-hover:text-brand-600 leading-snug">{p.projectName}</p>
                            <Badge variant={priorityVariant(p.priority)}>{p.priority.charAt(0)}</Badge>
                          </div>
                          <p className="text-xs text-slate-400 mb-2">{p.client.name}</p>
                          <div className="flex items-center justify-between">
                            <span className="badge bg-slate-100 text-slate-600 text-xs">{p.workType}</span>
                            {p.dueDate && (
                              <span className={`text-xs ${isOverdue(p.dueDate, p.projectStatus) ? 'text-red-500 font-medium' : 'text-slate-400'}`}>
                                {isOverdue(p.dueDate, p.projectStatus) ? '⚠ ' : ''}{formatDate(p.dueDate)}
                              </span>
                            )}
                          </div>
                          {p.payment && (
                            <div className="mt-2 pt-2 border-t border-slate-50 flex items-center justify-between">
                              <span className="text-xs text-slate-400">{formatCurrency(p.payment.finalAmount)}</span>
                              <Badge variant={paymentVariant(p.payment.paymentStatus)}>{p.payment.paymentStatus}</Badge>
                            </div>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modals */}
      <ProjectFormModal open={showForm} onClose={() => { setShowForm(false); setEditProject(null) }} onSave={handleSave}
        initial={editProject} clients={clients} members={members} vendors={vendors} />
      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete}
        title="Delete project?" description="This will permanently delete the project and all related tasks and payments." />
    </div>
  )
}
