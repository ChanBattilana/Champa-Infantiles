import React, { useState, useMemo } from 'react';
import { Shuffle, Save, AlertTriangle, UserPlus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { EquipoCategoria, TeamFormationTeam } from '../../types/domain';

export const TeamsModule: React.FC = () => {
  const { session, players, convocatorias, teamFormations, updatePlayer, saveTeamFormation } =
    useApp();

  const activePlayers = useMemo(
    () =>
      players
        .filter((p) => p.activo)
        .sort((a, b) => a.apellido.localeCompare(b.apellido) || a.nombre.localeCompare(b.nombre)),
    [players]
  );

  // Latest non-suspended convocatoria for confirmed players
  const latestConv = convocatorias.find((c) => !c.suspendida) ?? null;
  const confirmedPlayers = useMemo(() => {
    if (!latestConv) return activePlayers;
    const confirmedIds = new Set(
      Object.values(latestConv.responses)
        .filter((r) => r.estado === 'ASISTE')
        .map((r) => r.playerId)
    );
    return confirmedIds.size > 0
      ? activePlayers.filter((p) => confirmedIds.has(p.id))
      : activePlayers;
  }, [activePlayers, latestConv]);

  const [teamCount, setTeamCount] = useState(2);
  const [maxPerTeam, setMaxPerTeam] = useState(12);
  const [modalidad, setModalidad] = useState<'BASE_3_POR_CAT' | 'CAT1_2_JUNTAS_CAT3_SEP'>(
    'BASE_3_POR_CAT'
  );
  const [generatedTeams, setGeneratedTeams] = useState<TeamFormationTeam[]>([]);
  const [lateAddPlayerId, setLateAddPlayerId] = useState('');

  const handleAutoBuild = () => {
    const teams: TeamFormationTeam[] = Array.from({ length: teamCount }, (_, i) => ({
      nombre: `Equipo ${i + 1}`,
      playerIds: [],
    }));

    if (modalidad === 'BASE_3_POR_CAT') {
      const byCat: Record<EquipoCategoria, typeof confirmedPlayers> = {
        1: confirmedPlayers.filter((p) => p.equipoCategoria === 1),
        2: confirmedPlayers.filter((p) => p.equipoCategoria === 2),
        3: confirmedPlayers.filter((p) => p.equipoCategoria === 3),
      };
      // 3 or more per category as base, then remaining up to maxPerTeam
      ([1, 2, 3] as EquipoCategoria[]).forEach((cat) => {
        byCat[cat].forEach((p, idx) => {
          const targetIdx = idx % teamCount;
          if (teams[targetIdx].playerIds.length < maxPerTeam) {
            teams[targetIdx].playerIds.push(p.id);
          }
        });
      });
    } else {
      // Cat 1 + Cat 2 together, Cat 3 separate
      const cat12 = confirmedPlayers.filter(
        (p) => p.equipoCategoria === 1 || p.equipoCategoria === 2
      );
      const cat3 = confirmedPlayers.filter((p) => p.equipoCategoria === 3);
      if (teamCount === 1) {
        teams[0].playerIds = confirmedPlayers.slice(0, maxPerTeam).map((p) => p.id);
      } else {
        const mainCount = Math.max(1, teamCount - 1);
        cat12.forEach((p, idx) => {
          const targetIdx = idx % mainCount;
          if (teams[targetIdx].playerIds.length < maxPerTeam) {
            teams[targetIdx].playerIds.push(p.id);
          }
        });
        teams[teamCount - 1].nombre = `Equipo ${teamCount} (Cat. 3 Formativa)`;
        cat3.forEach((p) => {
          if (teams[teamCount - 1].playerIds.length < maxPerTeam) {
            teams[teamCount - 1].playerIds.push(p.id);
          }
        });
      }
    }

    setGeneratedTeams(teams);
  };

  const movePlayer = (playerId: string, targetTeamIdx: number) => {
    setGeneratedTeams((prev) =>
      prev.map((t, idx) => ({
        ...t,
        playerIds:
          idx === targetTeamIdx
            ? t.playerIds.includes(playerId)
              ? t.playerIds
              : [...t.playerIds, playerId]
            : t.playerIds.filter((id) => id !== playerId),
      }))
    );
  };

  const handleLateAdd = () => {
    if (!lateAddPlayerId || generatedTeams.length === 0) return;
    movePlayer(lateAddPlayerId, 0);
    setLateAddPlayerId('');
  };

  // Rotation check against last saved formation
  const rotationWarnings = useMemo(() => {
    if (generatedTeams.length === 0 || teamFormations.length === 0) return [];
    const last = teamFormations[0];
    const lastPairs = new Set<string>();
    for (const t of last.equipos) {
      for (let i = 0; i < t.playerIds.length; i++) {
        for (let j = i + 1; j < t.playerIds.length; j++) {
          const pair = [t.playerIds[i], t.playerIds[j]].sort().join('|');
          lastPairs.add(pair);
        }
      }
    }
    const warnings: string[] = [];
    for (const t of generatedTeams) {
      let repeats = 0;
      for (let i = 0; i < t.playerIds.length; i++) {
        for (let j = i + 1; j < t.playerIds.length; j++) {
          const pair = [t.playerIds[i], t.playerIds[j]].sort().join('|');
          if (lastPairs.has(pair)) repeats++;
        }
      }
      if (repeats > 0) {
        warnings.push(`${t.nombre}: ${repeats} pares repetidos respecto a la última formación`);
      }
    }
    return warnings;
  }, [generatedTeams, teamFormations]);

  const assignedIds = new Set(generatedTeams.flatMap((t) => t.playerIds));
  const unassignedPlayers = activePlayers.filter((p) => !assignedIds.has(p.id));

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl font-bold text-[#08244b] tracking-tight">
          Equipos — {session?.divisionId}
        </h1>
        <p className="text-xs text-slate-500">
          Clasificación por categoría (Cat. 1, 2, 3) y armado automático desde confirmados
        </p>
      </div>

      {/* Armado automático */}
      <div className="bg-white border border-slate-300 rounded p-4 space-y-4">
        <div className="flex flex-wrap items-end gap-3 text-xs">
          <div>
            <label className="block font-bold uppercase text-[10px] text-slate-500 mb-1">
              Modalidad
            </label>
            <select
              value={modalidad}
              onChange={(e) => setModalidad(e.target.value as typeof modalidad)}
              className="h-9 px-2.5 border border-slate-300 rounded bg-white font-semibold"
            >
              <option value="BASE_3_POR_CAT">3+ jugadores por categoría (mín. 9)</option>
              <option value="CAT1_2_JUNTAS_CAT3_SEP">Cat. 1 + Cat. 2 juntas / Cat. 3 separada</option>
            </select>
          </div>
          <div>
            <label className="block font-bold uppercase text-[10px] text-slate-500 mb-1">
              Cantidad de equipos (1-10)
            </label>
            <select
              value={teamCount}
              onChange={(e) => setTeamCount(Number(e.target.value))}
              className="h-9 px-2.5 border border-slate-300 rounded bg-white font-semibold"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'equipo' : 'equipos'}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold uppercase text-[10px] text-slate-500 mb-1">
              Máx. jugadores/equipo (hasta 15)
            </label>
            <select
              value={maxPerTeam}
              onChange={(e) => setMaxPerTeam(Number(e.target.value))}
              className="h-9 px-2.5 border border-slate-300 rounded bg-white font-semibold"
            >
              {[9, 10, 11, 12, 13, 14, 15].map((n) => (
                <option key={n} value={n}>
                  {n} jugadores
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={handleAutoBuild}
            className="h-9 px-4 bg-[#08244b] text-white font-semibold rounded flex items-center gap-1.5 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" /> Armar equipos ({confirmedPlayers.length} disp.)
          </button>
          {generatedTeams.length > 0 && session && (
            <button
              type="button"
              onClick={() =>
                saveTeamFormation({
                  divisionId: session.divisionId,
                  fecha: new Date().toISOString().slice(0, 10),
                  modalidad,
                  equipos: generatedTeams,
                  createdBy: session.actorName,
                })
              }
              className="h-9 px-4 bg-[#f4ad18] text-[#08244b] font-bold rounded flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> Guardar formación
            </button>
          )}
        </div>

        {rotationWarnings.length > 0 && (
          <div className="p-3 bg-amber-50 border border-amber-300 rounded text-xs text-amber-900 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-700" /> Alerta de rotación
            </p>
            {rotationWarnings.map((w, i) => (
              <p key={i}>{w}</p>
            ))}
          </div>
        )}

        {generatedTeams.length > 0 && (
          <>
            <div className="flex items-center gap-2 text-xs">
              <UserPlus className="w-4 h-4 text-[#08244b]" />
              <select
                value={lateAddPlayerId}
                onChange={(e) => setLateAddPlayerId(e.target.value)}
                className="h-8 px-2 border border-slate-300 rounded bg-white"
              >
                <option value="">Alta manual tardía...</option>
                {unassignedPlayers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.apellido}, {p.nombre} (Cat. {p.equipoCategoria})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!lateAddPlayerId}
                onClick={handleLateAdd}
                className="h-8 px-3 bg-[#08244b] disabled:opacity-40 text-white font-semibold rounded cursor-pointer"
              >
                Sumar
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {generatedTeams.map((t, idx) => (
                <div key={idx} className="border border-slate-300 rounded overflow-hidden">
                  <div className="px-3 py-2 bg-[#08244b] text-white flex items-center justify-between text-xs font-bold">
                    <span>{t.nombre}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded tabular-nums ${
                        t.playerIds.length < 9
                          ? 'bg-red-600 text-white'
                          : 'bg-[#f4ad18] text-[#08244b]'
                      }`}
                    >
                      {t.playerIds.length} jug.
                    </span>
                  </div>
                  {t.playerIds.length < 9 && (
                    <p className="px-3 py-1 bg-red-50 text-red-700 text-[11px] font-semibold">
                      Mínimo recomendado: 9 jugadores
                    </p>
                  )}
                  <div className="divide-y divide-slate-200">
                    {t.playerIds.map((pid) => {
                      const p = players.find((x) => x.id === pid);
                      if (!p) return null;
                      return (
                        <div key={pid} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-900 truncate">
                            {p.apellido}, {p.nombre}{' '}
                            <span className="text-slate-400 font-normal">C{p.equipoCategoria}</span>
                          </span>
                          <select
                            value={idx}
                            onChange={(e) => movePlayer(pid, Number(e.target.value))}
                            className="h-6 px-1 border border-slate-300 rounded text-[11px] bg-white"
                          >
                            {generatedTeams.map((opt, oIdx) => (
                              <option key={oIdx} value={oIdx}>
                                {opt.nombre}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Categorías 1, 2, 3 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {([1, 2, 3] as EquipoCategoria[]).map((cat) => {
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
