import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Plane } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    company_name: '', company_email: '',
    name: '', email: '', password: ''
  })
  const [loading, setLoading] = useState(false)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await register(form)
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao cadastrar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-blue-900 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-500 rounded-2xl mb-4">
            <Plane size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white">Elemental Assets</h1>
          <p className="text-slate-400 mt-1">Cadastro de Empresa</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Nova empresa</h2>
          <form onSubmit={submit} className="space-y-4">
            <div className="border-b pb-4 mb-4">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Dados da empresa</p>
              <div className="space-y-3">
                <div>
                  <label className="label">Nome da empresa</label>
                  <input className="input" placeholder="Empresa S.A." value={form.company_name} onChange={set('company_name')} required />
                </div>
                <div>
                  <label className="label">Email da empresa</label>
                  <input type="email" className="input" placeholder="contato@empresa.com" value={form.company_email} onChange={set('company_email')} required />
                </div>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Administrador</p>
              <div className="space-y-3">
                <div>
                  <label className="label">Nome</label>
                  <input className="input" placeholder="Seu nome" value={form.name} onChange={set('name')} required />
                </div>
                <div>
                  <label className="label">Email de acesso</label>
                  <input type="email" className="input" placeholder="admin@empresa.com" value={form.email} onChange={set('email')} required />
                </div>
                <div>
                  <label className="label">Senha</label>
                  <input type="password" className="input" placeholder="mínimo 6 caracteres" value={form.password} onChange={set('password')} required minLength={6} />
                </div>
              </div>
            </div>
            <button type="submit" className="btn-primary w-full justify-center py-2.5" disabled={loading}>
              {loading ? 'Cadastrando...' : 'Cadastrar'}
            </button>
          </form>
          <p className="text-center text-sm text-gray-500 mt-4">
            Já tem conta?{' '}
            <Link to="/login" className="text-blue-600 hover:underline font-medium">Entrar</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
