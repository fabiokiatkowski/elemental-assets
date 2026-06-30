import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  LayoutDashboard, Plane, CalendarDays, ClipboardList,
  Users, Wrench, LogOut, Menu, X, Building2, UserCheck, BookOpen
} from 'lucide-react'

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/assets', label: 'Bens', icon: Plane },
  { to: '/calendar', label: 'Calendário', icon: CalendarDays },
  { to: '/reservations', label: 'Reservas', icon: ClipboardList },
  { to: '/pilots', label: 'Pilotos', icon: UserCheck },
  { to: '/flight-logs', label: 'Diário de Bordo', icon: BookOpen },
  { to: '/users', label: 'Usuários', icon: Users },
  { to: '/maintenance', label: 'Manutenção', icon: Wrench },
]

export default function Layout({ children }) {
  const { user, company, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-16'} flex flex-col bg-slate-900 transition-all duration-300 flex-shrink-0`}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-700">
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
            <Plane size={16} className="text-white" />
          </div>
          {sidebarOpen && (
            <div className="overflow-hidden">
              <div className="text-white font-bold text-sm leading-tight truncate">Elemental</div>
              <div className="text-slate-400 text-xs truncate">Assets</div>
            </div>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="ml-auto text-slate-400 hover:text-white transition-colors"
          >
            {sidebarOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>

        {/* Company */}
        {sidebarOpen && company && (
          <div className="px-4 py-3 border-b border-slate-700">
            <div className="flex items-center gap-2 text-slate-400">
              <Building2 size={14} />
              <span className="text-xs truncate">{company.name}</span>
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 py-4 overflow-y-auto">
          {nav.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to
            return (
              <Link
                key={to}
                to={to}
                title={!sidebarOpen ? label : undefined}
                className={`flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg mb-1 transition-colors text-sm
                  ${active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
              >
                <Icon size={18} className="flex-shrink-0" />
                {sidebarOpen && <span>{label}</span>}
              </Link>
            )
          })}
        </nav>

        {/* User */}
        <div className="border-t border-slate-700 p-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-white text-xs font-bold">
                {user?.name?.charAt(0).toUpperCase()}
              </span>
            </div>
            {sidebarOpen && (
              <>
                <div className="flex-1 overflow-hidden">
                  <div className="text-white text-xs font-medium truncate">{user?.name}</div>
                  <div className="text-slate-400 text-xs truncate">{user?.role}</div>
                </div>
                <button onClick={handleLogout} title="Sair" className="text-slate-400 hover:text-white">
                  <LogOut size={16} />
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto p-6">
          {children}
        </div>
      </main>
    </div>
  )
}
