import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { Check, X, Save, History, Download } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { ActivityType, AttendanceStatus, MatchVenue, Sede } from '../../types/domain';

export const AttendanceModule: React.FC = () => {
  const { session, isAdmin, players, attendanceSessions, saveAttendanceSession } = useApp();

  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10));
  const [tipoActividad, setTipoActividad] = useState<ActivityType>('ENTRENAMIENTO');
  const [sedeEntrenamiento, setSedeEntrenamiento] = useState<Sede>('KDT');
  const [matchVenue, setMatchVenue] = useState<MatchVenue>('LOCAL');
  const [editingSessionId, setEditingSessionId] = useState<string | undefined>(undefined);
  const [records, setRecords] = useState<Record<string, AttendanceStatus>>({});

  const activePlayers = useMemo(
    () =>
      players
        .filter((p) => p.activo)
        .filter((p) => {
          if (tipoActividad === 'ENTRENAMIENTO') {
            return p.sede === sedeEntrenamiento;
          }
          return true; // PARTIDO incluye ambas sedes (KDT y EDP)
        })
        .sort((a, b) => a.apellido.localeCompare(b.apellido) || a.nombre.localeCompare(b.nombre)),
    [players, tipoActividad, sedeEntrenamiento]
  );

  const toggleStatus = (playerId: string, status: AttendanceStatus) => {
    setRecords((prev) => ({ ...prev, [playerId]: status }));
  };

  const markAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    for (const p of activePlayers) next[p.id] = 'PRESENTE';
    setRecords(next);
  };

  const handleSave = () => {
    if (!session) return;
    saveAttendanceSession({
      id: editingSessionId,
      divisionId: session.divisionId,
      fecha,
      tipoActividad,
      sedeEntrenamiento: tipoActividad === 'ENTRENAMIENTO' ? sedeEntrenamiento : undefined,
      matchVenue: tipoActividad === 'PARTIDO' ? matchVenue : undefined,
      titulo:
        tipoActividad === 'ENTRENAMIENTO'
          ? `Entrenamiento ${sedeEntrenamiento}`
          : `Partido (${matchVenue})`,
      records,
      updatedBy: session.actorName,
    });
    setEditingSessionId(undefined);
  };

  const loadSessionForEdit = (sId: string) => {
    const s = attendanceSessions.find((x) => x.id === sId);
    if (!s) return;
    setEditingSessionId(s.id);
    setFecha(s.fecha);
    setTipoActividad(s.tipoActividad);
    if (s.sedeEntrenamiento) setSedeEntrenamiento(s.sedeEntrenamiento);
    if (s.matchVenue) setMatchVenue(s.matchVenue);
    setRecords(s.records);
  };

  const presentCount = activePlayers.filter((p) => records[p.id] === 'PRESENTE').length;
  const absentCount = activePlayers.filter((p) => records[p.id] === 'AUSENTE').length;

  const handleExport = (format: 'xlsx' | 'csv') => {
    const rows = activePlayers.map((p) => ({
      Division: session?.divisionId ?? '',
      Fecha: fecha,
      Actividad: tipoActividad,
      Sede_Filtro: tipoActividad === 'ENTRENAMIENTO' ? sedeEntrenamiento : matchVenue ?? 'AMBAS',
      Apellido: p.apellido,
      Nombre: p.nombre,
      Sede_Jugador: p.sede,
      Estado: records[p.id] ?? 'SIN_MARCAR',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Asistencia');
    XLSX.writeFile(wb, `Champa_${session?.divisionId}_Asistencia_${fecha}.${format}`);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-[#08244b] tracking-tight">
            Asistencia Real — {session?.divisionId}
          </h1>
          <p className="text-xs text-slate-500">
            Entrenamiento filtra por sede (KDT o EDP). Partido incluye ambas sedes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="h-9 px-3 bg-white border border-slate-300 hover:bg-slate-50 text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Excel
          </button>
          <button
            type="button"
            onClick={markAllPresent}
            className="h-9 px-3 bg-white border border-slate-300 hover:bg-slate-50 text-xs font-semibold rounded cursor-pointer"
          >
            Marcar todos presentes
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="h-9 px-4 bg-[#08244b] hover:bg-[#0f366e] text-white text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {editingSessionId ? 'Guardar corrección' : 'Guardar asistencia'}
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white border border-slate-300 rounded p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
        <div>
          <label className="block font-bold uppercase text-[10px] text-slate-500 mb-1">Fecha</label>
          <input
            type="date"
            value={fecha}
            onChange={(e) => {
              setFecha(e.target.value);
              setEditingSessionId(undefined);
            }}
            className="w-full h-9 px-2.5 border border-slate-300 rounded"
          />
        </div>

        <div>
          <label className="block font-bold uppercase text-[10px] text-slate-500 mb-1">Actividad</label>
          <select
            value={tipoActividad}
            onChange={(e) => {
              setTipoActividad(e.target.value as ActivityType);
              setEditingSessionId(undefined);
            }}
            className="w-full h-9 px-2.5 border border-slate-300 rounded bg-white font-semibold"
          >
            <option value="ENTRENAMIENTO">Entrenamiento</option>
            <option value="PARTIDO">Partido</option>
          </select>
        </div>

        {tipoActividad === 'ENTRENAMIENTO' ? (
          <div>
            <label className="block font-bold uppercase text-[10px] text-slate-500 mb-1">
              Sede (Filtro estricto)
            </label>
            <select
              value={sedeEntrenamiento}
              onChange={(e) => setSedeEntrenamiento(e.target.value as Sede)}
              className="w-full h-9 px-2.5 border border-slate-300 rounded bg-white font-semibold"
            >
              <option value="KDT">Solo KDT</option>
              <option value="EDP">Solo EDP</option>
            </select>
          </div>
        ) : (
          <div>
            <label className="block font-bold uppercase text-[10px] text-slate-500 mb-1">
              Condición Partido
            </label>
            <select
              value={matchVenue}
              onChange={(e) => setMatchVenue(e.target.value as MatchVenue)}
              className="w-full h-9 px-2.5 border border-slate-300 rounded bg-white font-semibold"
            >
              <option value="LOCAL">Local (KDT + EDP)</option>
              <option value="VISITANTE">Visitante (KDT + EDP)</option>
            </select>
          </div>
        )}

        <div className="flex flex-col justify-end">
          <div className="h-9 px-3 bg-slate-50 border border-slate-200 rounded flex items-center justify-between tabular-nums">
            <span className="text-emerald-700 font-bold">P: {presentCount}</span>
            <span className="text-red-700 font-bold">A: {absentCount}</span>
            <span className="text-slate-500">Total: {activePlayers.length}</span>
          </div>
        </div>
      </div>

      {/* Player list */}
      <div className="bg-white border border-slate-300 rounded divide-y divide-slate-200">
        {activePlayers.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500">
            No hay jugadores activos para este filtro.
          </p>
        ) : (
          activePlayers.map((p) => {
            const st = records[p.id];
            return (
              <div key={p.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {p.apellido}, {p.nombre}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {p.sede} · Equipo Cat. {p.equipoCategoria}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleStatus(p.id, 'PRESENTE')}
                    className={`h-9 px-3 rounded border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                      st === 'PRESENTE'
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" /> Presente
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleStatus(p.id, 'AUSENTE')}
                    className={`h-9 px-3 rounded border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                      st === 'AUSENTE'
                        ? 'bg-red-700 text-white border-red-700'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" /> Ausente
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* History */}
      <div className="bg-white border border-slate-300 rounded overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
          <History className="w-4 h-4 text-[#08244b]" />
          <h2 className="text-sm font-bold text-[#08244b]">Historial de planillas</h2>
        </div>
        <div className="divide-y divide-slate-200">
          {attendanceSessions.map((s) => {
            const pCount = Object.values(s.records).filter((v) => v === 'PRESENTE').length;
            const total = Object.keys(s.records).length;
            return (
              <div key={s.id} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-slate-900 tabular-nums">{s.fecha}</span>
                  <span className="ml-2 font-semibold text-[#08244b]">{s.titulo ?? s.tipoActividad}</span>
                  <span className="ml-2 text-slate-500">· Por {s.updatedBy}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="tabular-nums font-semibold text-slate-700">
                    {pCount}/{total} presentes
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => loadSessionForEdit(s.id)}
                      className="px-2.5 py-1 border border-slate-300 rounded hover:bg-slate-100 font-semibold cursor-pointer"
                    >
                      Corregir
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
