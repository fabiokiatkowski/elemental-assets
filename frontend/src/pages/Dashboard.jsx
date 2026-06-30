import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plane, CalendarDays, Wrench, TrendingUp, Clock, MapPin } from 'lucide-react'
import api from '../services/api'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const assetTypeIcon = { helicopter: '🚁', plane: '✈️', boat: '⛵' }
const statusColor = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  in_progress: 'bg-purple-100 text-purple-800',
}
const statusLabel = {
  pending: 'Pendente', confirmed: 'Confirmado',
  completed: 'Concluído', cancelled: 'Cancelado', in_progress: 'Em uso'
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    api.get('/dashboard/stats').then(r => setStats(r.data))
  }, [])

  if (!stats) return <div className="text-gray-500 text-sm">Carregando...</div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Visão geral dos seus bens</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Plane className="text-blue-600" />} bg="bg-blue-50"
          label="Total de Bens" value={stats.assets.total} sub={`${stats.assets.active} ativos`} />
        <StatCard icon={<CalendarDays className="text-purple-600" />} bg="bg-purple-50"
          label="Reservas Ativas" value={stats.reservations.active} sub={`${stats.reservations.upcoming} próximas`} />
        <StatCard icon={<Wrench className="text-orange-600" />} bg="bg-orange-50"
          label="Em Manutenção" value={stats.assets.maintenance} sub="bens" />
        <StatCard icon={<TrendingUp className="text-green-600" />} bg="bg-green-50"
          label="Manutenções Agendadas" value={stats.maintenance_scheduled} sub="programadas" />
      </div>

      {/* Next reservations */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900">Próximas Reservas</h2>
          <Link to="/reservations" className="text-sm text-blue-600 hover:underline">Ver todas</Link>
        </div>
        {stats.next_reservations?.length === 0 && (
          <p className="text-gray-400 text-sm">Nenhuma reserva futura.</p>
        )}
        <div className="space-y-3">
          {stats.next_reservations?.map(r => (
            <div key={r.id} className="flex items-start gap-4 p-3 rounded-lg bg-gray-50">
              <div className="text-2xl">{assetTypeIcon[r.asset?.type] || '🛩️'}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-sm">{r.asset?.name}</span>
                  <span className={`badge ${statusColor[r.status]}`}>{statusLabel[r.status]}</span>
                </div>
                <div className="flex items-center gap-4 mt-1 text-xs text-gray-500 flex-wrap">
                  <span className="flex items-center gap-1">
                    <Clock size={12} />
                    {format(new Date(r.start_datetime), "dd MMM, HH:mm", { locale: ptBR })}
                  </span>
                  {r.departure_location && (
                    <span className="flex items-center gap-1">
                      <MapPin size={12} />
                      {r.departure_location} → {r.destination}
                    </span>
                  )}
                  <span>Responsável: {r.responsible?.name}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function StatCard({ icon, bg, label, value, sub }) {
  return (
    <div className="card flex items-center gap-4">
      <div className={`w-12 h-12 ${bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
        {icon}
      </div>
      <div>
        <div className="text-2xl font-bold text-gray-900">{value}</div>
        <div className="text-sm font-medium text-gray-700">{label}</div>
        <div className="text-xs text-gray-400">{sub}</div>
      </div>
    </div>
  )
}
