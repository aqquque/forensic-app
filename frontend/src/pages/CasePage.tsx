import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  getCase,
  checkReconstruction,
  getExpertVersions,
  getForgery,
  type EventIn,
  type CheckResult,
  type ExpertVersion,
  type Contradiction,
} from '../api'

function formatTime(minutes: number): string {
  const h = Math.floor(minutes / 60).toString().padStart(2, '0')
  const m = (minutes % 60).toString().padStart(2, '0')
  return `${h}:${m}`
}

export default function CasePage() {
  const { caseId } = useParams<{ caseId: string }>()

  const { data: caseData, isLoading, error } = useQuery({
    queryKey: ['case', caseId],
    queryFn: () => getCase(caseId!),
    enabled: !!caseId,
  })

  const [events, setEvents] = useState<EventIn[]>([])
  const [used, setUsed] = useState<Set<string>>(new Set())

  const [checkResult, setCheckResult] = useState<CheckResult | null>(null)
  const [expertVersions, setExpertVersions] = useState<ExpertVersion[] | null>(null)
  const [contradictions, setContradictions] = useState<Contradiction[] | null>(null)
  const [pending, setPending] = useState<null | 'check' | 'expert' | 'forgery'>(null)
  const [apiError, setApiError] = useState<string | null>(null)

  const [subject, setSubject] = useState('')
  const [location, setLocation] = useState('')
  const [time, setTime] = useState<number>(0)

  const canAdd = useMemo(
    () => !!subject && !!location && Number.isInteger(time) && time >= 0 && time <= 1439,
    [subject, location, time],
  )

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex items-center justify-center">
        <div className="text-slate-400">Загрузка дела...</div>
      </div>
    )
  }

  if (error || !caseData) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 p-8">
        <Link to="/" className="text-amber-400 hover:underline">← К списку дел</Link>
        <div className="mt-4 rounded-xl border border-red-500 bg-red-950/30 p-4">
          Дело не загрузилось. Проверьте, что бэкенд запущен и файл дела существует.
        </div>
      </div>
    )
  }

  const addEvent = () => {
    if (!canAdd) return
    setEvents([...events, { subject, location, time }])
    setSubject('')
    setLocation('')
    setTime(0)
  }

  const removeEvent = (idx: number) => {
    setEvents(events.filter((_, i) => i !== idx))
  }

  const toggleUsed = (id: string) => {
    const next = new Set(used)
    next.has(id) ? next.delete(id) : next.add(id)
    setUsed(next)
  }

  const callApi = async (kind: 'check' | 'expert' | 'forgery') => {
    setPending(kind)
    setApiError(null)
    try {
      if (kind === 'check') {
        setCheckResult(
          await checkReconstruction(caseId!, {
            events,
            usedEvidenceIds: [...used],
            ignoredEvidenceIds: [],
          }),
        )
      } else if (kind === 'expert') {
        setExpertVersions(await getExpertVersions(caseId!))
      } else {
        setContradictions(await getForgery(caseId!))
      }
    } catch (e: any) {
      setApiError(e?.message ?? 'Ошибка запроса')
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-6">
      <div className="max-w-6xl mx-auto">
        <Link to="/" className="text-sm text-slate-400 hover:text-amber-400">← К списку дел</Link>

        <h1 className="text-2xl font-bold text-amber-400 mt-2">{caseData.title}</h1>
        <p className="text-slate-400 mt-1 mb-6">{caseData.description}</p>

        <div className="grid lg:grid-cols-2 gap-6">
          <section className="rounded-xl border border-slate-700 bg-slate-800 p-4">
            <h2 className="font-semibold mb-1">Улики</h2>
            <p className="text-xs text-slate-400 mb-3">
              Нажмите на улику, которую ваша версия <span className="text-emerald-400">объясняет</span>.
            </p>
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {caseData.evidence.map(e => {
                const isUsed = used.has(e.id)
                return (
                  <button
                    key={e.id}
                    onClick={() => toggleUsed(e.id)}
                    className={`w-full text-left p-3 rounded-lg border transition ${
                      isUsed
                        ? 'border-emerald-500 bg-emerald-950/40'
                        : 'border-slate-700 bg-slate-900/30 hover:border-slate-500'
                    }`}
                  >
                    <div className="text-xs font-mono text-slate-400">
                      {e.id} · {e.type}
                    </div>
                    <div className="text-sm mt-0.5">{e.description}</div>
                    <div className="text-xs text-slate-400 mt-1">
                      {e.location && <>📍 {e.location}</>}
                      {e.time !== undefined && <> · ⏱ {formatTime(e.time)}</>}
                      {e.subject && <> · 👤 {e.subject}</>}
                    </div>
                  </button>
                )
              })}
            </div>
          </section>

          <section className="rounded-xl border border-slate-700 bg-slate-800 p-4">
            <h2 className="font-semibold mb-3">Ваша реконструкция</h2>

            {events.length === 0 ? (
              <p className="text-sm text-slate-400 mb-4">Пока нет событий.</p>
            ) : (
              <ul className="space-y-1 mb-4 max-h-[260px] overflow-y-auto">
                {events.map((ev, i) => (
                  <li
                    key={i}
                    className="flex justify-between items-center bg-slate-900/60 border border-slate-700 rounded px-2 py-1 text-sm"
                  >
                    <span>
                      <span className="font-mono text-amber-300">{formatTime(ev.time)}</span>
                      {' · '}<b>{ev.subject}</b> в <b>{ev.location}</b>
                    </span>
                    <button
                      onClick={() => removeEvent(i)}
                      className="text-red-400 hover:text-red-300"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="grid grid-cols-2 gap-2">
              <select
                value={subject}
                onChange={e => setSubject(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm"
              >
                <option value="">Субъект…</option>
                {caseData.subjects.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <select
                value={location}
                onChange={e => setLocation(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm"
              >
                <option value="">Место…</option>
                {caseData.locations.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
              <input
                type="number"
                min={0}
                max={1439}
                value={time}
                onChange={e => setTime(Number(e.target.value))}
                placeholder="Время (0–1439)"
                className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm"
              />
              <button
                onClick={addEvent}
                disabled={!canAdd}
                className="bg-amber-600 hover:bg-amber-500 disabled:opacity-40 rounded px-3 py-1.5 text-sm font-medium"
              >
                + Добавить
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Время в минутах от 00:00. Пример: 12:05 = 725.
            </p>
          </section>
        </div>

        <div className="flex flex-wrap gap-3 mt-6">
          <button
            onClick={() => callApi('check')}
            disabled={pending !== null}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 font-medium"
          >
            {pending === 'check' ? 'Проверяю…' : '✔ Проверить непротиворечивость'}
          </button>
          <button
            onClick={() => callApi('expert')}
            disabled={pending !== null}
            className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 font-medium"
          >
            {pending === 'expert' ? 'Строю версии…' : '⚖ Суд эксперта'}
          </button>
          <button
            onClick={() => callApi('forgery')}
            disabled={pending !== null}
            className="px-4 py-2 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 disabled:opacity-50 font-medium"
          >
            {pending === 'forgery' ? 'Ищу противоречия…' : '🕵 Детектор подтасовки'}
          </button>
        </div>

        {apiError && (
          <div className="mt-4 rounded-lg border border-red-500 bg-red-950/30 p-3 text-sm">
            Ошибка API: {apiError}
          </div>
        )}

        <div className="mt-6 space-y-4">
          {checkResult && (
            <div
              className={`rounded-xl border p-4 ${
                checkResult.consistent
                  ? 'border-emerald-500 bg-emerald-950/30'
                  : 'border-red-500 bg-red-950/30'
              }`}
            >
              <div className="font-semibold">
                {checkResult.consistent
                  ? `✓ Версия непротиворечива (${checkResult.eventCount} событий)`
                  : '✗ В реконструкции есть проблемы'}
              </div>
              {checkResult.violations.map((v, i) => (
                <div key={i} className="text-sm text-red-300 mt-1">• {v}</div>
              ))}
            </div>
          )}

          {expertVersions && (
            <div className="rounded-xl border border-amber-500 bg-slate-800 p-4">
              <h3 className="text-amber-300 font-semibold mb-3">⚖ Альтернативные версии</h3>
              {expertVersions.length === 0 && (
                <div className="text-sm text-slate-400">Эксперт не построил версий.</div>
              )}
              <div className="space-y-2">
                {expertVersions.map((v, i) => (
                  <div
                    key={i}
                    className={`rounded-lg border p-3 ${
                      v.consistent
                        ? 'border-emerald-600 bg-emerald-950/20'
                        : 'border-red-700 bg-red-950/20'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="font-medium">{v.name}</div>
                      <div className="text-xs text-slate-400">
                        {v.consistent ? '✓ непротиворечива' : '✗ противоречива'} · score {v.score}
                      </div>
                    </div>
                    <ul className="text-sm mt-2 space-y-0.5 text-slate-300">
                      {v.events.map((ev, j) => (
                        <li key={j}>• {formatTime(ev.time)} · {ev.subject} в {ev.location}</li>
                      ))}
                    </ul>
                    <div className="text-xs text-slate-400 mt-1">
                      Объясняет улик: {v.usedEvidenceIds.length}
                      {v.usedEvidenceIds.length > 0 && ` (${v.usedEvidenceIds.join(', ')})`}
                    </div>
                    {v.violations.map((viol, j) => (
                      <div key={j} className="text-xs text-red-400 mt-1">⚠ {viol}</div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}

          {contradictions && (
            <div className="rounded-xl border border-fuchsia-500 bg-slate-800 p-4">
              <h3 className="text-fuchsia-300 font-semibold mb-3">🕵 Детектор подтасовки</h3>
              {contradictions.length === 0 ? (
                <div className="text-sm text-emerald-300">
                  Явных противоречий между уликами не обнаружено.
                </div>
              ) : (
                <div className="space-y-2">
                  {contradictions.map((c, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-red-700 bg-red-950/20 p-3"
                    >
                      <div className="text-sm font-mono text-slate-400">
                        {c.evidenceIds[0]} ↔ {c.evidenceIds[1]}
                        <span
                          className={`ml-2 px-1.5 py-0.5 rounded text-xs ${
                            c.severity === 'high' ? 'bg-red-600' : 'bg-amber-600'
                          }`}
                        >
                          {c.severity}
                        </span>
                      </div>
                      <div className="text-sm mt-1">{c.reason}</div>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-xs text-slate-400 mt-3">
                Улики с высокой серьёзностью стоит перепроверить — возможно, одна из них подброшена.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}