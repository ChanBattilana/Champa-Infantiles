import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import type { ModuleId } from '../../types/domain';
import {
  CalendarCheck,
  FileWarning,
  Pin,
  Archive,
  Plus,
  ArrowRight,
  Users,
  CheckCircle2,
} from 'lucide-react';

interface HomeModuleProps {
  onNavigate: (m: ModuleId) => void;
}

export const HomeModule: React.FC<HomeModuleProps> = ({ onNavigate }) => {
  const { session, players, convocatorias, notices, settings, addNotice, updateNotice } = useApp();

  const activePlayers = players.filter((p) => p.activo);
  const pendingDocsCount = activePlayers.filter(
    (p) => p.aptoMedico === 'PENDIENTE' || p.fichaUrba === 'PENDIENTE'
  ).length;

  const upcomingConvs = convocatorias.slice(0, 3);
  const visibleNotices = notices
    .filter((n) => !n.archived)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));

  const [showNoticeForm, setShowNoticeForm] = useState(false);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');

  const handleAddNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeBody.trim() || !session) return;
    addNotice({
      divisionId: session.divisionId,
      titulo: noticeTitle.trim(),
      cuerpo: noticeBody.trim(),
      pinned: false,
      archived: false,
      author: session.actorName,
    });
    setNoticeTitle('');
    setNoticeBody('');
    setShowNoticeForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-[#08244b] tracking-tight">
            Tablero Operativo — {session?.divisionId}
          </h1>
          <p className="text-xs text-slate-500">
            Resumen diario de convocatorias, documentación y avisos internos
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-2.5 py-1 bg-white border border-slate-300 rounded font-medium text-slate-700 tabular-nums">
            Plantel activo: <strong>{activePlayers.length}</strong>
          </span>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Documentación - fondo amarillo suave, borde amarillo fuerte, tipografia marron, datos en naranja */}
        <div className="bg-amber-50 border-2 border-amber-400 rounded p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                Documentación {settings.cycleYear}
              </p>
              <p className="text-2xl font-extrabold text-orange-600 tabular-nums mt-1">
                {pendingDocsCount}{' '}
                <span className="text-xs font-semibold text-amber-900">pendientes</span>
              </p>
            </div>
            <FileWarning className="w-5 h-5 text-orange-600" />
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-amber-200 text-xs">
            <span className="text-amber-900 tabular-nums">
              Límite: <strong className="text-orange-700">{settings.docDeadline}</strong>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('documentacion')}
              className="text-amber-950 font-bold hover:underline flex items-center gap-1 cursor-pointer"
            >
              Ver listado <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Convocatorias */}
        <div className="bg-white border border-slate-300 rounded p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Convocatorias activas
              </p>
              <p className="text-2xl font-bold text-[#08244b] tabular-nums mt-1">
                {convocatorias.length}
              </p>
            </div>
            <CalendarCheck className="w-5 h-5 text-[#08244b]" />
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-600">Cierre jueves 22:00 hs</span>
            <button
              type="button"
              onClick={() => onNavigate('convocatorias')}
              className="text-[#08244b] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
            >
              Abrir <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Sedes */}
        <div className="bg-white border border-slate-300 rounded p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Distribución por sede (Plantel activo)
              </p>
              <div className="flex items-center gap-4 mt-1 tabular-nums">
                <span className="text-lg font-bold text-[#08244b]">
                  KDT: {activePlayers.filter((p) => p.sede === 'KDT').length} jugadores
                </span>
                <span className="text-lg font-bold text-[#08244b]">
                  EDP: {activePlayers.filter((p) => p.sede === 'EDP').length} jugadores
                </span>
              </div>
            </div>
            <Users className="w-5 h-5 text-[#08244b]" />
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-600">Asistencia diferenciada por sede</span>
            <button
              type="button"
              onClick={() => onNavigate('asistencia')}
              className="text-[#08244b] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
            >
              Tomar lista <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main 2-column grid: Upcoming Convocatorias & Internal Notices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Próximas actividades */}
        <section className="bg-white border border-slate-300 rounded">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <h2 className="text-sm font-bold text-[#08244b]">Próximas actividades y partidos</h2>
            <button
              type="button"
              onClick={() => onNavigate('convocatorias')}
              className="text-xs font-semibold text-[#08244b] hover:underline cursor-pointer"
            >
              Ver todas
            </button>
          </div>
          <div className="divide-y divide-slate-200">
            {upcomingConvs.length === 0 ? (
              <p className="p-4 text-xs text-slate-500">No hay convocatorias cargadas.</p>
            ) : (
              upcomingConvs.map((c) => {
                const yesCount = Object.values(c.responses).filter((r) => r.estado === 'ASISTE').length;
                const noCount = Object.values(c.responses).filter((r) => r.estado === 'NO_ASISTE').length;
                const pendingCount = Math.max(0, activePlayers.length - yesCount - noCount);
                return (
                  <div key={c.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300 mb-1">
                          {c.tipo}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900">{c.titulo}</h3>
                      </div>
                      <span className="text-xs font-semibold text-slate-600 tabular-nums shrink-0">
                        {new Date(c.fechaHora).toLocaleDateString('es-AR', {
                          weekday: 'short',
                          day: '2-digit',
                          month: '2-digit',
                        })}{' '}
                        {c.fechaHora.slice(11, 16)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {c.lugarSede} · {c.puntoEncuentro}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums pt-1">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {yesCount} asisten
                      </span>
                      <span className="px-2 py-0.5 rounded bg-red-50 text-red-800 border border-red-200 font-semibold">
                        {noCount} no asisten
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                        {pendingCount} pendientes
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Avisos internos */}
        <section className="bg-white border border-slate-300 rounded">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <h2 className="text-sm font-bold text-[#08244b]">Avisos internos</h2>
            <button
              type="button"
              onClick={() => setShowNoticeForm((v) => !v)}
              className="text-xs font-semibold text-[#08244b] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Nuevo aviso
            </button>
          </div>

          {showNoticeForm && (
            <form onSubmit={handleAddNotice} className="p-4 bg-slate-50 border-b border-slate-200 space-y-2.5">
              <input
                type="text"
                placeholder="Título del aviso"
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                autoFocus
                className="w-full h-9 px-3 bg-white border border-slate-300 rounded text-xs focus:outline-none focus:border-[#08244b]"
              />
              <textarea
                placeholder="Detalle para el cuerpo técnico..."
                value={noticeBody}
                onChange={(e) => setNoticeBody(e.target.value)}
                rows={2}
                className="w-full p-2.5 bg-white border border-slate-300 rounded text-xs focus:outline-none focus:border-[#08244b]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNoticeForm(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-[#08244b] text-white text-xs font-semibold rounded cursor-pointer"
                >
                  Publicar
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-slate-200">
            {visibleNotices.length === 0 ? (
              <p className="p-4 text-xs text-slate-500">Sin avisos activos.</p>
            ) : (
              visibleNotices.map((n) => (
                <div key={n.id} className={`p-4 space-y-1.5 ${n.pinned ? 'bg-amber-50/40' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {n.pinned && <Pin className="w-3.5 h-3.5 text-[#f4ad18] shrink-0" />}
                      <h3 className="text-sm font-bold text-slate-900">{n.titulo}</h3>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        title={n.pinned ? 'Desfijar' : 'Fijar'}
                        onClick={() => updateNotice(n.id, { pinned: !n.pinned })}
                        className={`p-1 rounded hover:bg-slate-200 cursor-pointer ${
                          n.pinned ? 'text-[#08244b]' : 'text-slate-400'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Archivar"
                        onClick={() => updateNotice(n.id, { archived: true })}
                        className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{n.cuerpo}</p>
                  <p className="text-[11px] text-slate-400">Por {n.author}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
