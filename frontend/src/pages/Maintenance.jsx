import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, X, AlertTriangle, CheckCircle, Wrench } from 'lucide-react'
import api from '../services/api'
import toast from 'react-hot-toast'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const TYPE_OPTIONS = [
  { value: 'preventive', label: 'Preventiva' },
  { value: 'corrective', label: 'Corretiva' },
]
const STATUS_OPTIONS = [
  { value: 'scheduled', label: 'Agendada', color: 'bg-blue-100 text-blue-800' },
  { value: 'in_progress', label: 'Em andamento', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'completed', label: 'Concluída', color: 'bg-green-100 text-green-800' },
  { value: 'cancelled', label: 'Cancelada', color: 'bg-red-100 text-red-800' },
]
const typeIcon = { helicopter: '🚁', plane: '✈️', boat: '⛵' }

const emptyForm = {
  asset_id: '', type: 'preventive', description: '',
  scheduled_at: '', estimated_duration_hrs: '', status: 'scheduled', notes: ''
}

export default function Maintenance() {
  const [items, setItems] = useState([])
  const [alerts, setAlerts] = useState([])
  const [assets, setAssets] = useState([])
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [tab, setTab] = useState('list')

  const load = async () => {
    const [m, a, al] = await Promise.all([
      api.get('/maintenance'),
      api.get('/assets'),
      api.get('/maintenance/alerts').catch(() => ({ data: [] })),
    ])
    setItems(m.data || [])
    setAssets(a.data || [])
    setAlerts(al.data || [])
  }
  useEffect(() => { load() }, [])

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const openCreate = () => { setForm(emptyForm); setModal('create') }
  const openEdit = (m) => {
    setForm({
      ...m,
      scheduled_at: m.scheduled_at ? m.scheduled_at.slice(0, 16) : '',
    })
    setModal(m)
  }

  const save = async (e) => {
    e.preventDefault()
    try {
      const payload = {
        ...form,
        asset_id: Number(form.asset_id),
        scheduled_at: new Date(form.scheduled_at).toISOString(),
        estimated_duration_hrs: Number(form.estimated_duration_hrs),
      }
      if (modal === 'create') {
        await api.post('/maintenance', payload)
        toast.success('Manutenção agendada')
      } else {
        await api.put(`/maintenance/${form.id}`, payload)
        toast.success('Atualizado')
      }
      setModal(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao salvar')
    }
  }

  const del = async (id) => {
    if (!confirm('Excluir?')) return
    await api.delete(`/maintenance/${id}`)
    toast.success('Excluído')
    load()
  }

  const overdueAlerts = alerts.filter(a => a.overdue)
  const nearAlerts = alerts.filter(a => !a.overdue && a.hours_until_maintenance <= 20)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manutenção</h1>
          <p className="text-gray-500 text-sm mt-1">Controle de manutenção preventiva e corretiva</p>
        </div>
        <button className="btn-primary" onClick={openCreate}><Plus size={16} /> Agendar</button>
      </div>

      {/* Alerts */}
      {(overdueAlerts.length > 0 || nearAlerts.length > 0) && (
        <div className="space-y-2">
          {overdueAlerts.map(a => (
            <div key={a.asset.id} className="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-lg text-sm">
              <AlertTriangle size={16} className="text-red-600 flex-shrink-0" />
              <span><strong>{a.asset.name}</strong> — Manutenção vencida! ({Math.abs(a.hours_until_maintenance).toFixed(0)}h de atraso)</span>
              <button className="ml-auto btn-danger btn-sm" onClick={openCreate}>Agendar</button>
            </div>
          ))}
          {nearAlerts.map(a => (
            <div key={a.asset.id} className="flex items-center gap-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm">
              <AlertTriangle size={16} className="text-yellow-600 flex-shrink-0" />
              <span><strong>{a.asset.name}</strong> — Manutenção em {a.hours_until_maintenance.toFixed(0)}h</span>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b">
        {['list', 'alerts'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === t ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {t === 'list' ? 'Lista de Manutenções' : `Alertas (${alerts.length})`}
          </button>
        ))}
      </div>

      {tab === 'list' && (
        <div className="space-y-3">
          {items.map(m => {
            const statusOpt = STATUS_OPTIONS.find(s => s.value === m.status)
            const typeOpt = TYPE_OPTIONS.find(t => t.value === m.type)
            return (
              <div key={m.id} className="card flex items-start gap-4">
                <div className="text-2xl">{typeIcon[m.asset?.type] || '🔧'}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium">{m.asset?.name}</span>
                    <span className={`badge ${statusOpt?.color}`}>{statusOpt?.label}</span>
                    <span className="badge bg-gray-100 text-gray-600">{typeOpt?.label}</span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{m.description}</p>
                  <div className="flex gap-4 mt-2 text-xs text-gray-400 flex-wrap">
                    <span>📅 {format(new Date(m.scheduled_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}</span>
                    {m.estimated_duration_hrs > 0 && <span>⏱ {m.estimated_duration_hrs}h estimadas</span>}
                    <span>Horas no momento: {m.hours_at_schedule?.toFixed(1)}h</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => openEdit(m)} className="btn-secondary btn-sm"><Pencil size={12} /></button>
                  <button onClick={() => del(m.id)} className="btn-danger btn-sm"><Trash2 size={12} /></button>
                </div>
              </div>
            )
          })}
          {items.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              <Wrench size={40} className="mx-auto mb-3 opacity-40" />
              <p>Nenhuma manutenção agendada</p>
            </div>
          )}
        </div>
      )}

      {tab === 'alerts' && (
        <div className="space-y-3">
          {alerts.map(a => (
            <div key={a.asset.id} className={`card flex items-center gap-4 border-l-4 ${a.overdue ? 'border-l-red-500' : a.hours_until_maintenance <= 20 ? 'border-l-yellow-500' : 'border-l-green-500'}`}>
              <div className="text-2xl">{typeIcon[a.asset.type]}</div>
              <div className="flex-1">
                <div className="font-medium">{a.asset.name}</div>
                <div className="text-sm text-gray-500">
                  {a.asset.total_hours?.toFixed(1)}h de uso total • intervalo: a cada {a.asset.maintenance_interval_hours}h
                </div>
              </div>
              <div className="text-right">
                {a.overdue ? (
                  <div className="flex items-center gap-1 text-red-600 font-medium text-sm">
                    <AlertTriangle size={14} /> Vencida
                  </div>
                ) : (
                  <div className={`font-medium text-sm ${a.hours_until_maintenance <= 20 ? 'text-yellow-600' : 'text-green-600'}`}>
                    {a.hours_until_maintenance.toFixed(0)}h restantes
                  </div>
                )}
              </div>
            </div>
          ))}
          {alerts.length === 0 && (
            <div className="text-center py-8 text-gray-400">
              <CheckCircle size={40} className="mx-auto mb-2 text-green-400" />
              <p>Todos os bens estão em dia!</p>
            </div>
          )}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="font-semibold text-lg">{modal === 'create' ? 'Agendar Manutenção' : 'Editar Manutenção'}</h2>
              <button onClick={() => setModal(null)} className="text-gray-400"><X size={20} /></button>
            </div>
            <form onSubmit={save} className="p-6 space-y-4">
              <div>
                <label className="label">Bem *</label>
                <select className="input" value={form.asset_id} onChange={set('asset_id')} required>
                  <option value="">Selecione</option>
                  {assets.map(a => <option key={a.id} value={a.id}>{typeIcon[a.type]} {a.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Tipo</label>
                  <select className="input" value={form.type} onChange={set('type')}>
                    {TYPE_OPTIONS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Status</label>
                  <select className="input" value={form.status} onChange={set('status')}>
                    {STATUS_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Descrição</label>
                <input className="input" value={form.description} onChange={set('description')} placeholder="Ex: Revisão dos 100h" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Data Agendada *</label>
                  <input type="datetime-local" className="input" value={form.scheduled_at} onChange={set('scheduled_at')} required />
                </div>
                <div>
                  <label className="label">Duração Estimada (h)</label>
                  <input type="number" className="input" value={form.estimated_duration_hrs} onChange={set('estimated_duration_hrs')} step="0.5" />
                </div>
              </div>
              <div>
                <label className="label">Observações</label>
                <textarea className="input" rows={2} value={form.notes} onChange={set('notes')} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setModal(null)} className="btn-secondary flex-1 justify-center">Cancelar</button>
                <button type="submit" className="btn-primary flex-1 justify-center">Salvar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
