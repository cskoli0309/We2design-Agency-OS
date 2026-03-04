'use client'
import { useEffect, useState, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { Plus, Edit2, Users, Mail } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { formatDate } from '@/lib/utils'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import ConfirmDialog from '@/components/ui/ConfirmDialog'

type Member = {
  id: number; name: string; email: string; role: string; department: string
  weeklyCapacityHrs: number; costRatePerHour?: number; active: boolean; createdAt: string
  _count: { ownedProjects: number; taskAssignments: number }
}

const ROLES = ['Admin', 'Manager', 'Team']
const DEPARTMENTS = ['Design', 'PM', 'Content', 'Social', 'Founder', 'Other']

export default function TeamPage() {
  const { data: session } = useSession()
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editMember, setEditMember] = useState<Member | null>(null)
  const [deactivateId, setDeactivateId] = useState<number | null>(null)
  const [form, setForm] = useState<Record<string, unknown>>({})
  const [saving, setSaving] = useState(false)
  const canManage = ['Admin', 'Manager'].includes(session?.user?.role ?? '')

  const load = useCallback(() => {
    fetch('/api/team').then(r => r.json()).then(setMembers).finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  function openEdit(m: Member) {
    setEditMember(m)
    setForm({ name: m.name, email: m.email, role: m.role, department: m.department, weeklyCapacityHrs: m.weeklyCapacityHrs, costRatePerHour: m.costRatePerHour ?? '', active: m.active })
    setShowForm(true)
  }

  function openNew() {
    setEditMember(null)
    setForm({ role: 'Team', department: 'Design', weeklyCapacityHrs: 40, active: true })
    setShowForm(true)
  }

  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value }))

  async function save() {
    setSaving(true)
    const url = editMember ? `/api/team/${editMember.id}` : '/api/team'
    const method = editMember ? 'PATCH' : 'POST'
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, weeklyCapacityHrs: +form.weeklyCapacityHrs!, costRatePerHour: form.costRatePerHour ? +form.costRatePerHour : null }) })
    setSaving(false); setShowForm(false); setEditMember(null); load()
  }

  async function deactivate() {
    if (!deactivateId) return
    await fetch(`/api/team/${deactivateId}`, { method: 'DELETE' })
    setDeactivateId(null); load()
  }

  const active = members.filter(m => m.active)
  const inactive = members.filter(m => !m.active)

  return (
    <div className="space-y-5 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Team</h1>
          <p className="text-sm text-slate-500 mt-0.5">{active.length} active member{active.length !== 1 ? 's' : ''}</p>
        </div>
        {canManage && (
          <button onClick={openNew} className="btn-primary">
            <Plus className="w-4 h-4" /> Add Member
          </button>
        )}
      </div>

      {loading ? <LoadingSpinner /> : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {active.map(m => (
              <div key={m.id} className="card p-5 group">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                      {m.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">{m.name}</p>
                      <p className="text-xs text-slate-400">{m.department}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Badge variant={m.role === 'Admin' ? 'purple' : m.role === 'Manager' ? 'info' : 'default'}>{m.role}</Badge>
                    {canManage && (
                      <button onClick={() => openEdit(m)} className="btn-ghost btn-sm opacity-0 group-hover:opacity-100 transition-opacity">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="space-y-1.5 text-xs text-slate-500">
                  <div className="flex items-center gap-1.5"><Mail className="w-3 h-3" />{m.email}</div>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-50 text-center text-xs">
                  <div><p className="font-bold text-slate-700">{m.weeklyCapacityHrs}h</p><p className="text-slate-400">Capacity</p></div>
                  <div><p className="font-bold text-brand-600">{m._count.ownedProjects}</p><p className="text-slate-400">Projects</p></div>
                  <div><p className="font-bold text-slate-600">{m._count.taskAssignments}</p><p className="text-slate-400">Tasks</p></div>
                </div>
                {canManage && (
                  <button onClick={() => setDeactivateId(m.id)} className="mt-3 text-xs text-red-400 hover:text-red-600 transition-colors opacity-0 group-hover:opacity-100">
                    Deactivate
                  </button>
                )}
              </div>
            ))}
          </div>

          {inactive.length > 0 && (
            <div>
              <p className="text-sm font-semibold text-slate-400 mb-3">Inactive Members ({inactive.length})</p>
              <div className="flex flex-wrap gap-2">
                {inactive.map(m => (
                  <div key={m.id} className="flex items-center gap-2 bg-slate-100 text-slate-400 rounded-full px-3 py-1.5 text-sm">
                    <Users className="w-3.5 h-3.5" />{m.name}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Form modal */}
      <Modal open={showForm} onClose={() => { setShowForm(false); setEditMember(null) }}
        title={editMember ? 'Edit Member' : 'Add Team Member'}
        footer={
          <>
            <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
            <button onClick={save} disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save'}</button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Full Name *</label><input className="input" value={form.name as string ?? ''} onChange={f('name')} /></div>
          <div className="col-span-2"><label className="label">Email *</label><input className="input" type="email" value={form.email as string ?? ''} onChange={f('email')} /></div>
          {!editMember && <div className="col-span-2"><label className="label">Password</label><input className="input" type="password" placeholder="Default: team123" onChange={f('password')} /></div>}
          <div><label className="label">Role</label>
            <select className="input" value={form.role as string ?? ''} onChange={f('role')}>
              {ROLES.map(r => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div><label className="label">Department</label>
            <select className="input" value={form.department as string ?? ''} onChange={f('department')}>
              {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div><label className="label">Weekly Capacity (hrs)</label><input className="input" type="number" value={form.weeklyCapacityHrs as string ?? ''} onChange={f('weeklyCapacityHrs')} /></div>
          <div><label className="label">Cost Rate / hr (₹, optional)</label><input className="input" type="number" value={form.costRatePerHour as string ?? ''} onChange={f('costRatePerHour')} /></div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deactivateId} onClose={() => setDeactivateId(null)} onConfirm={deactivate}
        title="Deactivate member?" description="They will lose login access but their project history is preserved." confirmLabel="Deactivate" />
    </div>
  )
}
