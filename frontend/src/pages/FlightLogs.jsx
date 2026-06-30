import { useEffect, useState } from 'react'
import { Plus, X, CheckCircle, Clock, ChevronDown, AlertTriangle, BookOpen } from 'lucide-react'
import api from '../services/api'
import toast from 'react-hot-toast'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const typeIcon = { helicopter: '🚁', plane: '✈️', boat: '⛵' }

const WEATHER = ['VMC', 'IMC', 'Noturno VMC', 'Noturno IMC']
const LEVEL = ['normal', 'baixo', 'crítico']
const PRESSURE = ['normal', 'baixa', 'alta']
const VIBRATION = ['normal', 'elevada', 'anormal']

const emptyForm = {
  asset_id: '', pilot_id: '', reservation_id: '',
  hobbs_start: '', hobbs_end: '',
  landings: 0, engine_starts: 1,
  fuel_consumed: '', oil_consumed: '',
  departure_weather: 'VMC', arrival_weather: 'VMC',
  engine_vibration: 'normal', hydraulic_level: 'normal', oil_pressure: 'normal',
  anomalies: '', maintenance_notes: '', notes: '',
}

export default function FlightLogs() {
  const [logs, setLogs] = useState([])
  const [assets, setAssets] = useState([])
  const [pilots, setPilots] = useState([])
  const [reservations, setReservations] = useState([])
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [expanded, setExpanded] = useState({})
  const [submitResult, setSubmitResult] = useState(null)

  const load = async () => {
    const [l, a, p, r] = await Promise.all([
      api.get('/flight-logs'),
      api.get('/assets'),
      api.get('/pilots?active=true'),
      api.get('/reservations?status=confirmed'),
    ])
    setLogs(l.data || [])
    setAssets(a.data || [])
    setPilots(p.data || [])
    setReservations(r.data || [])
  }
  useEffect(() => { load() }, [])

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const flightHours = () => {
    const h = parseFloat(form.hobbs_end) - parseFloat(form.hobbs_start)
    return isNaN(h) || h < 0 ? 0 : h
  }

  const openCreate = () => { setForm(emptyForm); setModal('create') }

  const save = async (e) => {
    e.preventDefault()
    try {
      const payload = {
        ...form,
        asset_id: Number(form.asset_id),
        pilot_id: Number(form.pilot_id),
        reservation_id: form.reservation_id ? Number(form.reservation_id) : null,
        hobbs_start: parseFloat(form.hobbs_start),
        hobbs_end: parseFloat(form.hobbs_end),
        landings: Number(form.landings),
        engine_starts: Number(form.engine_starts),
        fuel_consumed: parseFloat(form.fuel_consumed) || 0,
        oil_consumed: parseFloat(form.oil_consumed) || 0,
      }
      await api.post('/flight-logs', payload)
      toast.success('Diário de bordo salvo como rascunho')
      setModal(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao salvar')
    }
  }

  const submit = async (id) => {
    if (!confirm('Submeter o diário de bordo? Esta ação irá atualizar as horas do bem e pode gerar manutenção automaticamente.')) return
    try {
      const { data } = await api.post(`/flight-logs/${id}/submit`)
      setSubmitResult(data)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao submeter')
    }
  }

  const del = async (id) => {
    if (!confirm('Excluir?')) return
    await api.delete(`/flight-logs/${id}`)
    toast.success('Excluído')
    load()
  }

  const hasAnomaly = (log) =>
    log.anomalies || log.engine_vibration === 'anormal' ||
    log.hydraulic_level === 'crítico' || log.oil_pressure !== 'normal'

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Diário de Bordo</h1>
          <p className="text-gray-500 text-sm mt-1">Registro de voos e informações para manutenção</p>
        </div>
        <button className="btn-primary" onClick={openCreate}><Plus size={16} /> Novo registro</button>
      </div>

      {/* Result modal after submit */}
      {submitResult && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <CheckCircle size={24} className="text-green-500" />
              <h2 className="font-semibold text-lg">Diário submetido com sucesso</h2>
            </div>
            <div className="space-y-2 text-sm text-gray-600">
              <p>Horas atualizadas: <strong>{submitResult.asset?.total_hours?.toFixed(1)}h</strong></p>
              <p>Ciclos totais: <strong>{submitResult.asset?.total_cycles}</strong></p>
              {submitResult.maintenance_created?.length > 0 && (
                <div className="mt-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                  <div className="flex items-center gap-2 font-medium text-orange-800 mb-1">
                    <AlertTriangle size={14} /> Manutenções geradas automaticamente:
                  </div>
                  {submitResult.maintenance_created.map((m, i) => (
                    <div key={i} className="text-orange-700">• {m}</div>
                  ))}
                </div>
              )}
            </div>
            <button className="btn-primary w-full justify-center mt-4" onClick={() => setSubmitResult(null)}>Fechar</button>
          </div>
        </div>
      )}

      {/* List */}
      <div className="space-y-3">
        {logs.map(log => (
          <div key={log.id} className="card p-0 overflow-hidden">
            <div className="flex items-start gap-4 p-4 cursor-pointer"
              onClick={() => setExpanded(p => ({ ...p, [log.id]: !p[log.id] }))}>
              <div className="text-2xl">{typeIcon[log.asset?.type] || '🛩️'}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium">{log.asset?.name}</span>
                  <span className={`badge ${log.status === 'submitted' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                    {log.status === 'submitted' ? 'Submetido' : 'Rascunho'}
                  </span>
                  {hasAnomaly(log) && (
                    <span className="badge bg-red-100 text-red-700 flex items-center gap-1">
                      <AlertTriangle size={10} /> Anomalia
                    </span>
                  )}
                </div>
                <div className="flex gap-4 mt-1 text-xs text-gray-500 flex-wrap">
                  <span>👨‍✈️ {log.pilot?.name}</span>
                  <span>⏱ {log.flight_hours?.toFixed(1)}h voadas</span>
                  <span>🛬 {log.landings} pousos</span>
                  <span>🔑 {log.engine_starts} partidas</span>
                  {log.fuel_consumed > 0 && <span>⛽ {log.fuel_consumed}L</span>}
                  <span className="text-gray-400">{format(new Date(log.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}</span>
                </div>
              </div>
              <div className="flex gap-2 items-center">
                {log.status === 'draft' && (
                  <button onClick={e => { e.stopPropagation(); submit(log.id) }}
                    className="btn-primary btn-sm">
                    <CheckCircle size={12} /> Submeter
                  </button>
                )}
                {log.status === 'draft' && (
                  <button onClick={e => { e.stopPropagation(); del(log.id) }} className="btn-danger btn-sm">✕</button>
                )}
                <ChevronDown size={16} className={`text-gray-400 transition-transform ${expanded[log.id] ? 'rotate-180' : ''}`} />
              </div>
            </div>
            {expanded[log.id] && (
              <div className="border-t p-4 bg-gray-50 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <Field label="Hobbs Saída" value={`${log.hobbs_start}h`} />
                <Field label="Hobbs Chegada" value={`${log.hobbs_end}h`} />
                <Field label="Tempo de Voo" value={`${log.flight_hours?.toFixed(2)}h`} />
                <Field label="Pousos" value={log.landings} />
                <Field label="Partidas Motor" value={log.engine_starts} />
                <Field label="Combustível" value={log.fuel_consumed ? `${log.fuel_consumed}L` : '—'} />
                <Field label="Óleo" value={log.oil_consumed ? `${log.oil_consumed}L` : '—'} />
                <Field label="Meteorologia Saída" value={log.departure_weather} />
                <Field label="Meteorologia Chegada" value={log.arrival_weather} />
                <Field label="Vibração Motor" value={log.engine_vibration}
                  alert={log.engine_vibration === 'anormal'} />
                <Field label="Nível Hidráulico" value={log.hydraulic_level}
                  alert={log.hydraulic_level === 'crítico'} />
                <Field label="Pressão do Óleo" value={log.oil_pressure}
                  alert={log.oil_pressure !== 'normal'} />
                {log.anomalies && (
                  <div className="col-span-2 md:col-span-4 p-3 bg-red-50 rounded-lg border border-red-100">
                    <div className="text-xs font-semibold text-red-700 mb-1 flex items-center gap-1">
                      <AlertTriangle size={12} /> Anomalias
                    </div>
                    <p className="text-red-800 text-sm">{log.anomalies}</p>
                  </div>
                )}
                {log.maintenance_notes && (
                  <div className="col-span-2 md:col-span-4 p-3 bg-yellow-50 rounded-lg border border-yellow-100">
                    <div className="text-xs font-semibold text-yellow-700 mb-1">Observações para Manutenção</div>
                    <p className="text-yellow-800 text-sm">{log.maintenance_notes}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
        {logs.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <BookOpen size={40} className="mx-auto mb-3 opacity-40" />
            <p>Nenhum diário de bordo registrado</p>
          </div>
        )}
      </div>

      {/* Create modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col" style={{maxHeight: 'calc(100vh - 2rem)'}}>
            <div className="flex items-center justify-between p-6 border-b flex-shrink-0">
              <h2 className="font-semibold text-lg">Novo Diário de Bordo</h2>
              <button onClick={() => setModal(null)} className="text-gray-400"><X size={20} /></button>
            </div>
            <form onSubmit={save} className="flex flex-col min-h-0">
              <div className="p-6 space-y-5 overflow-y-auto flex-1">

                {/* Identificação */}
                <Section title="Identificação">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="label">Aeronave / Embarcação *</label>
                      <select className="input" value={form.asset_id} onChange={set('asset_id')} required>
                        <option value="">Selecione</option>
                        {assets.map(a => <option key={a.id} value={a.id}>{typeIcon[a.type]} {a.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="label">Piloto / Comandante *</label>
                      <select className="input" value={form.pilot_id} onChange={set('pilot_id')} required>
                        <option value="">Selecione</option>
                        {pilots.map(p => <option key={p.id} value={p.id}>{p.name} ({p.license_type})</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="label">Reserva vinculada (opcional)</label>
                    <select className="input" value={form.reservation_id} onChange={set('reservation_id')}>
                      <option value="">Sem vínculo</option>
                      {reservations.map(r => (
                        <option key={r.id} value={r.id}>
                          #{r.id} — {r.asset?.name} ({format(new Date(r.start_datetime), 'dd/MM HH:mm')})
                        </option>
                      ))}
                    </select>
                  </div>
                </Section>

                {/* Horímetro */}
                <Section title="Horímetro (Hobbs)">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="label">Leitura na Saída (h) *</label>
                      <input type="number" step="0.1" className="input" value={form.hobbs_start}
                        onChange={set('hobbs_start')} required placeholder="Ex: 1250.5" />
                    </div>
                    <div>
                      <label className="label">Leitura na Chegada (h) *</label>
                      <input type="number" step="0.1" className="input" value={form.hobbs_end}
                        onChange={set('hobbs_end')} required placeholder="Ex: 1252.3" />
                    </div>
                    <div>
                      <label className="label">Tempo de Voo</label>
                      <div className="input bg-gray-50 font-medium text-blue-600">
                        {flightHours().toFixed(2)}h
                      </div>
                    </div>
                  </div>
                </Section>

                {/* Ciclos */}
                <Section title="Ciclos Operacionais">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="label">Número de Pousos</label>
                      <input type="number" className="input" value={form.landings} onChange={set('landings')} min="0" />
                    </div>
                    <div>
                      <label className="label">Partidas de Motor</label>
                      <input type="number" className="input" value={form.engine_starts} onChange={set('engine_starts')} min="0" />
                    </div>
                  </div>
                </Section>

                {/* Consumíveis */}
                <Section title="Consumíveis">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="label">Combustível Consumido (L)</label>
                      <input type="number" step="0.1" className="input" value={form.fuel_consumed}
                        onChange={set('fuel_consumed')} placeholder="0" />
                    </div>
                    <div>
                      <label className="label">Óleo Consumido (L)</label>
                      <input type="number" step="0.1" className="input" value={form.oil_consumed}
                        onChange={set('oil_consumed')} placeholder="0" />
                    </div>
                  </div>
                </Section>

                {/* Condições Meteorológicas */}
                <Section title="Condições de Voo">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="label">Meteorologia — Saída</label>
                      <select className="input" value={form.departure_weather} onChange={set('departure_weather')}>
                        {WEATHER.map(w => <option key={w}>{w}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="label">Meteorologia — Chegada</label>
                      <select className="input" value={form.arrival_weather} onChange={set('arrival_weather')}>
                        {WEATHER.map(w => <option key={w}>{w}</option>)}
                      </select>
                    </div>
                  </div>
                </Section>

                {/* Condições Mecânicas */}
                <Section title="Condições Mecânicas">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="label">Vibração do Motor</label>
                      <select className={`input ${form.engine_vibration === 'anormal' ? 'border-red-400' : ''}`}
                        value={form.engine_vibration} onChange={set('engine_vibration')}>
                        {VIBRATION.map(v => <option key={v}>{v}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="label">Nível Hidráulico</label>
                      <select className={`input ${form.hydraulic_level === 'crítico' ? 'border-red-400' : ''}`}
                        value={form.hydraulic_level} onChange={set('hydraulic_level')}>
                        {LEVEL.map(v => <option key={v}>{v}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="label">Pressão do Óleo</label>
                      <select className={`input ${form.oil_pressure !== 'normal' ? 'border-yellow-400' : ''}`}
                        value={form.oil_pressure} onChange={set('oil_pressure')}>
                        {PRESSURE.map(v => <option key={v}>{v}</option>)}
                      </select>
                    </div>
                  </div>
                </Section>

                {/* Anomalias e Manutenção */}
                <Section title="Anomalias e Observações para Manutenção">
                  <div>
                    <label className="label">Anomalias Observadas</label>
                    <textarea className="input" rows={2} value={form.anomalies} onChange={set('anomalies')}
                      placeholder="Descreva qualquer irregularidade observada durante o voo..." />
                  </div>
                  <div>
                    <label className="label">Observações para Manutenção</label>
                    <textarea className="input" rows={2} value={form.maintenance_notes} onChange={set('maintenance_notes')}
                      placeholder="Itens que precisam de atenção da equipe de manutenção..." />
                  </div>
                  <div>
                    <label className="label">Observações Gerais</label>
                    <textarea className="input" rows={2} value={form.notes} onChange={set('notes')} />
                  </div>
                </Section>

              </div>
              <div className="flex gap-3 p-6 border-t flex-shrink-0">
                <button type="button" onClick={() => setModal(null)} className="btn-secondary flex-1 justify-center">Cancelar</button>
                <button type="submit" className="btn-primary flex-1 justify-center">Salvar rascunho</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div>
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3 pb-1 border-b">{title}</h3>
      <div className="space-y-3">{children}</div>
    </div>
  )
}

function Field({ label, value, alert }) {
  return (
    <div>
      <div className="text-xs text-gray-400">{label}</div>
      <div className={`text-sm font-medium ${alert ? 'text-red-600' : 'text-gray-800'}`}>{value}</div>
    </div>
  )
}
