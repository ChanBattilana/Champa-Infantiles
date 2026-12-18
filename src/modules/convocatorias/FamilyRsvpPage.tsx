import React, { useState } from 'react';
import { ChampaShield } from '../../components/ChampaShield';
import { useApp } from '../../context/AppContext';
import { Clock, MapPin, Lock, CheckCircle2 } from 'lucide-react';
import { storageAdapter } from '../../repositories/storageAdapter';
import type { Convocatoria, Player } from '../../types/domain';

interface FamilyRsvpPageProps {
  convId: string;
}

function getThursdayCutoff(fechaHoraIso: string): Date {
  const eventDate = new Date(fechaHoraIso);
  const day = eventDate.getDay();
  const diffToThursday = (day - 4 + 7) % 7;
  const thursday = new Date(eventDate);
  thursday.setDate(eventDate.getDate() - diffToThursday);
  thursday.setHours(22, 0, 0, 0);
  return thursday;
}

export const FamilyRsvpPage: React.FC<FamilyRsvpPageProps> = ({ convId }) => {
  const { submitRsvp } = useApp();

  // Read directly from storage so it works for any division without login
  const allConvs = storageAdapter.get<Convocatoria[]>('convocatorias', []);
  const allPlayers = storageAdapter.get<Player[]>('players', []);

  const conv = allConvs.find((c) => c.id === convId) ?? null;
  const divisionPlayers = conv
    ? allPlayers
        .filter((p) => p.divisionId === conv.divisionId && p.activo)
        .sort((a, b) => a.apellido.localeCompare(b.apellido) || a.nombre.localeCompare(b.nombre))
    : [];

  const [playerId, setPlayerId] = useState('');
  const [estado, setEstado] = useState<'ASISTE' | 'NO_ASISTE'>('ASISTE');
  const [confirmedPlayer, setConfirmedPlayer] = useState<{ name: string; estado: 'ASISTE' | 'NO_ASISTE' } | null>(null);

  const isClosed = conv ? new Date() > getThursdayCutoff(conv.fechaHora) : false;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!conv || !playerId || isClosed) return;
    const p = divisionPlayers.find((x) => x.id === playerId);
    if (!p) return;
    submitRsvp(conv.id, p.id, estado, `Familia (${p.apellido}, ${p.nombre})`, false);
    setConfirmedPlayer({ name: `${p.apellido}, ${p.nombre}`, estado });
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-300 rounded-md overflow-hidden">
        <div className="bg-[#08244b] text-white px-5 py-4 border-b-4 border-[#f4ad18] flex items-center gap-3">
          <ChampaShield className="w-11 h-11 shrink-0" />
          <div>
            <p className="text-[11px] uppercase tracking-widest text-[#f4ad18] font-semibold">
              Club Champagnat {conv ? `— ${conv.divisionId}` : ''}
            </p>
            <h1 className="text-base font-bold leading-tight">Confirmación de Asistencia</h1>
          </div>
        </div>

        {!conv ? (
          <div className="p-6 text-center space-y-2 text-xs text-slate-600">
            <p className="font-bold text-slate-800 text-sm">Convocatoria no encontrada</p>
            <p>
              Esta convocatoria aún no está sincronizada en este dispositivo. Cuando conectemos la base de datos en Vercel, cualquier familia podrá confirmar desde cualquier celular.
            </p>
          </div>
        ) : (
          <div className="p-5 space-y-4">
            <div className="space-y-1.5 border-b border-slate-200 pb-3">
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 text-slate-700">
                {conv.tipo}
              </span>
              <h2 className="text-base font-bold text-[#08244b]">{conv.titulo}</h2>
              <p className="text-xs text-slate-700 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span className="tabular-nums">
                  {new Date(conv.fechaHora).toLocaleString('es-AR', {
                    weekday: 'long',
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </p>
              <p className="text-xs text-slate-700 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  {conv.lugarSede}
                  {conv.puntoEncuentro ? ` · ${conv.puntoEncuentro}` : ''}
                </span>
              </p>
              {conv.googleMapsUrl && (
                <a
                  href={conv.googleMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block text-xs font-semibold text-[#08244b] underline"
                >
                  Ver ubicación en Google Maps
                </a>
              )}
              {conv.infoAdicional && (
                <p className="p-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-600 mt-1">
                  {conv.infoAdicional}
                </p>
              )}
            </div>

            {isClosed ? (
              <div className="p-3 bg-red-50 border border-red-200 rounded text-xs font-semibold text-red-800 flex items-center gap-2">
                <Lock className="w-4 h-4 shrink-0" />
                <span>Confirmaciones cerradas, ya no se puede responder</span>
              </div>
            ) : confirmedPlayer ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded text-center space-y-2">
                <CheckCircle2 className="w-7 h-7 text-emerald-700 mx-auto" />
                <p className="text-sm font-bold text-emerald-900">Respuesta registrada</p>
                <p className="text-xs text-emerald-800">
                  <strong>{confirmedPlayer.name}</strong>:{' '}
                  {confirmedPlayer.estado === 'ASISTE' ? 'Asiste' : 'No asiste'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedPlayer(null);
                    setPlayerId('');
                  }}
                  className="text-xs font-semibold text-[#08244b] underline cursor-pointer pt-1"
                >
                  Confirmar otro jugador (hermanos)
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Jugador (Apellido y Nombre completos)
                  </label>
                  <select
                    required
                    value={playerId}
                    onChange={(e) => setPlayerId(e.target.value)}
                    className="w-full h-10 px-2.5 bg-white border border-slate-300 rounded text-sm"
                  >
                    <option value="">Seleccionar jugador...</option>
                    {divisionPlayers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.apellido}, {p.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEstado('ASISTE')}
                    className={`h-11 rounded border font-bold text-sm cursor-pointer ${
                      estado === 'ASISTE'
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    Asiste
                  </button>
                  <button
                    type="button"
                    onClick={() => setEstado('NO_ASISTE')}
                    className={`h-11 rounded border font-bold text-sm cursor-pointer ${
                      estado === 'NO_ASISTE'
                        ? 'bg-slate-800 text-white border-slate-800'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    No asiste
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={!playerId}
                  className="w-full h-11 bg-[#f4ad18] hover:bg-[#d9960b] disabled:opacity-40 text-[#08244b] font-bold text-sm rounded cursor-pointer"
                >
                  Confirmar
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
