import { useEffect, useRef, useState } from 'react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import api from '../services/api'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { X, MapPin, Clock, User } from 'lucide-react'

const typeColor = { helicopter: '#3b82f6', plane: '#8b5cf6', boat: '#06b6d4' }
const statusColor = {
  pending: '#f59e0b', confirmed: '#3b82f6',
  in_progress: '#7c3aed', completed: '#10b981', cancelled: '#ef4444'
}

export default function Calendar() {
  const [events, setEvents] = useState([])
  const [selected, setSelected] = useState(null)

  const loadEvents = async ({ start, end }) => {
    const from = start.toISOString()
    const to = end.toISOString()
    const { data } = await api.get(`/reservations?from=${from}&to=${to}`)
    setEvents((data || []).map(r => ({
      id: r.id,
      title: `${r.asset?.name || 'Bem'} — ${r.user?.name || ''}`,
      start: r.start_datetime,
      end: r.end_datetime,
      backgroundColor: typeColor[r.asset?.type] || '#3b82f6',
      borderColor: statusColor[r.status] || '#3b82f6',
      borderWidth: 3,
      extendedProps: r,
    })))
  }

  const handleEventClick = ({ event }) => {
    setSelected(event.extendedProps)
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Calendário</h1>
        <p className="text-gray-500 text-sm mt-1">Visualização de reservas por período</p>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 flex-wrap text-xs">
        {[['🚁 Helicóptero', '#3b82f6'], ['✈️ Avião', '#8b5cf6'], ['⛵ Barco', '#06b6d4']].map(([l, c]) => (
          <div key={l} className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full" style={{ background: c }} />
            <span className="text-gray-600">{l}</span>
          </div>
        ))}
        <span className="text-gray-300">|</span>
        {[['Borda: Pendente', '#f59e0b'], ['Confirmado', '#3b82f6'], ['Concluído', '#10b981']].map(([l, c]) => (
          <div key={l} className="flex items-center gap-1.5">
            <div className="w-3 h-1 rounded" style={{ background: c }} />
            <span className="text-gray-500">{l}</span>
          </div>
        ))}
      </div>

      <div className="card p-4">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          locale="pt-br"
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay',
          }}
          buttonText={{ today: 'Hoje', month: 'Mês', week: 'Semana', day: 'Dia' }}
          events={events}
          datesSet={loadEvents}
          eventClick={handleEventClick}
          height="auto"
          eventDisplay="block"
          eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
        />
      </div>

      {/* Detail popover */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ background: typeColor[selected.asset?.type] }} />
                <h2 className="font-semibold">{selected.asset?.name}</h2>
              </div>
              <button onClick={() => setSelected(null)} className="text-gray-400"><X size={20} /></button>
            </div>
            <div className="p-5 space-y-3 text-sm">
              <div className="flex items-center gap-2 text-gray-600">
                <Clock size={14} />
                <span>
                  {format(new Date(selected.start_datetime), "dd/MM/yyyy HH:mm", { locale: ptBR })} →{' '}
                  {format(new Date(selected.end_datetime), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                </span>
              </div>
              {selected.departure_location && (
                <div className="flex items-center gap-2 text-gray-600">
                  <MapPin size={14} />
                  <span>{selected.departure_location} → {selected.destination}</span>
                </div>
              )}
              <div className="flex items-center gap-2 text-gray-600">
                <User size={14} />
                <span>Resp: {selected.responsible?.name} | Usuário: {selected.user?.name}</span>
              </div>
              {selected.items?.length > 0 && (
                <div className="mt-2 pt-2 border-t">
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Itens</p>
                  {selected.items.map(item => (
                    <div key={item.id} className="text-gray-600 py-0.5">
                      {item.name} — {item.quantity} {item.unit}
                    </div>
                  ))}
                </div>
              )}
              {selected.notes && (
                <div className="mt-2 pt-2 border-t text-gray-500 italic">{selected.notes}</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
