'use client'
import { useEffect, useState } from 'react'
import { TrendingUp, AlertTriangle, Lightbulb, BarChart2, ArrowRight } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, Radar,
} from 'recharts'
import { formatCurrency } from '@/lib/utils'
import LoadingSpinner from '@/components/ui/LoadingSpinner'

type WorkTypeMetric = {
  workType: string; count: number; completedCount: number; totalRevenue: number
  avgValue: number; avgHours: number; avgDeliveryDays: number; paymentDelayRisk: number; blockedTasks: number; score: number
}

type Recommendation = { type: 'take_more' | 'review' | 'insight'; workType: string; reason: string }
type Alert = { type: 'warning' | 'danger'; message: string }

type InsightsData = {
  workTypeMetrics: WorkTypeMetric[]
  recommendations: Recommendation[]
  alerts: Alert[]
}

const WORK_TYPE_COLORS: Record<string, string> = {
  Website: '#7c3aed', Logo: '#2563eb', 'Social Posts': '#059669',
  Carousels: '#d97706', Branding: '#dc2626', Other: '#6b7280',
}

function RecommendationCard({ r }: { r: Recommendation }) {
  const isBest = r.type === 'take_more'
  const isReview = r.type === 'review'
  return (
    <div className={`card p-5 border-l-4 ${isBest ? 'border-emerald-400' : isReview ? 'border-amber-400' : 'border-brand-400'}`}>
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-lg ${isBest ? 'bg-emerald-50' : isReview ? 'bg-amber-50' : 'bg-brand-50'}`}>
          {isBest ? <TrendingUp className="w-5 h-5 text-emerald-600" /> : isReview ? <AlertTriangle className="w-5 h-5 text-amber-600" /> : <Lightbulb className="w-5 h-5 text-brand-600" />}
        </div>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`badge text-xs font-bold ${isBest ? 'bg-emerald-100 text-emerald-700' : isReview ? 'bg-amber-100 text-amber-700' : 'bg-brand-100 text-brand-700'}`}>
              {isBest ? '⭐ Take More' : isReview ? '⚠ Review' : '💡 Insight'}
            </span>
            <span className="font-semibold text-slate-800">{r.workType}</span>
          </div>
          <p className="text-sm text-slate-600">{r.reason}</p>
        </div>
      </div>
    </div>
  )
}

function AlertCard({ alert }: { alert: Alert }) {
  return (
    <div className={`flex items-start gap-3 p-3 rounded-xl border ${alert.type === 'danger' ? 'bg-red-50 border-red-100 text-red-700' : 'bg-amber-50 border-amber-100 text-amber-700'}`}>
      <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
      <p className="text-sm">{alert.message}</p>
    </div>
  )
}

export default function InsightsPage() {
  const [data, setData] = useState<InsightsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/insights').then(r => r.json()).then(setData).finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner />
  if (!data) return null

  const { workTypeMetrics, recommendations, alerts } = data

  const chartData = workTypeMetrics.map(m => ({
    name: m.workType, revenue: m.totalRevenue, avg: m.avgValue,
    hours: m.avgHours, days: m.avgDeliveryDays, risk: m.paymentDelayRisk,
  }))

  const radarData = workTypeMetrics.map(m => ({
    workType: m.workType.replace(' ', '\n'),
    'Avg Value': Math.min(100, (m.avgValue / 1000)),
    'Speed': Math.max(0, 100 - m.avgDeliveryDays),
    'Payment': 100 - m.paymentDelayRisk,
    'Volume': m.count * 10,
  }))

  return (
    <div className="space-y-5 fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Insights</h1>
        <p className="text-sm text-slate-500 mt-0.5">What&apos;s working, what to take more of, and where to improve</p>
      </div>

      {/* Recommendations */}
      <div>
        <h3 className="section-title mb-3 flex items-center gap-2"><Lightbulb className="w-5 h-5 text-brand-500" /> Recommendations</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {recommendations.map((r, i) => <RecommendationCard key={i} r={r} />)}
          {recommendations.length === 0 && (
            <div className="card p-6 text-center text-slate-400 col-span-full">
              <Lightbulb className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Add more projects and payments to unlock recommendations.</p>
            </div>
          )}
        </div>
      </div>

      {/* Charts */}
      {workTypeMetrics.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Revenue by type */}
          <div className="card p-5">
            <h3 className="section-title mb-4">Revenue by Work Type</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Bar dataKey="revenue" radius={[4, 4, 0, 0]} name="Revenue">
                  {chartData.map((entry, i) => (
                    <rect key={i} fill={WORK_TYPE_COLORS[entry.name] ?? '#7c3aed'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Avg project value */}
          <div className="card p-5">
            <h3 className="section-title mb-4">Avg Project Value</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Bar dataKey="avg" fill="#a78bfa" radius={[4, 4, 0, 0]} name="Avg Value" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Metrics table */}
      {workTypeMetrics.length > 0 && (
        <div className="card p-5">
          <h3 className="section-title mb-4 flex items-center gap-2"><BarChart2 className="w-5 h-5 text-slate-400" /> Work Type Metrics</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-100">
                <tr>
                  {['Work Type', 'Projects', 'Completed', 'Total Revenue', 'Avg Value', 'Avg Hours', 'Avg Delivery', 'Payment Delay', 'Score'].map(h => (
                    <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide pb-3 pr-4">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {workTypeMetrics.sort((a, b) => b.score - a.score).map(m => (
                  <tr key={m.workType} className="table-row-hover">
                    <td className="py-3 pr-4 font-medium text-slate-800">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ background: WORK_TYPE_COLORS[m.workType] ?? '#6b7280' }} />
                        {m.workType}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{m.count}</td>
                    <td className="py-3 pr-4 text-slate-600">{m.completedCount}</td>
                    <td className="py-3 pr-4 font-medium text-brand-600">{formatCurrency(m.totalRevenue)}</td>
                    <td className="py-3 pr-4 font-medium text-slate-700">{formatCurrency(m.avgValue)}</td>
                    <td className="py-3 pr-4 text-slate-600">{m.avgHours}h</td>
                    <td className="py-3 pr-4 text-slate-600">{m.avgDeliveryDays > 0 ? `${m.avgDeliveryDays}d` : '—'}</td>
                    <td className="py-3 pr-4">
                      <span className={`text-xs font-medium ${m.paymentDelayRisk > 50 ? 'text-red-600' : m.paymentDelayRisk > 25 ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {m.paymentDelayRisk}%
                      </span>
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-brand-500 rounded-full" style={{ width: `${Math.min(100, m.score)}%` }} />
                        </div>
                        <span className="text-xs font-bold text-brand-600">{m.score}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Operational Alerts */}
      <div>
        <h3 className="section-title mb-3 flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-amber-500" /> Operational Alerts</h3>
        {alerts.length === 0 ? (
          <div className="card p-6 text-center">
            <div className="text-emerald-500 text-2xl mb-2">✅</div>
            <p className="text-sm font-medium text-slate-700">No operational issues found!</p>
            <p className="text-xs text-slate-400 mt-1">Your agency is running smoothly.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {alerts.map((a, i) => <AlertCard key={i} alert={a} />)}
          </div>
        )}
      </div>
    </div>
  )
}
