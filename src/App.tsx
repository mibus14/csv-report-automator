import './index.css'
import { useState, useRef } from 'react'
import { Upload, Table2, BarChart2, Download, FileText, X } from 'lucide-react'

type Row = Record<string, string>

function parseCSV(text: string): { headers: string[]; rows: Row[] } {
  const lines = text.trim().split('\n').filter(Boolean)
  if (lines.length < 2) return { headers: [], rows: [] }
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''))
  const rows = lines.slice(1).map(line => {
    const vals = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''))
    return Object.fromEntries(headers.map((h, i) => [h, vals[i] ?? '']))
  })
  return { headers, rows }
}

function isNumeric(val: string) { return val !== '' && !isNaN(Number(val)) }

export default function App() {
  const [headers, setHeaders] = useState<string[]>([])
  const [rows, setRows] = useState<Row[]>([])
  const [fileName, setFileName] = useState('')
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<'table' | 'summary'>('table')
  const fileRef = useRef<HTMLInputElement>(null)

  function handleFile(file: File) {
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = e => {
      const { headers, rows } = parseCSV(e.target?.result as string)
      setHeaders(headers); setRows(rows)
    }
    reader.readAsText(file)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file?.name.endsWith('.csv')) handleFile(file)
  }

  function reset() { setHeaders([]); setRows([]); setFileName('') }

  const filtered = rows.filter(r =>
    !search || Object.values(r).some(v => v.toLowerCase().includes(search.toLowerCase()))
  )

  const numericCols = headers.filter(h => rows.length > 0 && isNumeric(rows[0][h]))

  const stats = numericCols.map(col => {
    const vals = rows.map(r => Number(r[col])).filter(n => !isNaN(n))
    const sum = vals.reduce((a, b) => a + b, 0)
    const avg = vals.length ? sum / vals.length : 0
    const min = Math.min(...vals); const max = Math.max(...vals)
    return { col, sum, avg: avg.toFixed(2), min, max, count: vals.length }
  })

  function exportSummary() {
    const lines = ['Columna,Suma,Promedio,Mínimo,Máximo,Registros',
      ...stats.map(s => `${s.col},${s.sum},${s.avg},${s.min},${s.max},${s.count}`)]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
    a.download = 'resumen.csv'; a.click()
  }

  if (!headers.length) return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4">
      <div className="w-12 h-12 rounded-2xl bg-orange-600 flex items-center justify-center mb-6">
        <BarChart2 size={24} className="text-white" />
      </div>
      <h1 className="text-3xl font-bold text-white mb-2">CSV Report Automator</h1>
      <p className="text-slate-400 mb-8 text-center">Sube un archivo CSV y obtén tabla, métricas y resumen automáticamente.</p>
      <div
        onDrop={handleDrop} onDragOver={e => e.preventDefault()}
        onClick={() => fileRef.current?.click()}
        className="w-full max-w-md border-2 border-dashed border-slate-700 hover:border-orange-500 rounded-2xl p-12 text-center cursor-pointer transition-colors group"
      >
        <Upload size={32} className="mx-auto mb-3 text-slate-500 group-hover:text-orange-400 transition-colors" />
        <p className="text-slate-300 font-medium mb-1">Arrastra tu CSV aquí</p>
        <p className="text-slate-500 text-sm">o haz click para seleccionar</p>
      </div>
      <input ref={fileRef} type="file" accept=".csv" className="hidden"
        onChange={e => { if (e.target.files?.[0]) handleFile(e.target.files[0]) }} />
      <button
        onClick={() => {
          const demo = 'Nombre,Ventas,Mes,Región\nProducto A,15000,Enero,Norte\nProducto B,23000,Enero,Sur\nProducto C,8900,Febrero,Norte\nProducto D,31200,Febrero,Centro\nProducto E,12400,Marzo,Sur'
          const { headers, rows } = parseCSV(demo)
          setHeaders(headers); setRows(rows); setFileName('demo.csv')
        }}
        className="mt-4 text-sm text-slate-500 hover:text-slate-300 underline"
      >
        Cargar datos de ejemplo
      </button>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="bg-slate-900 border-b border-slate-800 px-4 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-orange-600 flex items-center justify-center"><BarChart2 size={18} className="text-white" /></div>
            <div>
              <h1 className="text-white font-bold text-lg leading-none">CSV Report Automator</h1>
              <p className="text-slate-400 text-xs">{fileName} · {rows.length} filas · {headers.length} columnas</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={exportSummary} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm transition-colors">
              <Download size={14} /> Exportar resumen
            </button>
            <button onClick={reset} className="text-slate-400 hover:text-white transition-colors"><X size={20} /></button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-4">
        {/* Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <p className="text-2xl font-bold text-white">{rows.length}</p>
            <p className="text-xs text-slate-400 mt-1">Filas totales</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <p className="text-2xl font-bold text-white">{headers.length}</p>
            <p className="text-xs text-slate-400 mt-1">Columnas</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <p className="text-2xl font-bold text-white">{numericCols.length}</p>
            <p className="text-xs text-slate-400 mt-1">Columnas numéricas</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <p className="text-2xl font-bold text-white">{filtered.length}</p>
            <p className="text-xs text-slate-400 mt-1">Filas filtradas</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2">
          {([{ id: 'table', Icon: Table2, label: 'Tabla' }, { id: 'summary', Icon: BarChart2, label: 'Resumen numérico' }] as const).map(({ id: t, Icon, label }) => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t ? 'bg-orange-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}>
              <Icon size={15} />{label}
            </button>
          ))}
        </div>

        {tab === 'table' && (
          <>
            <div className="relative">
              <FileText size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar en los datos..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500" />
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-slate-800">
                    <tr>{headers.map(h => <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wide whitespace-nowrap">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {filtered.map((row, i) => (
                      <tr key={i} className="border-t border-slate-800/50 hover:bg-slate-800/30">
                        {headers.map(h => <td key={h} className="px-4 py-2.5 text-slate-300 whitespace-nowrap">{row[h]}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {tab === 'summary' && (
          <div className="space-y-3">
            {stats.length === 0 ? (
              <div className="text-center py-12 text-slate-500">No hay columnas numéricas en este CSV.</div>
            ) : stats.map(s => (
              <div key={s.col} className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <h3 className="text-orange-400 font-bold text-sm uppercase tracking-wide mb-3">{s.col}</h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {[['Suma', s.sum.toLocaleString()], ['Promedio', s.avg], ['Mínimo', s.min], ['Máximo', s.max], ['Registros', s.count]].map(([l, v]) => (
                    <div key={l as string} className="bg-slate-800 rounded-lg p-3">
                      <p className="text-lg font-bold text-white">{v}</p>
                      <p className="text-xs text-slate-400">{l}</p>
                    </div>
                  ))}
                </div>
                {/* Simple bar */}
                <div className="mt-4">
                  <div className="flex gap-1 items-end h-16">
                    {rows.slice(0, 10).map((r, i) => {
                      const val = Number(r[s.col]) || 0
                      const pct = s.max > 0 ? (val / Number(s.max)) * 100 : 0
                      return (
                        <div key={i} className="flex-1 bg-orange-600/60 rounded-t" style={{ height: `${pct}%` }} title={`${r[s.col]}`} />
                      )
                    })}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Primeros {Math.min(10, rows.length)} registros</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
