import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, X, User, AlertTriangle } from 'lucide-react'
import api from '../services/api'
import toast from 'react-hot-toast'
import { format, isPast, isAfter, addDays } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const LICENSE_TYPES = ['PPL', 'CPL', 'ATPL', 'PCH', 'PLA', 'PCA', 'Náutico']

const empty = {
  name: '', email: '', phone: '',
  license_number: '', license_type: 'CPL',
  license_expiry: '', total_hours: 0,
  active: true, notes: ''
}

export default function Pilots() {
  const [pilots, setPilots] = useState([])
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(empty)

  const load = () => api.get('/pilots').then(r => setPilots(r.data || []))
  useEffect(() => { load() }, [])

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const openCreate = () => { setForm(empty); setModal('create') }
  const openEdit = (p) => {
    setForm({
      ...p,
      license_expiry: p.license_expiry ? p.license_expiry.slice(0, 10) : '',
    })
    setModal(p)
  }

  const save = async (e) => {
    e.preventDefault()
    try {
      const payload = {
        ...form,
        license_expiry: form.license_expiry ? new Date(form.license_expiry).toISOString() : null,
        total_hours: Number(form.total_hours),
        active: Boolean(form.active),
      }
      if (modal === 'create') {
        await api.post('/pilots', payload)
        toast.success('Piloto cadastrado')
      } else {
        await api.put(`/pilots/${form.id}`, payload)
        toast.success('Atualizado')
      }
      setModal(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao salvar')
    }
  }

  const del = async (id) => {
    if (!confirm('Excluir piloto?')) return
    await api.delete(`/pilots/${id}`)
    toast.success('Excluído')
    load()
  }

  const licenseStatus = (expiry) => {
    if (!expiry) return null
    const d = new Date(expiry)
    if (isPast(d)) return 'expired'
    if (isAfter(addDays(new Date(), 30), d)) return 'expiring'
    return 'ok'
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pilotos</h1>
          <p className="text-gray-500 text-sm mt-1">Cadastro de pilotos e tripulantes</p>
        </div>
        <button className="btn-primary" onClick={openCreate}><Plus size={16} /> Novo piloto</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {pilots.map(p => {
          const ls = licenseStatus(p.license_expiry)
          return (
            <div key={p.id} className={`card hover:shadow-md transition-shadow ${!p.active ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600 font-bold text-lg">
                  {p.name?.charAt(0).toUpperCase()}
                </div>
                <div className="flex items-center gap-1">
                  {ls === 'expired' && (
                    <span className="badge bg-red-100 text-red-700 flex items-center gap-1">
                      <AlertTriangle size={10} /> Licença vencida
                    </span>
                  )}
                  {ls === 'expiring' && (
                    <span className="badge bg-yellow-100 text-yellow-700 flex items-center gap-1">
                      <AlertTriangle size={10} /> Vence em breve
                    </span>
                  )}
                  {!p.active && <span className="badge bg-gray-100 text-gray-500">Inativo</span>}
                </div>
              </div>
              <div className="mt-3">
                <h3 className="font-semibold text-gray-900">{p.name}</h3>
                {p.email && <p className="text-sm text-gray-500">{p.email}</p>}
                {p.phone && <p className="text-xs text-gray-400">{p.phone}</p>}
              </div>
              <div className="mt-3 pt-3 border-t grid grid-cols-2 gap-2 text-xs">
                <div>
                  <div className="text-gray-400">Licença</div>
                  <div className="font-medium">{p.license_type} — {p.license_number || '—'}</div>
                </div>
                <div>
                  <div className="text-gray-400">Validade</div>
                  <div className={`font-medium ${ls === 'expired' ? 'text-red-600' : ls === 'expiring' ? 'text-yellow-600' : ''}`}>
                    {p.license_expiry ? format(new Date(p.license_expiry), 'dd/MM/yyyy') : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-gray-400">Horas totais</div>
                  <div className="font-medium">{p.total_hours?.toFixed(1)}h</div>
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <button onClick={() => openEdit(p)} className="btn-secondary btn-sm flex-1 justify-center"><Pencil size={13} /> Editar</button>
                <button onClick={() => del(p.id)} className="btn-danger btn-sm"><Trash2 size={13} /></button>
              </div>
            </div>
          )
        })}
        {pilots.length === 0 && (
          <div className="col-span-3 text-center py-12 text-gray-400">
            <User size={40} className="mx-auto mb-3 opacity-40" />
            <p>Nenhum piloto cadastrado</p>
          </div>
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl my-8">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="font-semibold text-lg">{modal === 'create' ? 'Novo Piloto' : 'Editar Piloto'}</h2>
              <button onClick={() => setModal(null)} className="text-gray-400"><X size={20} /></button>
            </div>
            <form onSubmit={save} className="p-6 space-y-4">
              <div>
                <label className="label">Nome *</label>
                <input className="input" value={form.name} onChange={set('name')} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Email</label>
                  <input type="email" className="input" value={form.email} onChange={set('email')} />
                </div>
                <div>
                  <label className="label">Telefone</label>
                  <input className="input" value={form.phone} onChange={set('phone')} placeholder="+55 11 99999-0000" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Tipo de Licença</label>
                  <select className="input" value={form.license_type} onChange={set('license_type')}>
                    {LICENSE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Número da Licença</label>
                  <input className="input" value={form.license_number} onChange={set('license_number')} placeholder="Ex: 0123456" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Validade da Licença</label>
                  <input type="date" className="input" value={form.license_expiry} onChange={set('license_expiry')} />
                </div>
                <div>
                  <label className="label">Horas de Voo Totais</label>
                  <input type="number" className="input" value={form.total_hours} onChange={set('total_hours')} step="0.1" />
                </div>
              </div>
              <div>
                <label className="label">Observações</label>
                <textarea className="input" rows={2} value={form.notes} onChange={set('notes')} />
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="active" checked={form.active}
                  onChange={e => setForm(f => ({ ...f, active: e.target.checked }))} />
                <label htmlFor="active" className="text-sm text-gray-700">Piloto ativo</label>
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
