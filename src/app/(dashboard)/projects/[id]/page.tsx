'use client'
import { useEffect, useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import {
  ArrowLeft, Clock, CheckCircle2, AlertCircle, Circle, Plus,
  Edit2, ExternalLink, IndianRupee, Calendar, Activity,
} from 'lucide-react'
import { Badge, projectStatusVariant, priorityVariant, paymentVariant } from '@/components/ui/Badge'
import { formatCurrency, formatDate, isOverdue, calcRiskScore } from '@/lib/utils'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import Modal from '@/components/ui/Modal'
import Link from 'next/link'

type Task = {
  id: number; title: string; taskType: string; status: string; estimatedHours: number; dueDate?: string; notes?: string
  assignedUser?: { id: number; name: string }; assignedVendor?: { id: number; name: string }
  timeLogs: { id: number; hours: number; user: { name: string }; date: string; note?: string }[]
}

type Project = {
  id: number; projectName: string; workType: string; deliveryModel: string; projectStatus: string; priority: string
  startDate?: string; dueDate?: string; timelineDays?: number; nextFollowupDate?: string; notes?: string; scopeSummary?: string; tags?: string
  client: { id: number; name: string; company?: string; email?: string }
  owner?: { id: number; name: string; department: string; email: string }
  vendor?: { id: number; name: string; email?: string; reliabilityScore: number }
  assignees: { user: { id: number; name: string; department: string } }[]
  payment?: { id: number; quotedAmount: number; finalAmount: number; amountReceived: number; paymentStatus: string; paymentModel: string; invoiceLink?: string; paymentNotes?: string; expectedPaymentDate?: string }
  tasks: Task[]
  activityLogs: { id: number; action: string; details?: string; createdAt: string; user?: { name: string }; entity: string }[]
}

function TaskIcon({ status }: { status: string }) {
  if (status === 'Done') return <CheckCircle2 className="w-4 h-4 text-emerald-500" />
  if (status === 'Doing') return <Clock className="w-4 h-4 text-brand-500" />
  if (status === 'Blocked') return <AlertCircle className="w-4 h-4 text-red-500" />
  return <Circle className="w-4 h-4 text-slate-300" />
}

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { data: session } = useSession()
  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [showTaskModal, setShowTaskModal] = useState(false)
  const [showLogModal, setShowLogModal] = useState(false)
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [taskForm, setTaskForm] = useState<Record<string, unknown>>({})
  const [logForm, setLogForm] = useState({ hours: '', note: '', date: new Date().toISOString().slice(0, 10) })
  const [saving, setSaving] = useState(false)
  const [vendors, setVendors] = useState<{ id: number; name: string }[]>([])
  const [members, setMembers] = useState<{ id: number; name: string }[]>([])

  const canEdit = ['Admin', 'Manager', 'Team'].includes(session?.user?.role ?? '')

  const load = useCallback(() => {
    Promise.all([
      fetch(`/api/projects/${id}`).then(r => r.json()),
      fetch('/api/vendors').then(r => r.json()),
      fetch('/api/team').then(r => r.json()),
    ]).then(([p, v, m]) => { setProject(p); setVendors(v); setMembers(m) })
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => { load() }, [load])

  async function updateStatus(status: string) {
    await fetch(`/api/projects/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ projectStatus: status }) })
    load()
  }

  async function saveTask() {
    setSaving(true)
    const payload = { ...taskForm, projectId: +id!, estimatedHours: +(taskForm.estimatedHours ?? 0), assignedToUserId: taskForm.assignedToUserId ? +taskForm.assignedToUserId : null, assignedToVendorId: taskForm.assignedToVendorId ? +taskForm.assignedToVendorId : null, dueDate: taskForm.dueDate || null }
    if (selectedTask) {
      await fetch(`/api/tasks/${selectedTask.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    } else {
      await fetch('/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    }
    setSaving(false); setShowTaskModal(false); setSelectedTask(null); load()
  }

  async function logTime() {
    setSaving(true)
    await fetch('/api/timelogs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ taskId: selectedTask!.id, userId: +session!.user.id, hours: +logForm.hours, note: logForm.note, date: logForm.date }) })
    setSaving(false); setShowLogModal(false); setSelectedTask(null); load()
  }

  async function updateTaskStatus(taskId: number, status: string) {
    await fetch(`/api/tasks/${taskId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) })
    load()
  }

  if (loading) return <LoadingSpinner />
  if (!project) return <div className="text-slate-500 text-center py-16">Project not found.</div>

  const risk = calcRiskScore({ dueDate: project.dueDate, projectStatus: project.projectStatus, nextFollowupDate: project.nextFollowupDate, payment: project.payment ? { amountReceived: project.payment.amountReceived, finalAmount: project.payment.finalAmount } : null, tasks: project.tasks })
  const totalEstHours = project.tasks.reduce((s, t) => s + t.estimatedHours, 0)
  const totalLoggedHours = project.tasks.reduce((s, t) => s + t.timeLogs.reduce((ls, l) => ls + l.hours, 0), 0)
  const pending = (project.payment?.finalAmount ?? 0) - (project.payment?.amountReceived ?? 0)

  const TASK_TYPES = ['Design', 'Content', 'Review', 'Dev', 'Client Approval', 'Other']
  const TASK_STATUSES = ['To Do', 'Doing', 'Blocked', 'Done']

  return (
    <div className="space-y-5 fade-in max-w-6xl">
      {/* Back + Header */}
      <div>
        <button onClick={() => router.back()} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-600 mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Projects
        </button>
        <div className="flex flex-wrap items-start gap-4 justify-between">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold text-slate-800">{project.projectName}</h1>
              <Badge variant={projectStatusVariant(project.projectStatus)}>{project.projectStatus}</Badge>
              <Badge variant={priorityVariant(project.priority)}>{project.priority}</Badge>
              {risk >= 2 && <span className="badge bg-red-50 text-red-600"><AlertCircle className="w-3 h-3 mr-0.5" /> Risk: {risk}</span>}
            </div>
            <p className="text-slate-500 text-sm mt-1">{project.client.name}{project.client.company ? ` · ${project.client.company}` : ''} · {project.workType}</p>
          </div>
          {canEdit && (
            <div className="flex items-center gap-2">
              <select
                value={project.projectStatus}
                onChange={e => updateStatus(e.target.value)}
                className="input w-auto text-sm font-medium border-brand-200 focus:ring-brand-500/30"
              >
                {['Lead', 'In Discussion', 'Active', 'On Hold', 'Completed', 'Cancelled'].map(s => <option key={s}>{s}</option>)}
              </select>
              <Link href={`/projects`} className="btn-secondary btn-sm"><Edit2 className="w-3.5 h-3.5" /> Edit</Link>
            </div>
          )}
        </div>
      </div>

      {/* Info grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <p className="text-xs text-slate-400 font-medium mb-1">Budget</p>
          <p className="text-lg font-bold text-slate-800">{project.payment ? formatCurrency(project.payment.finalAmount) : '—'}</p>
          {project.payment && <p className="text-xs text-slate-400">{project.payment.paymentModel}</p>}
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-400 font-medium mb-1">Pending</p>
          <p className={`text-lg font-bold ${pending > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{pending > 0 ? formatCurrency(pending) : '✓ Paid'}</p>
          {project.payment && <Badge variant={paymentVariant(project.payment.paymentStatus)}>{project.payment.paymentStatus}</Badge>}
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-400 font-medium mb-1">Timeline</p>
          <p className="text-lg font-bold text-slate-800">{project.timelineDays ? `${project.timelineDays}d` : '—'}</p>
          <p className={`text-xs ${isOverdue(project.dueDate, project.projectStatus) ? 'text-red-500 font-medium' : 'text-slate-400'}`}>
            {isOverdue(project.dueDate, project.projectStatus) ? '⚠ Overdue · ' : ''}{formatDate(project.dueDate)}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-400 font-medium mb-1">Time Logged</p>
          <p className="text-lg font-bold text-slate-800">{totalLoggedHours}h <span className="text-base font-normal text-slate-400">/ {totalEstHours}h</span></p>
          <p className="text-xs text-slate-400">Est. vs logged</p>
        </div>
      </div>

      {/* Two column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Tasks + Activity */}
        <div className="lg:col-span-2 space-y-5">
          {/* Tasks */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="section-title">Tasks ({project.tasks.length})</h2>
              {canEdit && (
                <button onClick={() => { setTaskForm({ status: 'To Do', taskType: 'Design', estimatedHours: '2' }); setSelectedTask(null); setShowTaskModal(true) }} className="btn-primary btn-sm">
                  <Plus className="w-3.5 h-3.5" /> Add Task
                </button>
              )}
            </div>
            {project.tasks.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-6">No tasks yet. Add your first task to start tracking delivery.</p>
            ) : (
              <div className="space-y-2">
                {project.tasks.map(task => {
                  const logged = task.timeLogs.reduce((s, l) => s + l.hours, 0)
                  return (
                    <div key={task.id} className="flex items-start gap-3 p-3 rounded-lg border border-slate-100 hover:border-slate-200 transition-colors group">
                      <div className="mt-0.5 flex-shrink-0">
                        <TaskIcon status={task.status} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium text-slate-700">{task.title}</p>
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => { setSelectedTask(task); setShowLogModal(true); setLogForm({ hours: '', note: '', date: new Date().toISOString().slice(0, 10) }) }} className="btn-ghost btn-sm">
                              <Clock className="w-3 h-3" />
                            </button>
                            {canEdit && (
                              <button onClick={() => { setSelectedTask(task); setTaskForm({ title: task.title, taskType: task.taskType, status: task.status, estimatedHours: task.estimatedHours, assignedToUserId: task.assignedUser?.id ?? '', assignedToVendorId: task.assignedVendor?.id ?? '', dueDate: task.dueDate?.slice(0, 10) ?? '', notes: task.notes ?? '' }); setShowTaskModal(true) }} className="btn-ghost btn-sm">
                                <Edit2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <span className="badge bg-slate-100 text-slate-600 text-xs">{task.taskType}</span>
                          {task.assignedUser && <span className="text-xs text-slate-400">{task.assignedUser.name}</span>}
                          {task.assignedVendor && <span className="text-xs text-slate-400">🔧 {task.assignedVendor.name}</span>}
                          <span className="text-xs text-slate-400">{logged}h / {task.estimatedHours}h</span>
                          {task.dueDate && <span className={`text-xs ${isOverdue(task.dueDate, task.status) ? 'text-red-500' : 'text-slate-400'}`}>{formatDate(task.dueDate)}</span>}
                        </div>
                      </div>
                      <select
                        value={task.status}
                        onChange={e => updateTaskStatus(task.id, e.target.value)}
                        className="text-xs border border-slate-200 rounded-md px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-brand-400 flex-shrink-0"
                      >
                        {TASK_STATUSES.map(s => <option key={s}>{s}</option>)}
                      </select>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Activity Log */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-4 h-4 text-slate-400" />
              <h2 className="section-title">Activity Log</h2>
            </div>
            <div className="space-y-2">
              {project.activityLogs.length === 0 ? (
                <p className="text-sm text-slate-400">No activity yet.</p>
              ) : project.activityLogs.map(log => (
                <div key={log.id} className="flex items-start gap-3 py-2 border-b border-slate-50 last:border-0">
                  <div className="w-1.5 h-1.5 rounded-full bg-brand-400 mt-1.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-slate-700">
                      <span className="font-medium">{log.user?.name ?? 'System'}</span>
                      {' '}{log.action.toLowerCase()} {log.entity.toLowerCase()}
                      {log.details ? ` — ${log.details}` : ''}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">{formatDate(log.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Details */}
        <div className="space-y-4">
          {/* Team */}
          <div className="card p-4">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Team</h3>
            <div className="space-y-2">
              {project.owner && (
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-brand-100 flex items-center justify-center text-xs font-bold text-brand-700">{project.owner.name.charAt(0)}</div>
                  <div>
                    <p className="text-xs font-medium text-slate-700">{project.owner.name}</p>
                    <p className="text-xs text-slate-400">Owner · {project.owner.department}</p>
                  </div>
                </div>
              )}
              {project.assignees.map(a => (
                <div key={a.user.id} className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-600">{a.user.name.charAt(0)}</div>
                  <div>
                    <p className="text-xs font-medium text-slate-700">{a.user.name}</p>
                    <p className="text-xs text-slate-400">{a.user.department}</p>
                  </div>
                </div>
              ))}
              {project.vendor && (
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <div className="w-7 h-7 rounded-full bg-amber-100 flex items-center justify-center text-xs">🔧</div>
                  <div>
                    <p className="text-xs font-medium text-slate-700">{project.vendor.name}</p>
                    <p className="text-xs text-slate-400">Vendor · ⭐ {project.vendor.reliabilityScore}/5</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Dates */}
          <div className="card p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-700">Dates</h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-slate-400">Start</span><span className="font-medium">{formatDate(project.startDate)}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Due</span><span className={`font-medium ${isOverdue(project.dueDate, project.projectStatus) ? 'text-red-500' : ''}`}>{formatDate(project.dueDate)}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Follow-up</span><span className="font-medium">{formatDate(project.nextFollowupDate)}</span></div>
            </div>
          </div>

          {/* Payment */}
          {project.payment && (
            <div className="card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-700">Payment</h3>
                <Badge variant={paymentVariant(project.payment.paymentStatus)}>{project.payment.paymentStatus}</Badge>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between"><span className="text-slate-400">Total</span><span className="font-medium">{formatCurrency(project.payment.finalAmount)}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Received</span><span className="font-medium text-emerald-600">{formatCurrency(project.payment.amountReceived)}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Pending</span><span className="font-semibold text-amber-600">{formatCurrency(pending)}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Model</span><span>{project.payment.paymentModel}</span></div>
                {project.payment.expectedPaymentDate && <div className="flex justify-between"><span className="text-slate-400">Expected</span><span>{formatDate(project.payment.expectedPaymentDate)}</span></div>}
                {project.payment.invoiceLink && <a href={project.payment.invoiceLink} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-brand-600 hover:underline mt-1"><ExternalLink className="w-3 h-3" /> Invoice Link</a>}
              </div>
            </div>
          )}

          {/* Scope */}
          {(project.scopeSummary || project.notes) && (
            <div className="card p-4 space-y-2">
              <h3 className="text-sm font-semibold text-slate-700">Notes</h3>
              {project.scopeSummary && <p className="text-xs text-slate-600">{project.scopeSummary}</p>}
              {project.notes && <p className="text-xs text-slate-500 mt-1">{project.notes}</p>}
            </div>
          )}

          {/* Tags */}
          {project.tags && (
            <div className="flex flex-wrap gap-1.5">
              {project.tags.split(',').map(t => t.trim()).filter(Boolean).map(t => (
                <span key={t} className="badge bg-brand-50 text-brand-700 text-xs">{t}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Task Modal */}
      <Modal open={showTaskModal} onClose={() => { setShowTaskModal(false); setSelectedTask(null) }}
        title={selectedTask ? 'Edit Task' : 'Add Task'}
        footer={
          <>
            <button onClick={() => { setShowTaskModal(false); setSelectedTask(null) }} className="btn-secondary">Cancel</button>
            <button onClick={saveTask} disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save'}</button>
          </>
        }
      >
        <div className="space-y-3">
          <div><label className="label">Title *</label><input className="input" value={taskForm.title as string ?? ''} onChange={e => setTaskForm(p => ({ ...p, title: e.target.value }))} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Task Type</label>
              <select className="input" value={taskForm.taskType as string ?? ''} onChange={e => setTaskForm(p => ({ ...p, taskType: e.target.value }))}>
                {TASK_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div><label className="label">Status</label>
              <select className="input" value={taskForm.status as string ?? ''} onChange={e => setTaskForm(p => ({ ...p, status: e.target.value }))}>
                {TASK_STATUSES.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div><label className="label">Est. Hours</label><input className="input" type="number" value={taskForm.estimatedHours as string ?? ''} onChange={e => setTaskForm(p => ({ ...p, estimatedHours: e.target.value }))} /></div>
            <div><label className="label">Due Date</label><input className="input" type="date" value={taskForm.dueDate as string ?? ''} onChange={e => setTaskForm(p => ({ ...p, dueDate: e.target.value }))} /></div>
          </div>
          <div><label className="label">Assign to (Internal)</label>
            <select className="input" value={taskForm.assignedToUserId as string ?? ''} onChange={e => setTaskForm(p => ({ ...p, assignedToUserId: e.target.value, assignedToVendorId: '' }))}>
              <option value="">None</option>
              {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
          {project.workType === 'Website' && (
            <div><label className="label">Assign to (Vendor — Website only)</label>
              <select className="input" value={taskForm.assignedToVendorId as string ?? ''} onChange={e => setTaskForm(p => ({ ...p, assignedToVendorId: e.target.value, assignedToUserId: '' }))}>
                <option value="">None</option>
                {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </div>
          )}
          <div><label className="label">Notes</label><textarea className="input" rows={2} value={taskForm.notes as string ?? ''} onChange={e => setTaskForm(p => ({ ...p, notes: e.target.value }))} /></div>
        </div>
      </Modal>

      {/* Time Log Modal */}
      <Modal open={showLogModal} onClose={() => { setShowLogModal(false); setSelectedTask(null) }}
        title={`Log Time — ${selectedTask?.title}`}
        footer={
          <>
            <button onClick={() => setShowLogModal(false)} className="btn-secondary">Cancel</button>
            <button onClick={logTime} disabled={saving} className="btn-primary"><Clock className="w-3.5 h-3.5" /> {saving ? 'Saving…' : 'Log Time'}</button>
          </>
        }
      >
        <div className="space-y-3">
          <div><label className="label">Date</label><input className="input" type="date" value={logForm.date} onChange={e => setLogForm(p => ({ ...p, date: e.target.value }))} /></div>
          <div><label className="label">Hours *</label><input className="input" type="number" step="0.5" min="0.5" value={logForm.hours} onChange={e => setLogForm(p => ({ ...p, hours: e.target.value }))} placeholder="e.g. 2.5" /></div>
          <div><label className="label">Note</label><input className="input" value={logForm.note} onChange={e => setLogForm(p => ({ ...p, note: e.target.value }))} placeholder="What did you work on?" /></div>
        </div>
      </Modal>
    </div>
  )
}
