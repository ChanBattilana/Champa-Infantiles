import React, { useMemo } from 'react';
import * as XLSX from 'xlsx';
import { AlertTriangle, Download } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const StatsModule: React.FC = () => {
  const { session, players, attendanceSessions } = useApp();

  const activePlayers = useMemo(
    () =>
      players
        .filter((p) => p.activo)
        .sort((a, b) => a.apellido.localeCompare(b.apellido) || a.nombre.localeCompare(b.nombre)),
    [players]
  );

  const calcPct = (sessions: typeof attendanceSessions, playerSubset = activePlayers) => {
    let total = 0;
    let present = 0;
    const ids = new Set(playerSubset.map((p) => p.id));
    for (const s of sessions) {
      for (const [pid, st] of Object.entries(s.records)) {
        if (!ids.has(pid)) continue;
        total++;
        if (st === 'PRESENTE') present++;
      }
    }
    return total > 0 ? Math.round((present / total) * 100) : 0;
  };

  const trainingSessions = attendanceSessions.filter((s) => s.tipoActividad === 'ENTRENAMIENTO');
  const matchSessions = attendanceSessions.filter((s) => s.tipoActividad === 'PARTIDO');

  const kpiGeneral = calcPct(attendanceSessions);
  const kpiKdt = calcPct(
    attendanceSessions,
    activePlayers.filter((p) => p.sede === 'KDT')
  );
  const kpiEdp = calcPct(
    attendanceSessions,
    activePlayers.filter((p) => p.sede === 'EDP')
  );
  const kpiEntrenamientos = calcPct(trainingSessions);
  const kpiPartidos = calcPct(matchSessions);

  // Per-player stats
  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
  const playerRows = useMemo(() => {
    return activePlayers.map((p) => {
      let total = 0;
      let present = 0;
      let trainTotal = 0;
      let trainPresent = 0;
      let matchTotal = 0;
      let matchPresent = 0;
      let monthAbsences = 0;

      for (const s of attendanceSessions) {
        const st = s.records[p.id];
        if (!st) continue;
        total++;
        if (st === 'PRESENTE') present++;
        if (s.fecha.startsWith(currentMonth) && st === 'AUSENTE') monthAbsences++;
        if (s.tipoActividad === 'ENTRENAMIENTO') {
          trainTotal++;
          if (st === 'PRESENTE') trainPresent++;
        } else {
          matchTotal++;
          if (st === 'PRESENTE') matchPresent++;
        }
      }
      const pct = total > 0 ? Math.round((present / total) * 100) : 0;
      return {
        player: p,
        pct,
        total,
        trainPresent,
        trainTotal,
        matchPresent,
        matchTotal,
        monthAbsences,
      };
    });
  }, [activePlayers, attendanceSessions, currentMonth]);

  const divisionAvg =
    playerRows.length > 0
      ? Math.round(playerRows.reduce((acc, r) => acc + r.pct, 0) / playerRows.length)
      : 0;

  const alert3Absences = playerRows.filter((r) => r.monthAbsences >= 3);
  const alertUnder50 = playerRows.filter((r) => r.total > 0 && r.pct < 50);

  // Monthly evolution (horizontal bars)
  const monthlyEvolution = useMemo(() => {
    const byMonth: Record<string, { present: number; total: number }> = {};
    for (const s of attendanceSessions) {
      const m = s.fecha.slice(0, 7);
      if (!byMonth[m]) byMonth[m] = { present: 0, total: 0 };
      for (const st of Object.values(s.records)) {
        byMonth[m].total++;
        if (st === 'PRESENTE') byMonth[m].present++;
      }
    }
    return Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, d]) => ({
        month,
        pct: d.total > 0 ? Math.round((d.present / d.total) * 100) : 0,
      }));
  }, [attendanceSessions]);

  const handleExport = () => {
    const rows = playerRows.map((r) => ({
      Division: session?.divisionId ?? '',
      Nombre_y_Apellido: `${r.player.apellido}, ${r.player.nombre}`,
      Sede: r.player.sede,
      Porcentaje_Asistencia: `${r.pct}%`,
      Entrenamientos: `${r.trainPresent}/${r.trainTotal}`,
      Partidos: `${r.matchPresent}/${r.matchTotal}`,
      Faltas_Mes_Actual: r.monthAbsences,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Estadisticas');
    XLSX.writeFile(wb, `Champa_${session?.divisionId}_Estadisticas.xlsx`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-[#08244b] tracking-tight">
            Estadísticas — {session?.divisionId}
          </h1>
          <p className="text-xs text-slate-500">
            Asistencia real discriminada por sede, entrenamientos y partidos
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="h-9 px-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer self-start"
        >
          <Download className="w-3.5 h-3.5" /> Exportar Excel
        </button>
      </div>

      {/* 4 KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="bg-white border border-slate-300 rounded p-3">
          <p className="text-[10px] font-bold uppercase text-slate-500">Asistencia General</p>
          <p className="text-2xl font-bold text-[#08244b] tabular-nums mt-1">{kpiGeneral}%</p>
          <p className="text-[11px] text-slate-500">Ambas sedes · Total</p>
        </div>
        <div className="bg-white border border-slate-300 rounded p-3">
          <p className="text-[10px] font-bold uppercase text-slate-500">Por Sede (EDP / KDT)</p>
          <p className="text-lg font-bold text-[#08244b] tabular-nums mt-1">
            EDP: {kpiEdp}% · KDT: {kpiKdt}%
          </p>
          <p className="text-[11px] text-slate-500">Comparativa sedes</p>
        </div>
        <div className="bg-white border border-slate-300 rounded p-3">
          <p className="text-[10px] font-bold uppercase text-slate-500">Entrenamientos</p>
          <p className="text-2xl font-bold text-[#08244b] tabular-nums mt-1">{kpiEntrenamientos}%</p>
          <p className="text-[11px] text-slate-500">Ambas sedes</p>
        </div>
        <div className="bg-white border border-slate-300 rounded p-3">
          <p className="text-[10px] font-bold uppercase text-slate-500">Partidos</p>
          <p className="text-2xl font-bold text-[#08244b] tabular-nums mt-1">{kpiPartidos}%</p>
          <p className="text-[11px] text-slate-500">Encuentros URBA</p>
        </div>
      </div>

      {/* Alertas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="bg-amber-50 border border-amber-300 rounded p-3 space-y-1">
          <p className="font-bold text-amber-900 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-700" />
            Alerta 1: 3 o más faltas en el mes ({alert3Absences.length})
          </p>
          <p className="text-amber-800">
            {alert3Absences.length > 0
              ? alert3Absences.map((r) => `${r.player.apellido}, ${r.player.nombre}`).join(' · ')
              : 'Sin jugadores en alerta este mes.'}
          </p>
        </div>
        <div className="bg-red-50 border border-red-300 rounded p-3 space-y-1">
          <p className="font-bold text-red-900 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-red-700" />
            Alerta 2: Menos de 50% de asistencia ({alertUnder50.length})
          </p>
          <p className="text-red-800">
            {alertUnder50.length > 0
              ? alertUnder50.map((r) => `${r.player.apellido}, ${r.player.nombre} (${r.pct}%)`).join(' · ')
              : 'Sin jugadores por debajo del 50%.'}
          </p>
        </div>
      </div>

      {/* Evolución mensual (barras horizontales) */}
      <div className="bg-white border border-slate-300 rounded p-4 space-y-3">
        <h2 className="text-sm font-bold text-[#08244b]">Evolución mensual de asistencia</h2>
        {monthlyEvolution.length === 0 ? (
          <p className="text-xs text-slate-500">Sin datos de asistencia cargados.</p>
        ) : (
          <div className="space-y-2">
            {monthlyEvolution.map((m) => (
              <div key={m.month} className="flex items-center gap-3 text-xs">
                <span className="w-16 font-semibold text-slate-700 tabular-nums">{m.month}</span>
                <div className="flex-1 h-4 bg-slate-100 rounded overflow-hidden border border-slate-200">
                  <div
                    className="h-full bg-[#08244b]"
                    style={{ width: `${m.pct}%` }}
                  />
                </div>
                <span className="w-10 text-right font-bold text-[#08244b] tabular-nums">{m.pct}%</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reporte individual */}
      <div className="bg-white border border-slate-300 rounded overflow-x-auto">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
          <span className="font-bold text-[#08244b]">Reporte individual</span>
          <span className="text-slate-600 tabular-nums">Media división: {divisionAvg}%</span>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase text-[11px]">
            <tr>
              <th className="p-2.5">Nombre y Apellido</th>
              <th className="p-2.5">Sede</th>
              <th className="p-2.5">% Asistencia</th>
              <th className="p-2.5 hidden sm:table-cell">Entrenamientos</th>
              <th className="p-2.5 hidden sm:table-cell">Partidos</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {playerRows.map((r) => {
              const belowAvg = r.total > 0 && r.pct < divisionAvg;
              return (
                <tr key={r.player.id} className={belowAvg ? 'bg-red-50/70' : 'hover:bg-slate-50'}>
                  <td className={`p-2.5 font-bold ${belowAvg ? 'text-red-800' : 'text-slate-900'}`}>
                    {r.player.apellido}, {r.player.nombre}
                  </td>
                  <td className="p-2.5">{r.player.sede}</td>
                  <td className={`p-2.5 font-bold tabular-nums ${belowAvg ? 'text-red-700' : 'text-slate-900'}`}>
                    {r.pct}%
                  </td>
                  <td className="p-2.5 hidden sm:table-cell tabular-nums text-slate-600">
                    {r.trainPresent}/{r.trainTotal}
                  </td>
                  <td className="p-2.5 hidden sm:table-cell tabular-nums text-slate-600">
                    {r.matchPresent}/{r.matchTotal}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
