import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { getCases } from '../api'

export default function CaseListPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['cases'],
    queryFn: getCases,
  })

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex items-center justify-center">
        <div className="text-slate-400">Загрузка дел...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 p-8">
        <div className="max-w-2xl mx-auto rounded-xl border border-red-500 bg-red-950/30 p-4">
          Не удалось загрузить дела. Убедитесь, что бэкенд запущен на
          <code className="mx-1 px-1 rounded bg-slate-800">http://localhost:8000</code>.
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-amber-400 mb-2">🔎 Forensic Reconstructor</h1>
        <p className="text-slate-400 mb-6">Тренажёр криминалистического мышления. Выберите дело.</p>

        <div className="grid md:grid-cols-2 gap-4">
          {data?.map(c => (
            <Link
              key={c.id}
              to={`/case/${c.id}`}
              className="block p-5 rounded-xl border border-slate-700 bg-slate-800 hover:border-amber-400 transition"
            >
              <div className="text-lg font-semibold text-amber-300">{c.title}</div>
              <div className="text-sm text-slate-400 mt-1">
                ID: {c.id} · улик: {c.evidenceCount}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}