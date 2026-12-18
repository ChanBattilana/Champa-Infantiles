import React from 'react';
import { useApp } from '../../context/AppContext';

export const StatsModule: React.FC = () => {
  const { session, players, attendanceSessions, convocatorias } = useApp();

  const activePlayers = players
    .filter((p) => p.activo)
    .sort((a, b) => a.apellido.localeCompare(b.apellido) || a.nombre.localeCompare(b.nombre));

  const totalSessions = attendanceSessions.length;
  const totalConvs = convocatorias.length;

  const docsCompleteCount = activePlayers.filter(
    (p) => p.aptoMedico === 'PRESENTADO' && p.fichaUrba === 'PRESENTADO'
  ).length;

  return (
    <div className="space-y-5">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl font-bold text-[#08244b] tracking-tight">
          Estadísticas — {session?.divisionId}
        </h1>
        <p className="text-xs text-slate-500">
          Cruce de asistencia real, convocatorias y estado de documentación
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="bg-white border border-slate-300 rounded p-3">
          <p className="text-[10px] font-bold uppercase text-slate-500">Plantel activo</p>
          <p className="text-2xl font-bold text-[#08244b] tabular-nums mt-1">{activePlayers.length}</p>
        </div>
        <div className="bg-white border border-slate-300 rounded p-3">
          <p className="text-[10px] font-bold uppercase text-slate-500">Planillas asistencia</p>
          <p className="text-2xl font-bold text-[#08244b] tabular-nums mt-1">{totalSessions}</p>
        </div>
        <div className="bg-white border border-slate-300 rounded p-3">
          <p className="text-[10px] font-bold uppercase text-slate-500">Convocatorias</p>
          <p className="text-2xl font-bold text-[#08244b] tabular-nums mt-1">{totalConvs}</p>
        </div>
        <div className="bg-white border border-slate-300 rounded p-3">
          <p className="text-[10px] font-bold uppercase text-slate-500">Doc. completa</p>
          <p className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {activePlayers.length > 0
              ? `${Math.round((docsCompleteCount / activePlayers.length) * 100)}%`
              : '0%'}
          </p>
        </div>
      </div>

      {/* Per-player cross table */}
      <div className="bg-white border border-slate-300 rounded overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase text-[11px]">
            <tr>
              <th className="p-2.5">Jugador</th>
              <th className="p-2.5">Sede</th>
              <th className="p-2.5">Asistencia Real</th>
              <th className="p-2.5">Convocatorias (Asiste)</th>
              <th className="p-2.5">Documentación</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {activePlayers.map((p) => {
              const presentCount = attendanceSessions.filter(
                (s) => s.records[p.id] === 'PRESENTE'
              ).length;
              const rsvpYesCount = convocatorias.filter(
                (c) => c.responses[p.id]?.estado === 'ASISTE'
              ).length;
              const docOk = p.aptoMedico === 'PRESENTADO' && p.fichaUrba === 'PRESENTADO';

              return (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="p-2.5 font-bold text-slate-900">
                    {p.apellido}, {p.nombre}
                  </td>
                  <td className="p-2.5">{p.sede}</td>
                  <td className="p-2.5 tabular-nums">
                    {presentCount} / {totalSessions}
                  </td>
                  <td className="p-2.5 tabular-nums">
                    {rsvpYesCount} / {totalConvs}
                  </td>
                  <td className="p-2.5">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                        docOk
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {docOk ? 'Completa' : 'Incompleta'}
                    </span>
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
