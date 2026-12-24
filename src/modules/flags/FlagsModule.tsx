import React from 'react';
import * as XLSX from 'xlsx';
import { Download } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const ROUNDS = [
  { key: 'ronda1', label: 'Ronda 1' },
  { key: 'ronda2', label: 'Ronda 2' },
  { key: 'ronda3', label: 'Ronda 3' },
  { key: 'ronda4', label: 'Ronda 4' },
] as const;

export const FlagsModule: React.FC = () => {
  const { session, players, flagRounds, toggleFlagRound } = useApp();

  const activePlayers = players
    .filter((p) => p.activo)
    .sort((a, b) => a.apellido.localeCompare(b.apellido) || a.nombre.localeCompare(b.nombre));

  const handleExport = () => {
    const rows = activePlayers.map((p) => {
      const r = flagRounds[p.id];
      return {
        Division: session?.divisionId ?? '',
        Nombre_y_Apellido: `${p.apellido}, ${p.nombre}`,
        Ronda_1: r?.ronda1 ? 'Recibido' : 'Pendiente',
        Ronda_2: r?.ronda2 ? 'Recibido' : 'Pendiente',
        Ronda_3: r?.ronda3 ? 'Recibido' : 'Pendiente',
        Ronda_4: r?.ronda4 ? 'Recibido' : 'Pendiente',
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Banderas');
    XLSX.writeFile(wb, `Champa_${session?.divisionId}_Banderas.xlsx`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-[#08244b] tracking-tight">
            Banderas — {session?.divisionId}
          </h1>
          <p className="text-xs text-slate-500">
            Control por ronda (tocar cada celda para alternar Recibido / Pendiente)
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

      <div className="bg-white border border-slate-300 rounded overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase text-[11px]">
            <tr>
              <th className="p-2.5">Nombre y Apellido</th>
              {ROUNDS.map((r) => (
                <th key={r.key} className="p-2.5 text-center">
                  {r.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {activePlayers.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-slate-500">
                  No hay jugadores activos en esta división.
                </td>
              </tr>
            ) : (
              activePlayers.map((p) => {
                const state = flagRounds[p.id];
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="p-2.5 font-bold text-slate-900">
                      {p.apellido}, {p.nombre}
                    </td>
                    {ROUNDS.map((r) => {
                      const recibido = Boolean(state?.[r.key]);
                      return (
                        <td key={r.key} className="p-2 text-center">
                          <button
                            type="button"
                            onClick={() => toggleFlagRound(p.id, r.key)}
                            className={`px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer transition-colors ${
                              recibido
                                ? 'bg-emerald-700 text-white border-emerald-700'
                                : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                            }`}
                          >
                            {recibido ? 'Recibido' : 'Pendiente'}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
