// frontend/src/components/dashboard/DemandChart.jsx
import React, { useState, useMemo } from 'react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts'
import { TrendingUp, RefreshCw, Info, ChevronLeft, ChevronRight } from 'lucide-react'
import Card from '../ui/Card'

const DIAS_SEMANA_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const DIAS_SEMANA_LARGOS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

function parseFechaLocal(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function formatFechaISO(dateObj) {
  const y = dateObj.getFullYear()
  const m = String(dateObj.getMonth() + 1).padStart(2, '0')
  const d = String(dateObj.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatDiaMesCorto(isoDate) {
  const f = parseFechaLocal(isoDate)
  return `${f.getDate()} ${MESES_CORTOS[f.getMonth()]}`
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null

  const punto = payload[0]?.payload

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-lg p-3.5 text-xs space-y-2 min-w-[190px]">
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
        <span className="font-bold text-slate-800">{punto?.diaCompleto}</span>
        {punto?.esHoy && (
          <span className="px-1.5 py-0.5 rounded-md bg-clinical-100 text-clinical-700 font-bold text-[10px] uppercase">
            Hoy
          </span>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-600" />
            Registros
          </span>
          <span className="font-mono font-bold text-slate-900">
            {punto?.registros !== null && punto?.registros !== undefined
              ? `${punto.registros} pac.`
              : 'Sin registro'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-violet-600" />
            Predicción ML
          </span>
          <span className="font-mono font-bold text-slate-900">
            {punto?.prediccion !== null && punto?.prediccion !== undefined
              ? `${punto.prediccion} pac.`
              : 'No disponible'}
          </span>
        </div>
      </div>
    </div>
  )
}

export default function DemandChart({ grafico, establecimiento, onRefresh }) {
  // 0 = vista actual (en vivo + 96h); -1 = semana pasada (Lun-Dom); -2 = hace 2 semanas, etc.
  const [semanaOffset, setSemanaOffset] = useState(0)

  const { serieVisible, etiquetaRango, hayPrediccionesVista, hayRegistrosVista } = useMemo(() => {
    if (!grafico) {
      return { serieVisible: [], etiquetaRango: '', hayPrediccionesVista: false, hayRegistrosVista: false }
    }

    const { serieSemanal, registrosPorFecha = {}, prediccionesPorFecha = {}, hoyISO } = grafico

    // Vista actual (en vivo con proyección a 96 horas)
    if (semanaOffset === 0 || !hoyISO) {
      const primera = serieSemanal[0]?.fecha
      const ultima = serieSemanal[serieSemanal.length - 1]?.fecha
      return {
        serieVisible: serieSemanal,
        etiquetaRango:
          primera && ultima ? `${formatDiaMesCorto(primera)} – ${formatDiaMesCorto(ultima)}` : 'Actual',
        hayPrediccionesVista: serieSemanal.some((p) => p.prediccion !== null),
        hayRegistrosVista: serieSemanal.some((p) => p.registros !== null),
      }
    }

    // Semanas anteriores alineadas de Lunes a Domingo
    const hoyObj = parseFechaLocal(hoyISO)
    const diaSemana = hoyObj.getDay() // 0 = Dom, 1 = Lun ... 6 = Sáb
    const diasDesdeLunes = diaSemana === 0 ? 6 : diaSemana - 1
    const lunesActual = new Date(
      hoyObj.getFullYear(),
      hoyObj.getMonth(),
      hoyObj.getDate() - diasDesdeLunes
    )

    const lunesObjetivo = new Date(
      lunesActual.getFullYear(),
      lunesActual.getMonth(),
      lunesActual.getDate() + semanaOffset * 7
    )

    const dias = []
    for (let i = 0; i < 7; i++) {
      const f = new Date(
        lunesObjetivo.getFullYear(),
        lunesObjetivo.getMonth(),
        lunesObjetivo.getDate() + i
      )
      const fechaISO = formatFechaISO(f)
      const diaCorto = DIAS_SEMANA_CORTOS[f.getDay()]
      const diaLargo = DIAS_SEMANA_LARGOS[f.getDay()]
      const mesCorto = MESES_CORTOS[f.getMonth()]
      const numDia = f.getDate()
      const esFuturo = fechaISO > hoyISO

      const registros = esFuturo
        ? null
        : registrosPorFecha[fechaISO] !== undefined
        ? registrosPorFecha[fechaISO]
        : null

      const prediccion =
        prediccionesPorFecha[fechaISO] !== undefined
          ? prediccionesPorFecha[fechaISO]
          : null

      dias.push({
        fecha: fechaISO,
        dia: `${diaCorto} ${numDia}`,
        diaCompleto: `${diaLargo} ${numDia} ${mesCorto}`,
        esHoy: fechaISO === hoyISO,
        registros,
        prediccion,
      })
    }

    const primera = dias[0]?.fecha
    const ultima = dias[dias.length - 1]?.fecha

    return {
      serieVisible: dias,
      etiquetaRango:
        primera && ultima ? `${formatDiaMesCorto(primera)} – ${formatDiaMesCorto(ultima)}` : '',
      hayPrediccionesVista: dias.some((p) => p.prediccion !== null),
      hayRegistrosVista: dias.some((p) => p.registros !== null),
    }
  }, [grafico, semanaOffset])

  if (!grafico) return null

  const puntoHoy = serieVisible.find((p) => p.esHoy)

  return (
    <Card className="!p-6 sm:!p-7 font-sans">
      {/* Cabecera del gráfico */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-clinical-50 text-clinical-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              Demanda Semanal: Registros vs. Predicción (96h)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {establecimiento?.nombre || 'Establecimiento'} · Monitoreo de consultas de urgencia
            </p>
          </div>
        </div>

        {/* Navegador de semanas, leyenda y botón actualizar */}
        <div className="flex items-center flex-wrap gap-2.5">
          {/* Selector de semana con flechas < y > */}
          <div className="inline-flex items-center bg-slate-50 border border-slate-200/80 rounded-xl p-0.5">
            <button
              type="button"
              onClick={() => setSemanaOffset((prev) => prev - 1)}
              className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-2xs transition cursor-pointer"
              title="Semana anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="px-2.5 text-xs font-semibold text-slate-700 font-mono whitespace-nowrap">
              {etiquetaRango}
            </span>

            <button
              type="button"
              onClick={() => setSemanaOffset((prev) => Math.min(prev + 1, 0))}
              disabled={semanaOffset === 0}
              className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-2xs transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent"
              title="Semana siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {semanaOffset < 0 && (
            <button
              type="button"
              onClick={() => setSemanaOffset(0)}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-clinical-700 bg-clinical-50 border border-clinical-200/70 hover:bg-clinical-100 transition cursor-pointer"
            >
              Hoy
            </button>
          )}

          {/* Leyenda */}
          <div className="flex items-center gap-3.5 text-xs font-semibold text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/70">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-sky-600 rounded-full" />
              Registros
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 border-t-2 border-dashed border-violet-600" />
              Predicción ML
            </span>
          </div>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
              title="Actualizar datos en vivo"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Actualizar
            </button>
          )}
        </div>
      </div>

      {/* Contenedor del Gráfico Recharts */}
      <div className="mt-6 h-[320px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={serieVisible} margin={{ top: 15, right: 20, left: 0, bottom: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />

            <XAxis
              dataKey="dia"
              tick={{ fill: '#475569', fontSize: 12, fontWeight: 600 }}
              axisLine={{ stroke: '#cbd5e1' }}
              tickLine={false}
              dy={8}
            />

            <YAxis
              allowDecimals={false}
              domain={[0, (dataMax) => Math.max(Math.ceil(dataMax * 1.25), 8)]}
              tick={{ fill: '#64748b', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              width={45}
              label={{
                value: 'Pacientes',
                angle: -90,
                position: 'insideLeft',
                style: { fill: '#64748b', fontSize: 11, fontWeight: 600 },
                offset: 10,
              }}
            />

            <Tooltip content={<CustomTooltip />} />

            {/* Línea vertical para marcar el día de Hoy */}
            {puntoHoy && (
              <ReferenceLine
                x={puntoHoy.dia}
                stroke="#94a3b8"
                strokeDasharray="4 4"
                label={{
                  value: 'Hoy',
                  position: 'top',
                  fill: '#475569',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              />
            )}

            {/* LÍNEA 1: Registros Reales (PostgreSQL) */}
            <Line
              type="monotone"
              dataKey="registros"
              name="Registros"
              stroke="#0284c7"
              strokeWidth={3}
              dot={{ r: 5, fill: '#0284c7', stroke: '#ffffff', strokeWidth: 2 }}
              activeDot={{ r: 7, fill: '#0369a1', stroke: '#ffffff', strokeWidth: 2 }}
              connectNulls={false}
            />

            {/* LÍNEA 2: Predicción Modelo ML (96h) */}
            <Line
              type="monotone"
              dataKey="prediccion"
              name="Predicción ML"
              stroke="#7c3aed"
              strokeWidth={3}
              strokeDasharray="6 4"
              dot={{ r: 5, fill: '#7c3aed', stroke: '#ffffff', strokeWidth: 2 }}
              activeDot={{ r: 7, fill: '#6d28d9', stroke: '#ffffff', strokeWidth: 2 }}
              connectNulls={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Aviso informativo según la semana que se está mirando */}
      {semanaOffset === 0 && !hayPrediccionesVista && (
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-500">
          <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <p>
            Aún no hay predicciones calculadas para los próximos días porque el modelo ML requiere
            contar con registros de demanda de 4 días previos en la base de datos para este establecimiento.
          </p>
        </div>
      )}

      {semanaOffset < 0 && !hayRegistrosVista && !hayPrediccionesVista && (
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-500">
          <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <p>
            No existen registros ni predicciones almacenadas en la base de datos para la semana del{' '}
            <strong className="text-slate-700">{etiquetaRango}</strong>.
          </p>
        </div>
      )}
    </Card>
  )
}