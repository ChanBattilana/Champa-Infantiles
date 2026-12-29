import React, { useState } from 'react';
import {
  Home,
  Users,
  CalendarCheck,
  ClipboardCheck,
  FileCheck2,
  Flag,
  BarChart3,
  PartyPopper,
  Shield,
  LogOut,
  History,
  Menu,
  X,
  RotateCcw,
  UserCog,
  Trash2,
} from 'lucide-react';
import { ChampaShield } from './ChampaShield';
import { useApp } from '../context/AppContext';
import { DIVISIONS, type DivisionId, type ModuleId } from '../types/domain';

interface LayoutProps {
  activeModule: ModuleId;
  onSelectModule: (m: ModuleId) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: ModuleId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'inicio', label: 'Inicio', icon: Home },
  { id: 'jugadores', label: 'Jugadores', icon: Users },
  { id: 'convocatorias', label: 'Convocatorias', icon: CalendarCheck },
  { id: 'asistencia', label: 'Asistencia', icon: ClipboardCheck },
  { id: 'documentacion', label: 'Documentación', icon: FileCheck2 },
  { id: 'banderas', label: 'Banderas', icon: Flag },
  { id: 'estadisticas', label: 'Estadísticas', icon: BarChart3 },
  { id: 'eventos', label: 'Eventos sociales', icon: PartyPopper },
  { id: 'equipos', label: 'Equipos', icon: Shield },
];

