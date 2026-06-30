import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, Users as UsersIcon, X, ChevronDown, ChevronRight } from 'lucide-react'
import api from '../services/api'
import toast from 'react-hot-toast'

const ROLES = [
  { value: 'admin', label: 'Administrador' },
  { value: 'responsible', label: 'Responsável' },
  { value: 'user', label: 'Usuário' },
]
const roleColor = {
  admin: 'bg-purple-100 text-purple-800',
  responsible: 'bg-blue-100 text-blue-800',
  user: 'bg-gray-100 text-gray-700',
}

const emptyForm = { name: '', email: '', password: '', role: 'user', responsible_id: null }

export default function Users() {
  const [users, setUsers] = useState([])
  const [responsibles, setResponsibles] = useState([])
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [expanded, setExpanded] = useState({})

  const load = async () => {
    const [u, r] = await Promise.all([api.get('/users'), api.get('/responsibles')])
    setUsers(u.data)
    setResponsibles(r.data)
  }
  useEffect(() => { load() }, [])

  const set = k => e => setForm({ ...form, [k]: e.target.value || (k === 'responsible_id' ? null : e.target.value) })

  const openCreate = () => { setForm(emptyForm); setModal('create') }
  const openEdit = (u) => { setForm({ ...u, password: '' }); setModal(u) }

  const save = async (e) => {
    e.preventDefault()
    try {
      const payload = { ...form }
      if (!payload.password) delete payload.password
      if (!payload.responsible_id || payload.responsible_id === '') {
        payload.responsible_id = null
      } else {
        payload.responsible_id = Number(payload.responsible_id)
      }

      if (modal === 'create') {
        await api.post('/users', payload)
        toast.success('Usuário criado')
      } else {
        await api.put(`/users/${form.id}`, payload)
        toast.success('Usuário atualizado')
      }
      setModal(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao salvar')
    }
  }

  const del = async (id) => {
    if (!confirm('Excluir usuário?')) return
    await api.delete(`/users/${id}`)
    toast.success('Excluído')
    load()
  }

  const admins = users.filter(u => u.role === 'admin')
  const respList = users.filter(u => u.role === 'responsible')
  const regularUsers = users.filter(u => u.role === 'user')

  const toggle = (id) => setExpanded(p => ({ ...p, [id]: !p[id] }))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Usuários</h1>
          <p className="text-gray-500 text-sm mt-1">Administradores, responsáveis e usuários</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>
          <Plus size={16} /> Novo usuário
        </button>
      </div>

      {/* Admins */}
      <Section title="Administradores" count={admins.length}>
        {admins.map(u => <UserRow key={u.id} u={u} onEdit={() => openEdit(u)} onDelete={() => del(u.id)} />)}
      </Section>

      {/* Responsibles with members */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Responsáveis <span className="text-gray-400 font-normal text-sm">({respList.length})</span></h2>
        <div className="space-y-2">
          {respList.map(r => {
            const members = regularUsers.filter(u => u.responsible_id === r.id)
            return (
              <div key={r.id} className="border rounded-lg overflow-hidden">
                <div className="flex items-center gap-3 p-3 bg-gray-50 cursor-pointer" onClick={() => toggle(r.id)}>
                  <button className="text-gray-400">{expanded[r.id] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</button>
                  <div className="flex-1">
                    <span className="font-medium text-sm">{r.name}</span>
                    <span className="text-gray-400 text-xs ml-2">{r.email}</span>
                  </div>
                  <span className="text-xs text-gray-400">{members.length} usuário(s)</span>
                  <button onClick={e => { e.stopPropagation(); openEdit(r) }} className="btn-secondary btn-sm"><Pencil size={12} /></button>
                  <button onClick={e => { e.stopPropagation(); del(r.id) }} className="btn-danger btn-sm"><Trash2 size={12} /></button>
                </div>
                {expanded[r.id] && (
                  <div className="divide-y">
                    {members.length === 0 && <div className="p-3 text-sm text-gray-400 pl-10">Nenhum usuário vinculado</div>}
                    {members.map(m => (
                      <div key={m.id} className="flex items-center gap-3 p-3 pl-10">
                        <div className="flex-1">
                          <span className="text-sm">{m.name}</span>
                          <span className="text-gray-400 text-xs ml-2">{m.email}</span>
                        </div>
                        <button onClick={() => openEdit(m)} className="btn-secondary btn-sm"><Pencil size={12} /></button>
                        <button onClick={() => del(m.id)} className="btn-danger btn-sm"><Trash2 size={12} /></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
          {respList.length === 0 && <p className="text-gray-400 text-sm">Nenhum responsável cadastrado</p>}
        </div>
      </div>

      {/* Users without responsible */}
      {regularUsers.filter(u => !u.responsible_id).length > 0 && (
        <Section title="Usuários sem responsável" count={regularUsers.filter(u => !u.responsible_id).length}>
          {regularUsers.filter(u => !u.responsible_id).map(u => (
            <UserRow key={u.id} u={u} onEdit={() => openEdit(u)} onDelete={() => del(u.id)} />
          ))}
        </Section>
      )}

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="font-semibold text-lg">{modal === 'create' ? 'Novo Usuário' : 'Editar Usuário'}</h2>
              <button onClick={() => setModal(null)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={save} className="p-6 space-y-4">
              <div>
                <label className="label">Nome *</label>
                <input className="input" value={form.name} onChange={set('name')} required />
              </div>
              <div>
                <label className="label">Email *</label>
                <input type="email" className="input" value={form.email} onChange={set('email')} required />
              </div>
              <div>
                <label className="label">{modal === 'create' ? 'Senha *' : 'Nova senha (deixe em branco para manter)'}</label>
                <input type="password" className="input" value={form.password} onChange={set('password')} minLength={6} required={modal === 'create'} />
              </div>
              <div>
                <label className="label">Perfil</label>
                <select className="input" value={form.role} onChange={set('role')}>
                  {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </div>
              {form.role === 'user' && (
                <div>
                  <label className="label">Responsável</label>
                  <select className="input" value={form.responsible_id ?? ''} onChange={set('responsible_id')}>
                    <option value="">Sem responsável</option>
                    {responsibles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </div>
              )}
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

function Section({ title, count, children }) {
  return (
    <div className="card">
      <h2 className="font-semibold text-gray-900 mb-4">{title} <span className="text-gray-400 font-normal text-sm">({count})</span></h2>
      <div className="space-y-2">{children}</div>
      {count === 0 && <p className="text-gray-400 text-sm">Nenhum registro</p>}
    </div>
  )
}

function UserRow({ u, onEdit, onDelete }) {
  return (
    <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50">
      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-sm flex-shrink-0">
        {u.name?.charAt(0).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium">{u.name}</div>
        <div className="text-xs text-gray-400">{u.email}</div>
      </div>
      <span className={`badge ${roleColor[u.role]}`}>{ROLES.find(r => r.value === u.role)?.label}</span>
      <button onClick={onEdit} className="btn-secondary btn-sm"><Pencil size={12} /></button>
      <button onClick={onDelete} className="btn-danger btn-sm"><Trash2 size={12} /></button>
    </div>
  )
}
