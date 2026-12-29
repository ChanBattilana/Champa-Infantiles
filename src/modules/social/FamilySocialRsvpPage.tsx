import React, { useState, useEffect } from 'react';
import { ChampaShield } from '../../components/ChampaShield';
import { useApp } from '../../context/AppContext';
import { Calendar, MapPin, CheckCircle2 } from 'lucide-react';
import type { Player, SocialEvent } from '../../types/domain';

interface FamilySocialRsvpPageProps {
  socialId: string;
}

export const FamilySocialRsvpPage: React.FC<FamilySocialRsvpPageProps> = ({ socialId }) => {
  const { allSocialEvents, allPlayers, submitSocialRsvp, remoteReady } = useApp();

  const [fetchedEv, setFetchedEv] = useState<SocialEvent | null>(null);
  const [fetchedPlayers, setFetchedPlayers] = useState<Player[] | null>(null);
  const [fetching, setFetching] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setFetching(true);
      setFetchError(null);
      try {
        const [eRes, pRes] = await Promise.all([
          fetch('/api/store?key=socialEvents', { cache: 'no-store' }),
          fetch('/api/store?key=players', { cache: 'no-store' }),
        ]);
        if (!eRes.ok || !pRes.ok) {
          throw new Error(`Error API (${eRes.status}/${pRes.status})`);
        }
        const eData = (await eRes.json()) as { value?: SocialEvent[] };
        const pData = (await pRes.json()) as { value?: Player[] };
        if (!active) return;
        const found = Array.isArray(eData.value)
          ? eData.value.find((e) => e.id === socialId) ?? null
          : null;
        setFetchedEv(found);
        if (Array.isArray(pData.value)) setFetchedPlayers(pData.value);
      } catch (err) {
        if (!active) return;
        setFetchError(err instanceof Error ? err.message : 'Error de red al consultar la base de datos.');
      } finally {
        if (active) setFetching(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [socialId]);

  const ev = fetchedEv ?? allSocialEvents.find((e) => e.id === socialId) ?? null;
  const playersSource = fetchedPlayers ?? allPlayers;

  const divisionPlayers = ev
    ? playersSource
        .filter((p) => p.divisionId === ev.divisionId && p.activo)
        .sort((a, b) => a.apellido.localeCompare(b.apellido) || a.nombre.localeCompare(b.nombre))
    : [];

  const [playerId, setPlayerId] = useState('');
  const [participa, setParticipa] = useState(true);
  const [adultos, setAdultos] = useState(2);
  const [menores, setMenores] = useState(1);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [doneName, setDoneName] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ev || !playerId || saving) return;
    const p = divisionPlayers.find((x) => x.id === playerId);
    if (!p) return;
    const familiaLabel = `${p.apellido}, ${p.nombre}`;
    setSaving(true);
    setSubmitError(null);
    const ok = await submitSocialRsvp(ev.id, {
      id: p.id,
      familia: familiaLabel,
      participa,
      adultos: participa ? adultos : 0,
      menores: participa ? menores : 0,
      pagado: false,
    });
    setSaving(false);
    if (!ok) {
      setSubmitError('No se pudo guardar en el servidor. Verificá tu conexión e intentá nuevamente.');
      return;
    }
    setDoneName(familiaLabel);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-300 rounded-md overflow-hidden">
        <div className="bg-[#08244b] text-white px-5 py-4 border-b-4 border-[#f4ad18] flex items-center gap-3">
          <ChampaShield className="w-11 h-11 shrink-0" />
          <div>
            <p className="text-[11px] uppercase tracking-widest text-[#f4ad18] font-semibold">
              Club Champagnat {ev ? `— ${ev.divisionId}` : ''}
            </p>
            <h1 className="text-base font-bold leading-tight">Confirmación Evento Social</h1>
          </div>
        </div>

        {(fetching || !remoteReady) && !ev ? (
          <div className="p-6 text-center text-xs text-slate-600">Cargando evento...</div>
        ) : fetchError && !ev ? (
          <div className="p-6 text-center space-y-2 text-xs text-red-700">
            <p className="font-bold text-sm">Error al cargar el evento</p>
            <p>{fetchError}</p>
          </div>
        ) : !ev ? (
          <div className="p-6 text-center space-y-2 text-xs text-slate-600">
            <p className="font-bold text-slate-800 text-sm">Evento social no encontrado</p>
            <p>
              No se encontró un evento social con este enlace en el servidor. Verificá que el link sea correcto.
            </p>
          </div>
        ) : doneName ? (
          <div className="p-6 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-700 mx-auto" />
            <p className="text-sm font-bold text-emerald-900">Confirmación registrada</p>
            <p className="text-xs text-slate-600">
              <strong>{doneName}</strong>:{' '}
              {participa ? `Participa (${adultos} adultos, ${menores} menores)` : 'No participa'}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-3 text-xs">
            <div className="border-b border-slate-200 pb-3 space-y-1">
              <h2 className="text-base font-bold text-[#08244b]">{ev.titulo}</h2>
              <p className="text-slate-600 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> {ev.fecha}
              </p>
              <p className="text-slate-600 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" /> {ev.lugar}
              </p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Jugador (Apellido, Nombre) *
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
                onClick={() => setParticipa(true)}
                className={`h-10 rounded border font-bold cursor-pointer ${
                  participa
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                Participa
              </button>
              <button
                type="button"
                onClick={() => setParticipa(false)}
                className={`h-10 rounded border font-bold cursor-pointer ${
                  !participa
                    ? 'bg-slate-800 text-white border-slate-800'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                No participa
              </button>
            </div>

            {participa && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Adultos</label>
                  <input
                    type="number"
                    min={0}
                    value={adultos}
                    onChange={(e) => setAdultos(Number(e.target.value))}
                    className="w-full h-10 px-2.5 border border-slate-300 rounded text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Menores</label>
                  <input
                    type="number"
                    min={0}
                    value={menores}
                    onChange={(e) => setMenores(Number(e.target.value))}
                    className="w-full h-10 px-2.5 border border-slate-300 rounded text-sm"
                  />
                </div>
              </div>
            )}

            {submitError && (
              <p className="p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={!playerId || saving}
              className="w-full h-11 bg-[#f4ad18] hover:bg-[#d9960b] disabled:opacity-40 text-[#08244b] font-bold text-sm rounded cursor-pointer"
            >
              {saving ? 'Guardando...' : 'Confirmar'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