export const Layout: React.FC<LayoutProps> = ({ activeModule, onSelectModule, children }) => {
  const {
    session,
    logout,
    setDivision,
    isAdmin,
    auditLog,
    coaches,
    addCoach,
    updateCoach,
    deleteCoach,
    toast,
    dismissToast,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);
  const [coachesOpen, setCoachesOpen] = useState(false);
  const [newCoachName, setNewCoachName] = useState('');

  const visibleNavItems = isAdmin ? NAV_ITEMS : NAV_ITEMS.filter((n) => n.id !== 'equipos');
  const primaryMobile = visibleNavItems.slice(0, 4);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Institutional Header */}
      <header className="sticky top-0 z-30 bg-[#08244b] text-white border-b-2 border-[#f4ad18]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <ChampaShield className="w-10 h-10 shrink-0 drop-shadow-sm" />
            <div className="leading-tight truncate">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm sm:text-base tracking-tight">Champagnat</span>
                <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#f4ad18] text-[#08244b] font-bold">
                  Infantiles
                </span>
              </div>
              <p className="text-[11px] text-slate-300 truncate">
                {session?.actorName} · {isAdmin ? 'Administrador' : 'Entrenador'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Seleccionar división"
              value={session?.divisionId ?? 'M10'}
              onChange={(e) => setDivision(e.target.value as DivisionId)}
              className="h-8 px-2 bg-[#0f366e] border border-slate-500/50 rounded text-xs font-bold text-white focus:outline-none focus:border-[#f4ad18]"
            >
              {DIVISIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setCoachesOpen(true)}
                title="Gestión de entrenadores"
                className="h-8 px-2.5 rounded border border-slate-500/50 hover:bg-[#0f366e] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <UserCog className="w-3.5 h-3.5 text-[#f4ad18]" />
                <span className="hidden sm:inline">Entrenadores</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setAuditOpen(true)}
              title="Registro de auditoría"
              className="h-8 px-2.5 rounded border border-slate-500/50 hover:bg-[#0f366e] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-[#f4ad18]" />
              <span className="hidden sm:inline">Auditoría</span>
            </button>

            <button
              type="button"
              onClick={logout}
              title="Cerrar sesión"
              className="h-8 px-2.5 rounded border border-slate-500/50 hover:bg-[#0f366e] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 max-w-7xl w-full mx-auto flex">
        {/* Desktop Sidebar Rail */}
        <aside className="hidden lg:flex flex-col w-56 shrink-0 border-r border-slate-200 bg-white py-4 px-2.5 gap-1">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectModule(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#08244b] text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#f4ad18]' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-3 sm:p-6 pb-24 lg:pb-8">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-300 grid grid-cols-5 h-16">
        {primaryMobile.map((item) => {
          const Icon = item.icon;
          const active = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectModule(item.id);
                setMobileMenuOpen(false);
              }}
              className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold ${
                active ? 'text-[#08244b] border-t-2 border-[#08244b]' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full px-1">{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold ${
            mobileMenuOpen ? 'text-[#08244b]' : 'text-slate-500'
          }`}
        >
          {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          <span>Módulos</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-20 bg-slate-900/40" onClick={() => setMobileMenuOpen(false)}>
          <div
            className="absolute bottom-16 inset-x-0 bg-white border-t border-slate-300 p-3 grid grid-cols-2 gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectModule(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded border text-xs font-semibold ${
                    active
                      ? 'bg-[#08244b] text-white border-[#08244b]'
                      : 'bg-slate-50 text-slate-800 border-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Audit Log Drawer */}
      {auditOpen && (
        <div className="fixed inset-0 z-40 bg-slate-900/40 flex justify-end" onClick={() => setAuditOpen(false)}>
          <div
            className="w-full max-w-md bg-white h-full border-l border-slate-300 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#08244b] text-white flex items-center justify-between border-b-2 border-[#f4ad18]">
              <div>
                <h2 className="text-sm font-bold">Auditoría — {session?.divisionId}</h2>
                <p className="text-[11px] text-slate-300">Registro append-only de acciones</p>
              </div>
              <button
                type="button"
                onClick={() => setAuditOpen(false)}
                className="p-1 hover:bg-[#0f366e] rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
              {auditLog.length === 0 ? (
                <p className="p-6 text-xs text-slate-500 text-center">Sin registros en esta división.</p>
              ) : (
                auditLog.map((entry) => (
                  <div key={entry.id} className="p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#08244b]">
                        {entry.accion} · {entry.entidad}
                      </span>
                      <span className="text-[10px] text-slate-400 tabular-nums">
                        {new Date(entry.timestamp).toLocaleString('es-AR')}
                      </span>
                    </div>
                    <p className="text-slate-700">{entry.resumen}</p>
                    <p className="text-[11px] text-slate-500">
                      Actor: {entry.actor} ({entry.rol})
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Coaches Management Drawer (Admin) */}
      {coachesOpen && isAdmin && (
        <div className="fixed inset-0 z-40 bg-slate-900/40 flex justify-end" onClick={() => setCoachesOpen(false)}>
          <div
            className="w-full max-w-md bg-white h-full border-l border-slate-300 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#08244b] text-white flex items-center justify-between border-b-2 border-[#f4ad18]">
              <div>
                <h2 className="text-sm font-bold">Entrenadores — {session?.divisionId}</h2>
                <p className="text-[11px] text-slate-300">Altas, bajas y permiso de cobro en Eventos Sociales</p>
              </div>
              <button
                type="button"
                onClick={() => setCoachesOpen(false)}
                className="p-1 hover:bg-[#0f366e] rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!session || !newCoachName.trim()) return;
                addCoach({
                  nombre: newCoachName.trim(),
                  divisionId: session.divisionId,
                  activo: true,
                  canMarkSocialPayment: false,
                });
                setNewCoachName('');
              }}
              className="p-3 bg-slate-50 border-b border-slate-200 flex gap-2 text-xs"
            >
              <input
                type="text"
                placeholder="Nombre del entrenador..."
                value={newCoachName}
                onChange={(e) => setNewCoachName(e.target.value)}
                className="flex-1 h-9 px-2.5 bg-white border border-slate-300 rounded"
              />
              <button type="submit" className="px-3 h-9 bg-[#08244b] text-white font-semibold rounded cursor-pointer">
                Agregar
              </button>
            </form>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
              {coaches.length === 0 ? (
                <p className="p-6 text-xs text-slate-500 text-center">Sin entrenadores registrados.</p>
              ) : (
                coaches.map((c) => (
                  <div key={c.id} className="p-3 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{c.nombre}</p>
                      <label className="flex items-center gap-1.5 text-[11px] text-slate-600 mt-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(c.canMarkSocialPayment)}
                          onChange={(e) =>
                            updateCoach(c.id, { canMarkSocialPayment: e.target.checked })
                          }
                        />
                        Puede marcar Pago/No pago en Eventos Sociales
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteCoach(c.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Undo Toast */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 bg-[#08244b] text-white px-4 py-2.5 rounded border border-[#f4ad18] flex items-center gap-3 text-xs font-medium">
          <span>{toast.text}</span>
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                dismissToast();
              }}
              className="px-2 py-1 rounded bg-[#f4ad18] text-[#08244b] font-bold flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Deshacer
            </button>
          )}
          <button type="button" onClick={dismissToast} className="text-slate-300 hover:text-white cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
