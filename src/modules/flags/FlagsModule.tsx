import React, { useState } from 'react';
import { Plus, Trash2, Flag } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { FlagRecord } from '../../types/domain';

export const FlagsModule: React.FC = () => {
  const { session, players, flags, addFlag, deleteFlag } = useApp();
  const activePlayers = players
    .filter((p) => p.activo)
    .sort((a, b) => a.apellido.localeCompare(b.apellido) || a.nombre.localeCompare(b.nombre));

  const [playerId, setPlayerId] = useState('');
  const [tipo, setTipo] = useState<FlagRecord['tipo']>('COMPANERISMO');
  const [motivo, setMotivo] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !playerId || !motivo.trim()) return;
    addFlag({
      divisionId: session.divisionId,
      fecha: new Date().toISOString().slice(0, 10),
      playerId,
      tipo,
      motivo: motivo.trim(),
      createdBy: session.actorName,
    });
    setPlayerId('');
    setMotivo('');
  };

  return (
    <div className="space-y-5">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl font-bold text-[#08244b] tracking-tight">
          Banderas y Reconocimientos — {session?.divisionId}
        </h1>
        <p className="text-xs text-slate-500">
          Registro de valores del club, compromiso y seguimiento individual
        </p>
      </div>

      <form onSubmit={handleAdd} className="bg-white border border-slate-300 rounded p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs items-end">
        <div>
          <label className="block font-semibold text-slate-600 mb-1">Jugador *</label>
          <select
            required
            value={playerId}
            onChange={(e) => setPlayerId(e.target.value)}
            className="w-full h-9 px-2 bg-white border border-slate-300 rounded"
          >
            <option value="">Seleccionar...</option>
            {activePlayers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.apellido}, {p.nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-semibold text-slate-600 mb-1">Tipo</label>
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value as FlagRecord['tipo'])}
            className="w-full h-9 px-2 bg-white border border-slate-300 rounded"
          >
            <option value="COMPANERISMO">Compañerismo</option>
            <option value="COMPROMISO">Compromiso</option>
            <option value="DESTACADO">Destacado</option>
            <option value="ATENCION">Atención / Seguimiento</option>
          </select>
        </div>

        <div>
          <label className="block font-semibold text-slate-600 mb-1">Motivo *</label>
          <input
            type="text"
            required
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Observación breve..."
            className="w-full h-9 px-2.5 border border-slate-300 rounded"
          />
        </div>

        <button
          type="submit"
          className="h-9 px-4 bg-[#08244b] text-white font-semibold rounded flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Registrar
        </button>
      </form>

      <div className="bg-white border border-slate-300 rounded divide-y divide-slate-200">
        {flags.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500">Sin registros en esta división.</p>
        ) : (
          flags.map((f) => {
            const p = players.find((x) => x.id === f.playerId);
            return (
              <div key={f.id} className="p-4 flex items-start justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Flag className="w-3.5 h-3.5 text-[#f4ad18]" />
                    <span className="font-bold text-slate-900">
                      {p ? `${p.apellido}, ${p.nombre}` : 'Jugador'}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 text-[10px] font-bold">
                      {f.tipo}
                    </span>
                    <span className="text-slate-400 tabular-nums">{f.fecha}</span>
                  </div>
                  <p className="text-slate-700">{f.motivo}</p>
                  <p className="text-[11px] text-slate-400">Por {f.createdBy}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteFlag(f.id)}
                  className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
