import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, Plane, X } from 'lucide-react'
import api from '../services/api'
import toast from 'react-hot-toast'

const TYPE_OPTIONS = [
  { value: 'helicopter', label: '🚁 Helicóptero' },
  { value: 'plane', label: '✈️ Avião' },
  { value: 'boat', label: '⛵ Barco' },
]
const STATUS_OPTIONS = [
  { value: 'active', label: 'Ativo' },
  { value: 'maintenance', label: 'Em Manutenção' },
  { value: 'inactive', label: 'Inativo' },
]
const statusColor = {
  active: 'bg-green-100 text-green-800',
  maintenance: 'bg-orange-100 text-orange-800',
  inactive: 'bg-gray-100 text-gray-600',
}
const typeIcon = { helicopter: '🚁', plane: '✈️', boat: '⛵' }

const empty = {
  type: 'helicopter', name: '', registration: '', model: '',
  year: new Date().getFullYear(), maintenance_interval_hours: 100,
  status: 'active', notes: ''
}

export default function Assets() {
  const [assets, setAssets] = useState([])
  const [modal, setModal] = useState(null) // null | 'create' | asset
  const [form, setForm] = useState(empty)
  const [filter, setFilter] = useState('')

  const load = () => api.get('/assets').then(r => setAssets(r.data))
  useEffect(() => { load() }, [])

  const set = k => e => setForm({ ...form, [k]: e.target.value })

  const openCreate = () => { setForm(empty); setModal('create') }
  const openEdit = (a) => { setForm(a); setModal(a) }

  const save = async (e) => {
    e.preventDefault()
    try {
      if (modal === 'create') {
        await api.post('/assets', form)
        toast.success('Bem criado com sucesso')
      } else {
        await api.put(`/assets/${form.id}`, form)
        toast.success('Bem atualizado')
      }
      setModal(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao salvar')
    }
  }

  const del = async (id) => {
    if (!confirm('Excluir este bem?')) return
    await api.delete(`/assets/${id}`)
    toast.success('Excluído')
    load()
  }

  const filtered = assets.filter(a =>
    !filter || a.type === filter
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Bens</h1>
          <p className="text-gray-500 text-sm mt-1">Helicópteros, aviões e barcos</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>
          <Plus size={16} /> Novo bem
        </button>
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        <button onClick={() => setFilter('')} className={`btn btn-sm ${!filter ? 'btn-primary' : 'btn-secondary'}`}>Todos</button>
        {TYPE_OPTIONS.map(t => (
          <button key={t.value} onClick={() => setFilter(t.value)}
            className={`btn btn-sm ${filter === t.value ? 'btn-primary' : 'btn-secondary'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(a => (
          <div key={a.id} className="card hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="text-3xl">{typeIcon[a.type]}</div>
              <span className={`badge ${statusColor[a.status]}`}>
                {STATUS_OPTIONS.find(s => s.value === a.status)?.label}
              </span>
            </div>
            <div className="mt-3">
              <h3 className="font-semibold text-gray-900">{a.name}</h3>
              <p className="text-sm text-gray-500">{a.model} {a.year && `• ${a.year}`}</p>
              {a.registration && <p className="text-xs text-gray-400 mt-1">Reg: {a.registration}</p>}
            </div>
            <div className="mt-4 pt-4 border-t flex items-center justify-between">
              <div>
                <div className="text-sm font-medium text-gray-700">{a.total_hours?.toFixed(1)}h</div>
                <div className="text-xs text-gray-400">de uso total</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-medium text-gray-700">{a.maintenance_interval_hours}h</div>
                <div className="text-xs text-gray-400">intervalo manutenção</div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => openEdit(a)} className="btn-secondary btn-sm"><Pencil size={13} /></button>
                <button onClick={() => del(a.id)} className="btn-danger btn-sm"><Trash2 size={13} /></button>
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-3 text-center py-12 text-gray-400">
            <Plane size={40} className="mx-auto mb-3 opacity-40" />
            <p>Nenhum bem cadastrado</p>
          </div>
        )}
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="font-semibold text-lg">{modal === 'create' ? 'Novo Bem' : 'Editar Bem'}</h2>
              <button onClick={() => setModal(null)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={save} className="p-6 space-y-4">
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
                <label className="label">Nome *</label>
                <input className="input" value={form.name} onChange={set('name')} required placeholder="Ex: Helicóptero Alpha" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Modelo</label>
                  <input className="input" value={form.model} onChange={set('model')} placeholder="Ex: Bell 407" />
                </div>
                <div>
                  <label className="label">Ano</label>
                  <input type="number" className="input" value={form.year} onChange={set('year')} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Registro/Prefixo</label>
                  <input className="input" value={form.registration} onChange={set('registration')} placeholder="PR-ABC" />
                </div>
                <div>
                  <label className="label">Intervalo de Manutenção (h)</label>
                  <input type="number" className="input" value={form.maintenance_interval_hours} onChange={set('maintenance_interval_hours')} />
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
