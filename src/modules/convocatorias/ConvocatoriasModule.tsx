import React, { useState } from 'react';
import {
  Plus,
  Copy,
  Check,
  MapPin,
  Clock,
  Trash2,
  UserPlus,
  Lock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Convocatoria, ConvocatoriaTipo } from '../../types/domain';

function getThursdayCutoff(fechaHoraIso: string): Date {
  const eventDate = new Date(fechaHoraIso);
  // Find the Thursday (day 4) on or before the event date
  const day = eventDate.getDay(); // 0=Sun..6=Sat
  const diffToThursday = (day - 4 + 7) % 7;
  const thursday = new Date(eventDate);
  thursday.setDate(eventDate.getDate() - diffToThursday);
  thursday.setHours(22, 0, 0, 0);
  return thursday;
}

export const ConvocatoriasModule: React.FC = () => {
  const {
    session,
    isAdmin,
    players,
    convocatorias,
    addConvocatoria,
    updateConvocatoria,
    deleteConvocatoria,
    submitRsvp,
    showToast,
  } = useApp();

  const activePlayers = players
    .filter((p) => p.activo)
    .sort((a, b) => a.apellido.localeCompare(b.apellido) || a.nombre.localeCompare(b.nombre));

  const [selectedId, setSelectedId] = useState<string>(convocatorias[0]?.id ?? '');
  const [showCreate, setShowCreate] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Create form
  const [titulo, setTitulo] = useState('');
  const [tipo, setTipo] = useState<ConvocatoriaTipo>('PARTIDO');
  const [fechaHora, setFechaHora] = useState('2026-12-26T09:30');
  const [lugarSede, setLugarSede] = useState('Sede Pacheco (EDP)');
  const [puntoEncuentro, setPuntoEncuentro] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [infoAdicional, setInfoAdicional] = useState('');

  // Family RSVP simulation / direct confirmation
  const [rsvpPlayerId, setRsvpPlayerId] = useState('');
  const [rsvpEstado, setRsvpEstado] = useState<'ASISTE' | 'NO_ASISTE'>('ASISTE');

  // Late addition
  const [latePlayerId, setLatePlayerId] = useState('');

  const selected = convocatorias.find((c) => c.id === selectedId) ?? convocatorias[0] ?? null;

  const isClosed = selected ? new Date() > getThursdayCutoff(selected.fechaHora) : false;

  const handleGenerateRecurring = () => {
    if (!session) return;
    const now = new Date();
    const getNextDay = (targetDay: number) => {
      const d = new Date(now);
      const diff = (targetDay - d.getDay() + 7) % 7 || 7;
      d.setDate(d.getDate() + diff);
      return d.toISOString().slice(0, 10);
    };
    const lunes = getNextDay(1);
    const miercoles = getNextDay(3);
    addConvocatoria({
      divisionId: session.divisionId,
      titulo: `Entrenamiento Lunes (${lunes})`,
      tipo: 'ENTRENAMIENTO',
      fechaHora: `${lunes}T18:00`,
      lugarSede: 'Sede KDT / EDP',
      puntoEncuentro: 'Cancha asignada',
      googleMapsUrl: '',
      infoAdicional: 'Entrenamiento recurrente',
      esRecurrente: true,
      createdBy: session.actorName,
    });
    addConvocatoria({
      divisionId: session.divisionId,
      titulo: `Entrenamiento Miércoles (${miercoles})`,
      tipo: 'ENTRENAMIENTO',
      fechaHora: `${miercoles}T18:00`,
      lugarSede: 'Sede KDT / EDP',
      puntoEncuentro: 'Cancha asignada',
      googleMapsUrl: '',
      infoAdicional: 'Entrenamiento recurrente',
      esRecurrente: true,
      createdBy: session.actorName,
    });
    showToast('Entrenamientos de Lunes y Miércoles pre-armados');
  };

  const handleCopyNoRespondidos = (c: Convocatoria) => {
    const pendientes = activePlayers.filter((p) => !c.responses[p.id]);
    const link = `${window.location.origin}/?conv=${c.id}`;
    const text = [
      `*CLUB CHAMPAGNAT — ${c.divisionId}*`,
      `Pendientes de confirmar para *${c.titulo}*:`,
      '',
      ...(pendientes.length > 0
        ? pendientes.map((p) => `- ${p.apellido}, ${p.nombre}`)
        : ['Todos respondieron.']),
      '',
      `Confirmar acá: ${link}`,
    ].join('\n');
    navigator.clipboard.writeText(text);
    showToast(`Copiado reporte de ${pendientes.length} no respondidos`);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !titulo.trim()) return;
    const created = addConvocatoria({
      divisionId: session.divisionId,
      titulo: titulo.trim(),
      tipo,
      fechaHora,
      lugarSede: lugarSede.trim(),
      puntoEncuentro: puntoEncuentro.trim(),
      googleMapsUrl: googleMapsUrl.trim(),
      infoAdicional: infoAdicional.trim(),
      createdBy: session.actorName,
    });
    setSelectedId(created.id);
    setTitulo('');
    setPuntoEncuentro('');
    setGoogleMapsUrl('');
    setInfoAdicional('');
    setShowCreate(false);
  };

  const handleCopyWhatsApp = (c: Convocatoria) => {
    const fechaStr = new Date(c.fechaHora).toLocaleString('es-AR', {
      weekday: 'long',
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    const link = `${window.location.origin}/?conv=${c.id}`;
    const text = [
      `*CLUB CHAMPAGNAT — ${c.divisionId}*`,
      `*${c.titulo}* (${c.tipo})`,
      `Fecha y hora: ${fechaStr}`,
      `Lugar: ${c.lugarSede}`,
      c.puntoEncuentro ? `Punto de encuentro: ${c.puntoEncuentro}` : '',
      c.googleMapsUrl ? `Maps: ${c.googleMapsUrl}` : '',
      c.infoAdicional ? `Info: ${c.infoAdicional}` : '',
      '',
      `Confirmar asistencia (cierra jueves 22:00 hs):`,
      link,
    ]
      .filter(Boolean)
      .join('\n');

    navigator.clipboard.writeText(text);
    setCopiedId(c.id);
    showToast('Texto para WhatsApp copiado');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleFamilyRsvp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !rsvpPlayerId || isClosed) return;
    const p = activePlayers.find((x) => x.id === rsvpPlayerId);
    if (!p) return;
    submitRsvp(selected.id, p.id, rsvpEstado, `Familia (${p.apellido}, ${p.nombre})`, false);
    showToast(`Confirmación registrada: ${p.apellido}, ${p.nombre} — ${rsvpEstado === 'ASISTE' ? 'Asiste' : 'No asiste'}`);
    setRsvpPlayerId('');
  };

  const handleLateAddition = () => {
    if (!selected || !latePlayerId || !session) return;
    const p = activePlayers.find((x) => x.id === latePlayerId);
    if (!p) return;
    submitRsvp(selected.id, p.id, 'ASISTE', `${session.actorName} (Carga tardía)`, true);
    showToast(`Carga tardía agregada: ${p.apellido}, ${p.nombre}`);
    setLatePlayerId('');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-[#08244b] tracking-tight">
            Convocatorias — {session?.divisionId}
          </h1>
          <p className="text-xs text-slate-500">
            Cierre automático los jueves a las 22:00 hs (hora local)
          </p>
        </div>
        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleGenerateRecurring}
              className="h-9 px-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded cursor-pointer"
            >
              Pre-armar Lunes y Miércoles
            </button>
            <button
              type="button"
              onClick={() => setShowCreate((v) => !v)}
              className="h-9 px-3 bg-[#08244b] hover:bg-[#0f366e] text-white text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Nueva convocatoria
            </button>
          </div>
        )}
      </div>

      {/* Create Form (Admin) */}
      {isAdmin && showCreate && (
        <form onSubmit={handleCreate} className="bg-white border border-[#08244b] rounded p-4 space-y-3 text-xs">
          <h2 className="text-sm font-bold text-[#08244b]">Crear convocatoria</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-600 mb-1">Título *</label>
              <input
                type="text"
                required
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ej: Encuentro URBA vs CUBA"
                className="w-full h-9 px-2.5 border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Tipo</label>
              <select
                value={tipo}
                onChange={(e) => setTipo(e.target.value as ConvocatoriaTipo)}
                className="w-full h-9 px-2.5 border border-slate-300 rounded bg-white"
              >
                <option value="PARTIDO">Partido</option>
                <option value="EVENTO">Evento</option>
                <option value="ENTRENAMIENTO">Entrenamiento</option>
                <option value="OTRO">Otro</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Fecha y horario *</label>
              <input
                type="datetime-local"
                required
                value={fechaHora}
                onChange={(e) => setFechaHora(e.target.value)}
                className="w-full h-9 px-2.5 border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Lugar o sede *</label>
              <input
                type="text"
                required
                value={lugarSede}
                onChange={(e) => setLugarSede(e.target.value)}
                className="w-full h-9 px-2.5 border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Punto de encuentro</label>
              <input
                type="text"
                value={puntoEncuentro}
                onChange={(e) => setPuntoEncuentro(e.target.value)}
                placeholder="Ej: Cancha 2"
                className="w-full h-9 px-2.5 border border-slate-300 rounded"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Enlace Google Maps</label>
              <input
                type="url"
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                placeholder="https://maps.google.com/..."
                className="w-full h-9 px-2.5 border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Información adicional</label>
              <input
                type="text"
                value={infoAdicional}
                onChange={(e) => setInfoAdicional(e.target.value)}
                placeholder="Protector bucal, camiseta..."
                className="w-full h-9 px-2.5 border border-slate-300 rounded"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-3 py-1.5 border border-slate-300 rounded cursor-pointer"
            >
              Cancelar
            </button>
            <button type="submit" className="px-4 py-1.5 bg-[#08244b] text-white font-semibold rounded cursor-pointer">
              Publicar
            </button>
          </div>
        </form>
      )}

      {/* Convocatoria selector tabs */}
      {convocatorias.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {convocatorias.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedId(c.id)}
              className={`px-3 py-1.5 rounded border text-xs font-semibold cursor-pointer shrink-0 ${
                selected?.id === c.id
                  ? 'bg-[#08244b] text-white border-[#08244b]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              } ${c.suspendida ? 'opacity-60 line-through' : ''}`}
            >
              {c.titulo}
            </button>
          ))}
        </div>
      )}

      {selected ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left: Details + Family RSVP + Late additions */}
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white border border-slate-300 rounded p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 text-slate-700">
                    {selected.tipo}
                  </span>
                  <h2 className="text-base font-bold text-[#08244b] mt-1">{selected.titulo}</h2>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => deleteConvocatoria(selected.id)}
                    title="Eliminar convocatoria"
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="text-xs text-slate-700 space-y-1.5">
                <p className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span className="tabular-nums">
                    {new Date(selected.fechaHora).toLocaleString('es-AR', {
                      weekday: 'short',
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    {selected.lugarSede}
                    {selected.puntoEncuentro ? ` · ${selected.puntoEncuentro}` : ''}
                  </span>
                </p>
                {selected.infoAdicional && (
                  <p className="p-2 bg-slate-50 border border-slate-200 rounded text-slate-600">
                    {selected.infoAdicional}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleCopyWhatsApp(selected)}
                className="w-full h-9 bg-[#08244b] hover:bg-[#0f366e] text-white text-xs font-semibold rounded flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedId === selected.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                Copiar texto para WhatsApp
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyNoRespondidos(selected)}
                  className="h-8 px-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-[11px] font-semibold rounded cursor-pointer"
                >
                  Copiar no respondidos
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() =>
                      updateConvocatoria(selected.id, { suspendida: !selected.suspendida })
                    }
                    className={`h-8 px-2 border text-[11px] font-semibold rounded cursor-pointer ${
                      selected.suspendida
                        ? 'bg-amber-50 border-amber-300 text-amber-800'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {selected.suspendida ? 'Reactivar fecha' : 'Suspender fecha'}
                  </button>
                )}
              </div>
            </div>

            {/* Family RSVP Flow */}
            <div className="bg-white border border-slate-300 rounded p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#08244b]">
                Confirmación familiar
              </h3>

              {isClosed ? (
                <div className="p-3 bg-red-50 border border-red-200 rounded text-xs font-semibold text-red-800 flex items-center gap-2">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Confirmaciones cerradas, ya no se puede responder</span>
                </div>
              ) : (
                <form onSubmit={handleFamilyRsvp} className="space-y-2.5 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Jugador (Apellido y Nombre completos)
                    </label>
                    <select
                      required
                      value={rsvpPlayerId}
                      onChange={(e) => setRsvpPlayerId(e.target.value)}
                      className="w-full h-9 px-2 bg-white border border-slate-300 rounded"
                    >
                      <option value="">Seleccionar jugador...</option>
                      {activePlayers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.apellido}, {p.nombre} ({p.sede})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRsvpEstado('ASISTE')}
                      className={`h-9 rounded border font-semibold cursor-pointer ${
                        rsvpEstado === 'ASISTE'
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      Asiste
                    </button>
                    <button
                      type="button"
                      onClick={() => setRsvpEstado('NO_ASISTE')}
                      className={`h-9 rounded border font-semibold cursor-pointer ${
                        rsvpEstado === 'NO_ASISTE'
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      No asiste
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={!rsvpPlayerId}
                    className="w-full h-9 bg-[#f4ad18] hover:bg-[#d9960b] disabled:opacity-40 text-[#08244b] font-bold rounded cursor-pointer"
                  >
                    Confirmar respuesta
                  </button>
                </form>
              )}

              {/* Late additions when closed */}
              {isClosed && (
                <div className="pt-3 border-t border-slate-200 space-y-2 text-xs">
                  <p className="font-bold text-slate-700 flex items-center gap-1.5">
                    <UserPlus className="w-3.5 h-3.5 text-[#08244b]" />
                    Incorporación tardía (Entrenador / Admin)
                  </p>
                  <div className="flex gap-2">
                    <select
                      value={latePlayerId}
                      onChange={(e) => setLatePlayerId(e.target.value)}
                      className="flex-1 h-8 px-2 bg-white border border-slate-300 rounded"
                    >
                      <option value="">Elegir jugador...</option>
                      {activePlayers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.apellido}, {p.nombre}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!latePlayerId}
                      onClick={handleLateAddition}
                      className="px-3 h-8 bg-[#08244b] disabled:opacity-40 text-white font-semibold rounded cursor-pointer"
                    >
                      Agregar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: 3-state tracking */}
          <div className="lg:col-span-2 bg-white border border-slate-300 rounded overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#08244b]">Seguimiento de respuestas</h3>
              <div className="flex items-center gap-3 text-xs tabular-nums">
                <span className="text-emerald-700 font-bold">
                  Asisten: {activePlayers.filter((p) => selected.responses[p.id]?.estado === 'ASISTE').length}
                </span>
                <span className="text-slate-600 font-bold">
                  No asisten: {activePlayers.filter((p) => selected.responses[p.id]?.estado === 'NO_ASISTE').length}
                </span>
                <span className="text-amber-700 font-bold">
                  Pendientes: {activePlayers.filter((p) => !selected.responses[p.id]).length}
                </span>
              </div>
            </div>

            <div className="divide-y divide-slate-200 max-h-[520px] overflow-y-auto">
              {activePlayers.map((p) => {
                const resp = selected.responses[p.id];
                return (
                  <div key={p.id} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-bold text-slate-900">
                        {p.apellido}, {p.nombre}
                      </span>
                      <span className="ml-2 text-[11px] text-slate-500">
                        {p.sede} · Cat. {p.equipoCategoria}
                      </span>
                      {resp?.isLateAddition && (
                        <span className="ml-2 px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded text-[10px] font-bold">
                          Carga tardía
                        </span>
                      )}
                    </div>
                    <div>
                      {resp?.estado === 'ASISTE' ? (
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                          Confirmado que asiste
                        </span>
                      ) : resp?.estado === 'NO_ASISTE' ? (
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300 font-semibold">
                          Confirmado que no asiste
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                          Pendiente de respuesta
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-300 rounded p-8 text-center text-xs text-slate-500">
          No hay convocatorias en esta división.
        </div>
      )}
    </div>
  );
};
