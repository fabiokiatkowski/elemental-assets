import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, X, MapPin, Clock, Package, ChevronDown } from 'lucide-react'
import api from '../services/api'
import toast from 'react-hot-toast'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const STATUS_OPTIONS = [
  { value: 'pending', label: 'Pendente', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'confirmed', label: 'Confirmado', color: 'bg-blue-100 text-blue-800' },
  { value: 'in_progress', label: 'Em uso', color: 'bg-purple-100 text-purple-800' },
  { value: 'completed', label: 'Concluído', color: 'bg-green-100 text-green-800' },
  { value: 'cancelled', label: 'Cancelado', color: 'bg-red-100 text-red-800' },
]
const typeIcon = { helicopter: '🚁', plane: '✈️', boat: '⛵' }

const emptyForm = {
  asset_id: '', responsible_id: '', user_id: '', pilot_id: '',
  start_datetime: '', end_datetime: '',
  departure_location: '', destination: '',
  status: 'pending', notes: ''
}
const emptyItem = { name: '', quantity: 1, unit: '', notes: '' }

export default function Reservations() {
  const [reservations, setReservations] = useState([])
  const [assets, setAssets] = useState([])
  const [responsibles, setResponsibles] = useState([])
  const [users, setUsers] = useState([])
  const [pilots, setPilots] = useState([])
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [items, setItems] = useState([])
  const [newItem, setNewItem] = useState(emptyItem)
  const [expanded, setExpanded] = useState({})
  const [filterStatus, setFilterStatus] = useState('')

  const load = async () => {
    const [r, a, resp, p] = await Promise.all([
      api.get('/reservations'),
      api.get('/assets'),
      api.get('/responsibles'),
      api.get('/pilots?active=true'),
    ])
    setReservations(r.data || [])
    setAssets(a.data || [])
    setResponsibles(resp.data || [])
    setPilots(p.data || [])
  }

  const loadUsers = async (respId) => {
    if (!respId) { setUsers([]); return }
    const r = await api.get(`/users?responsible_id=${respId}`)
    setUsers(r.data || [])
  }

  useEffect(() => { load() }, [])

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const openCreate = () => { setForm(emptyForm); setItems([]); setModal('create') }
  const openEdit = async (r) => {
    setForm({
      ...r,
      start_datetime: r.start_datetime ? r.start_datetime.slice(0, 16) : '',
      end_datetime: r.end_datetime ? r.end_datetime.slice(0, 16) : '',
    })
    setItems(r.items || [])
    await loadUsers(r.responsible_id)
    setModal(r)
  }

  const save = async (e) => {
    e.preventDefault()
    try {
      const payload = {
        ...form,
        asset_id: Number(form.asset_id),
        responsible_id: Number(form.responsible_id),
        user_id: form.user_id ? Number(form.user_id) : 0,
        pilot_id: form.pilot_id ? Number(form.pilot_id) : null,
        start_datetime: new Date(form.start_datetime).toISOString(),
        end_datetime: new Date(form.end_datetime).toISOString(),
      }
      let resId
      if (modal === 'create') {
        const res = await api.post('/reservations', payload)
        resId = res.data.id
        // Save items
        await Promise.all(items.map(item => api.post(`/reservations/${resId}/items`, item)))
        toast.success('Reserva criada')
      } else {
        await api.put(`/reservations/${form.id}`, payload)
        toast.success('Reserva atualizada')
      }
      setModal(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao salvar')
    }
  }

  const del = async (id) => {
    if (!confirm('Excluir reserva?')) return
    await api.delete(`/reservations/${id}`)
    toast.success('Excluída')
    load()
  }

  const addItem = () => {
    if (!newItem.name) return
    setItems(i => [...i, { ...newItem }])
    setNewItem(emptyItem)
  }

  const removeItem = (idx) => setItems(i => i.filter((_, j) => j !== idx))

  const filtered = reservations.filter(r => !filterStatus || r.status === filterStatus)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reservas</h1>
          <p className="text-gray-500 text-sm mt-1">Agendamentos de uso dos bens</p>
        </div>
        <button className="btn-primary" onClick={openCreate}><Plus size={16} /> Nova reserva</button>
      </div>

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        <button onClick={() => setFilterStatus('')} className={`btn btn-sm ${!filterStatus ? 'btn-primary' : 'btn-secondary'}`}>Todas</button>
        {STATUS_OPTIONS.map(s => (
          <button key={s.value} onClick={() => setFilterStatus(s.value)}
            className={`btn btn-sm ${filterStatus === s.value ? 'btn-primary' : 'btn-secondary'}`}>{s.label}</button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-3">
        {filtered.map(r => {
          const asset = r.asset
          const statusOpt = STATUS_OPTIONS.find(s => s.value === r.status)
          return (
            <div key={r.id} className="card p-0 overflow-hidden">
              <div
                className="flex items-start gap-4 p-4 cursor-pointer"
                onClick={() => setExpanded(p => ({ ...p, [r.id]: !p[r.id] }))}
              >
                <div className="text-2xl">{typeIcon[asset?.type] || '🛩️'}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium">{asset?.name}</span>
                    <span className={`badge ${statusOpt?.color}`}>{statusOpt?.label}</span>
                  </div>
                  <div className="flex items-center gap-4 mt-1.5 text-sm text-gray-500 flex-wrap">
                    <span className="flex items-center gap-1">
                      <Clock size={13} />
                      {format(new Date(r.start_datetime), "dd/MM HH:mm", { locale: ptBR })} →{' '}
                      {format(new Date(r.end_datetime), "dd/MM HH:mm", { locale: ptBR })}
                      <span className="text-gray-400">({r.usage_hours?.toFixed(1)}h)</span>
                    </span>
                    {r.departure_location && (
                      <span className="flex items-center gap-1">
                        <MapPin size={13} />
                        {r.departure_location} → {r.destination}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-gray-400">
                    Responsável: {r.responsible?.name} • Usuário: {r.user?.name}
                    {r.pilot && <> • 👨‍✈️ Piloto: {r.pilot?.name}</>}
                  </div>
                </div>
                <div className="flex gap-2 items-center">
                  <button onClick={e => { e.stopPropagation(); openEdit(r) }} className="btn-secondary btn-sm"><Pencil size={12} /></button>
                  <button onClick={e => { e.stopPropagation(); del(r.id) }} className="btn-danger btn-sm"><Trash2 size={12} /></button>
                  <ChevronDown size={16} className={`text-gray-400 transition-transform ${expanded[r.id] ? 'rotate-180' : ''}`} />
                </div>
              </div>
              {expanded[r.id] && (
                <div className="border-t p-4 bg-gray-50">
                  <div className="grid grid-cols-2 gap-4 mb-3">
                    {r.notes && <div className="col-span-2 text-sm text-gray-600"><strong>Obs:</strong> {r.notes}</div>}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Package size={14} className="text-gray-500" />
                      <span className="text-xs font-semibold text-gray-700 uppercase">Itens da Reserva</span>
                    </div>
                    {r.items?.length === 0 && <p className="text-xs text-gray-400">Nenhum item registrado</p>}
                    {r.items?.map(item => (
                      <div key={item.id} className="text-sm text-gray-600 py-1 border-b last:border-0">
                        {item.name} — {item.quantity} {item.unit} {item.notes && `(${item.notes})`}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        })}
        {filtered.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <Clock size={40} className="mx-auto mb-3 opacity-40" />
            <p>Nenhuma reserva encontrada</p>
          </div>
        )}
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl my-8">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="font-semibold text-lg">{modal === 'create' ? 'Nova Reserva' : 'Editar Reserva'}</h2>
              <button onClick={() => setModal(null)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={save}>
              <div className="p-6 space-y-4">
                {/* Asset */}
                <div>
                  <label className="label">Bem *</label>
                  <select className="input" value={form.asset_id} onChange={set('asset_id')} required>
                    <option value="">Selecione o bem</option>
                    {assets.map(a => (
                      <option key={a.id} value={a.id}>{typeIcon[a.type]} {a.name}</option>
                    ))}
                  </select>
                </div>

                {/* Responsible & User */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Responsável *</label>
                    <select className="input" value={form.responsible_id}
                      onChange={e => { set('responsible_id')(e); loadUsers(e.target.value) }} required>
                      <option value="">Selecione</option>
                      {responsibles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Usuário</label>
                    <select className="input" value={form.user_id} onChange={set('user_id')}>
                      <option value="">Próprio responsável</option>
                      {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                    </select>
                  </div>
                </div>

                {/* Pilot */}
                <div>
                  <label className="label">Piloto / Comandante</label>
                  <select className="input" value={form.pilot_id} onChange={set('pilot_id')}>
                    <option value="">Sem piloto definido</option>
                    {pilots.map(p => <option key={p.id} value={p.id}>👨‍✈️ {p.name} ({p.license_type})</option>)}
                  </select>
                </div>

                {/* Dates */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Início *</label>
                    <input type="datetime-local" className="input" value={form.start_datetime} onChange={set('start_datetime')} required />
                  </div>
                  <div>
                    <label className="label">Fim *</label>
                    <input type="datetime-local" className="input" value={form.end_datetime} onChange={set('end_datetime')} required />
                  </div>
                </div>

                {/* Location */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Local de Saída</label>
                    <input className="input" value={form.departure_location} onChange={set('departure_location')} placeholder="Ex: Congonhas" />
                  </div>
                  <div>
                    <label className="label">Destino</label>
                    <input className="input" value={form.destination} onChange={set('destination')} placeholder="Ex: Guarulhos" />
                  </div>
                </div>

                {/* Status */}
                <div>
                  <label className="label">Status</label>
                  <select className="input" value={form.status} onChange={set('status')}>
                    {STATUS_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>

                <div>
                  <label className="label">Observações</label>
                  <textarea className="input" rows={2} value={form.notes} onChange={set('notes')} />
                </div>

                {/* Items — only on create or view */}
                {modal === 'create' && (
                  <div>
                    <label className="label flex items-center gap-1"><Package size={14} /> Itens da Reserva</label>
                    <div className="border rounded-lg p-3 space-y-2">
                      {items.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-sm">
                          <span className="flex-1">{item.name} — {item.quantity} {item.unit}</span>
                          <button type="button" onClick={() => removeItem(idx)} className="text-red-500"><X size={14} /></button>
                        </div>
                      ))}
                      <div className="flex gap-2 mt-2">
                        <input className="input flex-1" placeholder="Item (ex: Combustível, Piloto)" value={newItem.name}
                          onChange={e => setNewItem(i => ({ ...i, name: e.target.value }))} />
                        <input type="number" className="input w-20" placeholder="Qtd" value={newItem.quantity}
                          onChange={e => setNewItem(i => ({ ...i, quantity: e.target.value }))} />
                        <input className="input w-20" placeholder="Unid" value={newItem.unit}
                          onChange={e => setNewItem(i => ({ ...i, unit: e.target.value }))} />
                        <button type="button" onClick={addItem} className="btn-secondary btn-sm"><Plus size={14} /></button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex gap-3 p-6 pt-0">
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
