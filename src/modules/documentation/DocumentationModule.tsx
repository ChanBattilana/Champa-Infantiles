import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { DocStatus } from '../../types/domain';

export const DocumentationModule: React.FC = () => {
  const { session, isAdmin, players, settings, updatePlayer, updateSettings, showToast } = useApp();
  const [copied, setCopied] = useState(false);

  const activePlayers = players
    .filter((p) => p.activo)
    .sort((a, b) => a.apellido.localeCompare(b.apellido) || a.nombre.localeCompare(b.nombre));

  const pendingPlayers = activePlayers.filter(
    (p) => p.aptoMedico === 'PENDIENTE' || p.fichaUrba === 'PENDIENTE'
  );

  const handleCopyWhatsApp = () => {
    const lines = pendingPlayers.map((p) => {
      const missing: string[] = [];
      if (p.aptoMedico === 'PENDIENTE') missing.push('Apto médico');
      if (p.fichaUrba === 'PENDIENTE') missing.push('Ficha URBA');
      return `- ${p.apellido}, ${p.nombre}: falta ${missing.join(' y ')}`;
    });

    const body = [
      'Recordatorio - Aptos medicos URBA.',
      '',
      'Les recordamos que de no entregarse la documentación completa los chicos no podrán jugar.',
      `Fecha limite de presentacion: ${settings.docDeadline}.`,
      '',
      'Los jugadores que aun tienen documentacion pendiente son:',
      '',
      ...(lines.length > 0 ? lines : ['(Sin jugadores pendientes)']),
    ].join('\n');

    navigator.clipboard.writeText(body);
    setCopied(true);
    showToast('Recordatorio copiado para WhatsApp');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-[#08244b] tracking-tight">
            Documentación URBA — {session?.divisionId}
          </h1>
          <p className="text-xs text-slate-500">
            Ciclo {settings.cycleYear} · Apto médico y Ficha URBA
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopyWhatsApp}
          className="h-9 px-4 bg-[#08244b] hover:bg-[#0f366e] text-white text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer self-start"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          Copiar para WhatsApp
        </button>
      </div>

      {/* Deadline & Summary */}
      <div className="bg-white border border-slate-300 rounded p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-3">
          <div>
            <span className="block text-[10px] font-bold uppercase text-slate-500">
              Fecha límite ciclo {settings.cycleYear}
            </span>
            {isAdmin ? (
              <input
                type="date"
                value={settings.docDeadline}
                onChange={(e) => updateSettings({ docDeadline: e.target.value })}
                className="mt-1 h-8 px-2 border border-slate-300 rounded font-semibold tabular-nums"
              />
            ) : (
              <span className="text-sm font-bold text-[#08244b] tabular-nums">
                {settings.docDeadline}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4 tabular-nums">
          <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded">
            <span className="text-emerald-800 font-bold">
              Completos: {activePlayers.length - pendingPlayers.length}
            </span>
          </div>
          <div className="px-3 py-1.5 bg-amber-50 border border-amber-200 rounded">
            <span className="text-amber-800 font-bold">Pendientes: {pendingPlayers.length}</span>
          </div>
        </div>
      </div>

      {/* Full Division Table FIRST */}
      <div className="bg-white border border-slate-300 rounded overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase text-[11px]">
            <tr>
              <th className="p-2.5">Jugador</th>
              <th className="p-2.5">Apto Médico</th>
              <th className="p-2.5">Ficha URBA</th>
              <th className="p-2.5">Estado General</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {activePlayers.map((p) => {
              const complete = p.aptoMedico === 'PRESENTADO' && p.fichaUrba === 'PRESENTADO';
              return (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="p-2.5 font-bold text-slate-900">
                    {p.apellido}, {p.nombre}
                  </td>
                  <td className="p-2.5">
                    {isAdmin ? (
                      <select
                        value={p.aptoMedico}
                        onChange={(e) =>
                          updatePlayer(
                            p.id,
                            { aptoMedico: e.target.value as DocStatus },
                            `Apto médico -> ${e.target.value}`
                          )
                        }
                        className="h-7 px-2 border border-slate-300 rounded bg-white text-xs font-semibold"
                      >
                        <option value="PRESENTADO">Presentado</option>
                        <option value="PENDIENTE">Pendiente</option>
                      </select>
                    ) : (
                      <span
                        className={
                          p.aptoMedico === 'PRESENTADO' ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'
                        }
                      >
                        {p.aptoMedico === 'PRESENTADO' ? 'Presentado' : 'Pendiente'}
                      </span>
                    )}
                  </td>
                  <td className="p-2.5">
                    {isAdmin ? (
                      <select
                        value={p.fichaUrba}
                        onChange={(e) =>
                          updatePlayer(
                            p.id,
                            { fichaUrba: e.target.value as DocStatus },
                            `Ficha URBA -> ${e.target.value}`
                          )
                        }
                        className="h-7 px-2 border border-slate-300 rounded bg-white text-xs font-semibold"
                      >
                        <option value="PRESENTADO">Presentado</option>
                        <option value="PENDIENTE">Pendiente</option>
                      </select>
                    ) : (
                      <span
                        className={
                          p.fichaUrba === 'PRESENTADO' ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'
                        }
                      >
                        {p.fichaUrba === 'PRESENTADO' ? 'Presentado' : 'Pendiente'}
                      </span>
                    )}
                  </td>
                  <td className="p-2.5">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold border ${
                        complete
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {complete ? 'Documentación completa' : 'Documentación incompleta'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pending List BELOW */}
      {pendingPlayers.length > 0 && (
        <div className="bg-white border border-amber-300 rounded overflow-hidden">
          <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200">
            <h2 className="text-xs font-bold uppercase tracking-wider text-amber-900">
              Listado de pendientes ({pendingPlayers.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-200">
            {pendingPlayers.map((p) => {
              const missing: string[] = [];
              if (p.aptoMedico === 'PENDIENTE') missing.push('Apto médico');
              if (p.fichaUrba === 'PENDIENTE') missing.push('Ficha URBA');
              return (
                <div key={p.id} className="px-4 py-2 flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">
                    {p.apellido}, {p.nombre}
                  </span>
                  <span className="text-amber-800 font-semibold">Falta: {missing.join(' y ')}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
