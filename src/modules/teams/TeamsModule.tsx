import React from 'react';
import { useApp } from '../../context/AppContext';
import type { EquipoCategoria } from '../../types/domain';

export const TeamsModule: React.FC = () => {
  const { session, players, updatePlayer } = useApp();

  const activePlayers = players
    .filter((p) => p.activo)
    .sort((a, b) => a.apellido.localeCompare(b.apellido) || a.nombre.localeCompare(b.nombre));

  const categories: EquipoCategoria[] = [1, 2, 3];

  return (
    <div className="space-y-5">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl font-bold text-[#08244b] tracking-tight">
          Equipos — {session?.divisionId}
        </h1>
        <p className="text-xs text-slate-500">
          Clasificación y reasignación rápida entre Categoría 1, Categoría 2 y Categoría 3
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {categories.map((cat) => {
          const list = activePlayers.filter((p) => p.equipoCategoria === cat);
          return (
            <div key={cat} className="bg-white border border-slate-300 rounded overflow-hidden flex flex-col">
              <div className="px-4 py-3 bg-[#08244b] text-white flex items-center justify-between border-b-2 border-[#f4ad18]">
                <h2 className="text-sm font-bold">Categoría {cat}</h2>
                <span className="text-xs font-bold bg-[#f4ad18] text-[#08244b] px-2 py-0.5 rounded tabular-nums">
                  {list.length}
                </span>
              </div>
              <div className="divide-y divide-slate-200 flex-1">
                {list.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500 text-center">Sin jugadores asignados</p>
                ) : (
                  list.map((p) => (
                    <div key={p.id} className="px-3 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">
                          {p.apellido}, {p.nombre}
                        </p>
                        <p className="text-[11px] text-slate-500">{p.sede}</p>
                      </div>
                      <select
                        aria-label={`Cambiar categoría de ${p.apellido}`}
                        value={p.equipoCategoria}
                        onChange={(e) =>
                          updatePlayer(
                            p.id,
                            { equipoCategoria: Number(e.target.value) as EquipoCategoria },
                            `Equipo -> Cat. ${e.target.value}`
                          )
                        }
                        className="h-7 px-1.5 bg-white border border-slate-300 rounded text-xs font-semibold"
                      >
                        <option value={1}>Cat. 1</option>
                        <option value={2}>Cat. 2</option>
                        <option value={3}>Cat. 3</option>
                      </select>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
