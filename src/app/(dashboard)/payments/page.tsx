'use client'
import { useEffect, useState, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { Download, IndianRupee, TrendingUp, Clock, CheckCircle, Edit2 } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { Badge, paymentVariant } from '@/components/ui/Badge'
import { formatCurrency, formatDate, daysLeft } from '@/lib/utils'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import Link from 'next/link'

type Payment = {
  id: number; quotedAmount: number; finalAmount: number; amountReceived: number; paymentStatus: string
  paymentModel: string; expectedPaymentDate?: string; invoiceLink?: string; paymentNotes?: string
  project: { id: number; projectName: string; workType: string; projectStatus: string; dueDate?: string; client: { id: number; name: string; company?: string } }
}

export default function PaymentsPage() {
  const { data: session } = useSession()
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [editPayment, setEditPayment] = useState<Payment | null>(null)
  const [form, setForm] = useState<Record<string, unknown>>({})
  const [saving, setSaving] = useState(false)
  const canEdit = ['Admin', 'Manager'].includes(session?.user?.role ?? '')

  const load = useCallback(() => {
    fetch('/api/payments').then(r => r.json()).then(setPayments).finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  const totalBudget = payments.reduce((s, p) => s + p.finalAmount, 0)
  const totalReceived = payments.reduce((s, p) => s + p.amountReceived, 0)
  const totalPending = totalBudget - totalReceived
  const overdue = payments.filter(p => p.paymentStatus !== 'Paid' && p.expectedPaymentDate && daysLeft(p.expectedPaymentDate)! < 0)

  // Revenue by work type
  const byType: Record<string, { received: number; pending: number }> = {}
  payments.forEach(p => {
    const t = p.project.workType
    if (!byType[t]) byType[t] = { received: 0, pending: 0 }
    byType[t].received += p.amountReceived
    byType[t].pending += p.finalAmount - p.amountReceived
  })
  const typeChartData = Object.entries(byType).map(([type, d]) => ({ type, ...d }))

  async function savePayment() {
    setSaving(true)
    await fetch(`/api/payments/${editPayment!.id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, finalAmount: +form.finalAmount!, amountReceived: +form.amountReceived! }),
    })
    setSaving(false); setEditPayment(null); load()
  }

  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm(p => ({ ...p, [k]: e.target.value }))

  const PAYMENT_MODELS = ['Upfront', '50-50', 'Milestones', 'Monthly Retainer', 'Custom']

  return (
    <div className="space-y-5 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Payments</h1>
          <p className="text-sm text-slate-500 mt-0.5">Finance & payment ledger</p>
        </div>
        <a href="/api/export?type=payments" className="btn-secondary"><Download className="w-4 h-4" /> Export CSV</a>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="stat-card">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Total Budget</p>
            <IndianRupee className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{formatCurrency(totalBudget)}</p>
        </div>
        <div className="stat-card">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Received</p>
            <CheckCircle className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-emerald-600">{formatCurrency(totalReceived)}</p>
        </div>
        <div className="stat-card">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Pending</p>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-amber-600">{formatCurrency(totalPending)}</p>
        </div>
        <div className="stat-card">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Overdue</p>
            <TrendingUp className="w-4 h-4 text-red-500" />
          </div>
          <p className="text-2xl font-bold text-red-600">{overdue.length}</p>
          <p className="text-xs text-slate-400">payment{overdue.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {/* Revenue by work type chart */}
      {typeChartData.length > 0 && (
        <div className="card p-5">
          <h3 className="section-title mb-4">Revenue by Work Type</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={typeChartData} barCategoryGap="30%">
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="type" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Bar dataKey="received" fill="#7c3aed" radius={[4, 4, 0, 0]} name="Received" />
              <Bar dataKey="pending" fill="#fde68a" radius={[4, 4, 0, 0]} name="Pending" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Overdue highlight */}
      {overdue.length > 0 && (
        <div className="card border-l-4 border-red-400 p-4">
          <p className="text-sm font-semibold text-red-700 mb-2">⚠ Overdue Payments ({overdue.length})</p>
          <div className="space-y-1">
            {overdue.map(p => (
              <div key={p.id} className="flex items-center justify-between text-sm">
                <div>
                  <Link href={`/projects/${p.project.id}`} className="font-medium text-slate-700 hover:text-brand-600">{p.project.projectName}</Link>
                  <span className="text-slate-400 text-xs ml-2">{p.project.client.name}</span>
                </div>
                <span className="font-bold text-red-600">{formatCurrency(p.finalAmount - p.amountReceived)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Payment ledger */}
      {loading ? <LoadingSpinner /> : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  {['Client / Project', 'Work Type', 'Model', 'Budget', 'Received', 'Pending', 'Status', 'Expected', ''].map(h => (
                    <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {payments.map(p => {
                  const pending = p.finalAmount - p.amountReceived
                  const dl = daysLeft(p.expectedPaymentDate)
                  const overdueFlag = p.paymentStatus !== 'Paid' && dl !== null && dl < 0
                  return (
                    <tr key={p.id} className={`table-row-hover ${overdueFlag ? 'bg-red-50/40' : ''}`}>
                      <td className="px-4 py-3">
                        <Link href={`/projects/${p.project.id}`} className="font-medium text-slate-800 hover:text-brand-600">{p.project.projectName}</Link>
                        <div className="text-xs text-slate-400">{p.project.client.name}</div>
                      </td>
                      <td className="px-4 py-3"><span className="badge bg-slate-100 text-slate-600">{p.project.workType}</span></td>
                      <td className="px-4 py-3 text-xs text-slate-500">{p.paymentModel}</td>
                      <td className="px-4 py-3 font-medium text-slate-700">{formatCurrency(p.finalAmount)}</td>
                      <td className="px-4 py-3 text-emerald-600 font-medium">{formatCurrency(p.amountReceived)}</td>
                      <td className="px-4 py-3 font-semibold text-amber-600">{pending > 0 ? formatCurrency(pending) : <span className="text-emerald-500">✓</span>}</td>
                      <td className="px-4 py-3"><Badge variant={paymentVariant(p.paymentStatus)}>{p.paymentStatus}</Badge></td>
                      <td className="px-4 py-3 text-xs">
                        {p.expectedPaymentDate ? (
                          <span className={overdueFlag ? 'text-red-500 font-medium' : 'text-slate-500'}>
                            {overdueFlag ? '⚠ ' : ''}{formatDate(p.expectedPaymentDate)}
                            {dl !== null && <span className="block text-slate-400">{dl >= 0 ? `${dl}d left` : `${Math.abs(dl)}d ago`}</span>}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="px-4 py-3">
                        {canEdit && (
                          <button onClick={() => {
                            setEditPayment(p)
                            setForm({ finalAmount: p.finalAmount, amountReceived: p.amountReceived, paymentModel: p.paymentModel, expectedPaymentDate: p.expectedPaymentDate?.slice(0, 10) ?? '', invoiceLink: p.invoiceLink ?? '', paymentNotes: p.paymentNotes ?? '' })
                          }} className="btn-ghost btn-sm"><Edit2 className="w-3.5 h-3.5" /></button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit payment modal */}
      <Modal open={!!editPayment} onClose={() => setEditPayment(null)} title="Edit Payment"
        footer={
          <>
            <button onClick={() => setEditPayment(null)} className="btn-secondary">Cancel</button>
            <button onClick={savePayment} disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save'}</button>
          </>
        }
      >
        <div className="space-y-3">
          <div><label className="label">Final Amount (₹)</label><input className="input" type="number" value={form.finalAmount as string ?? ''} onChange={f('finalAmount')} /></div>
          <div><label className="label">Amount Received (₹)</label><input className="input" type="number" value={form.amountReceived as string ?? ''} onChange={f('amountReceived')} /></div>
          <div><label className="label">Payment Model</label>
            <select className="input" value={form.paymentModel as string ?? ''} onChange={f('paymentModel')}>
              {['Upfront', '50-50', 'Milestones', 'Monthly Retainer', 'Custom'].map(m => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div><label className="label">Expected Payment Date</label><input className="input" type="date" value={form.expectedPaymentDate as string ?? ''} onChange={f('expectedPaymentDate')} /></div>
          <div><label className="label">Invoice Link</label><input className="input" type="url" value={form.invoiceLink as string ?? ''} onChange={f('invoiceLink')} /></div>
          <div><label className="label">Notes</label><textarea className="input" rows={2} value={form.paymentNotes as string ?? ''} onChange={f('paymentNotes')} /></div>
        </div>
      </Modal>
    </div>
  )
}
