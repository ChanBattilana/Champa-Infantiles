import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Search,
  Plus,
  Upload,
  Download,
  Edit3,
  Archive,
  Trash2,
  X,
  RotateCcw,
  Phone,
  Copy,
  FileText,
  ArrowRightLeft,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DIVISIONS, type DivisionId, type EquipoCategoria, type Player, type Sede } from '../../types/domain';
import { PlayerImporterModal } from './PlayerImporterModal';

export const PlayersModule: React.FC = () => {
  const {
    session,
    isAdmin,
    players,
    allPlayers,
    addPlayer,
    updatePlayer,
    bulkUpdatePlayers,
    promotePlayers,
    archivePlayer,
    deletePlayerPermanently,
    deletePlayersBulk,
    showToast,
  } = useApp();

  const [search, setSearch] = useState('');
  const [sedeFilter, setSedeFilter] = useState<'TODAS' | Sede>('TODAS');
  const [showArchived, setShowArchived] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [importerOpen, setImporterOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [viewingPlayer, setViewingPlayer] = useState<Player | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [targetDivision, setTargetDivision] = useState<DivisionId>('M11');
  const [migrateOpen, setMigrateOpen] = useState(false);
  const [migrateSource, setMigrateSource] = useState<DivisionId>(session?.divisionId ?? 'M10');
  const [migrateTarget, setMigrateTarget] = useState<DivisionId>('M11');
  const [migrateIds, setMigrateIds] = useState<string[]>([]);

  const openMigrateModal = () => {
    const origin = session?.divisionId ?? 'M10';
    const nextIdx = Math.min(DIVISIONS.length - 1, DIVISIONS.indexOf(origin) + 1);
    const dest = DIVISIONS[nextIdx] === origin ? 'M11' : DIVISIONS[nextIdx];
    setMigrateSource(origin);
    setMigrateTarget(dest);
    const originPlayers = allPlayers.filter((p) => p.divisionId === origin && p.activo);
    setMigrateIds(originPlayers.map((p) => p.id));
    setMigrateOpen(true);
  };

  const migrateCandidates = allPlayers
    .filter((p) => p.divisionId === migrateSource && p.activo)
    .sort((a, b) => a.apellido.localeCompare(b.apellido) || a.nombre.localeCompare(b.nombre));

  // Quick inline add state
  const [quickOpen, setQuickOpen] = useState(false);
  const [qApellido, setQApellido] = useState('');
  const [qNombre, setQNombre] = useState('');
  const [qSede, setQSede] = useState<Sede>('KDT');
  const [qNac, setQNac] = useState('2016-01-01');
  const [qCat, setQCat] = useState<EquipoCategoria>(1);

  const filtered = players
    .filter((p) => (showArchived ? !p.activo : p.activo))
    .filter((p) => (sedeFilter === 'TODAS' ? true : p.sede === sedeFilter))
    .filter((p) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        p.apellido.toLowerCase().includes(q) ||
        p.nombre.toLowerCase().includes(q) ||
        (p.dni ?? '').includes(q)
      );
    })
    .sort((a, b) => a.apellido.localeCompare(b.apellido) || a.nombre.localeCompare(b.nombre));

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !qApellido.trim() || !qNombre.trim()) return;
    addPlayer({
      divisionId: session.divisionId,
      apellido: qApellido.trim(),
      nombre: qNombre.trim(),
      fechaNacimiento: qNac,
      sede: qSede,
      equipoCategoria: qCat,
      tutorNombre: '',
      tutorTelefono: '',
      obraSocial: '',
      numeroAfiliado: '',
      telefonoEmergencia: '',
      aptoMedico: 'PENDIENTE',
      fichaUrba: 'PENDIENTE',
      activo: true,
    });
    setQApellido('');
    setQNombre('');
    setQuickOpen(false);
  };

  const handleExport = (format: 'xlsx' | 'csv') => {
    const rows = filtered.map((p) => ({
      Division: p.divisionId,
      Apellido: p.apellido,
      Nombre: p.nombre,
      Sede: p.sede,
      Categoria_Equipo: p.equipoCategoria,
      Fecha_Nacimiento: p.fechaNacimiento,
      DNI: p.dni ?? '',
      Tutor: p.tutorNombre,
      Telefono_Tutor: p.tutorTelefono,
      Apto_Medico: p.aptoMedico,
      Ficha_URBA: p.fichaUrba,
      ...(isAdmin
        ? {
            Obra_Social: p.obraSocial,
            Numero_Afiliado: p.numeroAfiliado,
            Telefono_Emergencia: p.telefonoEmergencia,
          }
        : {}),
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, session?.divisionId ?? 'Jugadores');
    XLSX.writeFile(wb, `Champa_${session?.divisionId}_Jugadores.${format}`);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filtered.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((p) => p.id));
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-[#08244b] tracking-tight">
            Padrón de Jugadores — {session?.divisionId}
          </h1>
          <p className="text-xs text-slate-500">
            {isAdmin
              ? 'Administración completa, importación y datos médicos'
              : 'Vista de consulta para entrenadores (datos médicos restringidos)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => setQuickOpen((v) => !v)}
                className="h-9 px-3 bg-[#08244b] hover:bg-[#0f366e] text-white text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Alta rápida
              </button>
              <button
                type="button"
                onClick={() => setImporterOpen(true)}
                className="h-9 px-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" /> Importar Excel/CSV
              </button>
              <button
                type="button"
                onClick={openMigrateModal}
                className="h-9 px-3 bg-[#f4ad18] hover:bg-[#d9960b] text-[#08244b] text-xs font-bold rounded flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" /> Migrar división
              </button>
              <button
                type="button"
                disabled={players.length === 0}
                onClick={() => setConfirmDeleteAll(true)}
                className="h-9 px-3 bg-red-50 border border-red-200 hover:bg-red-100 disabled:opacity-40 text-red-700 text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Borrar todos
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="h-9 px-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Excel
          </button>
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="h-9 px-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>
      </div>

      {/* Quick Inline Add */}
      {isAdmin && quickOpen && (
        <form
          onSubmit={handleQuickAdd}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setQuickOpen(false);
          }}
          className="bg-white border border-[#08244b] rounded p-3 grid grid-cols-2 sm:grid-cols-6 gap-2 items-end"
        >
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-600 mb-1">Apellido *</label>
            <input
              type="text"
              required
              autoFocus
              value={qApellido}
              onChange={(e) => setQApellido(e.target.value)}
              className="w-full h-8 px-2 border border-slate-300 rounded text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-600 mb-1">Nombre *</label>
            <input
              type="text"
              required
              value={qNombre}
              onChange={(e) => setQNombre(e.target.value)}
              className="w-full h-8 px-2 border border-slate-300 rounded text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-600 mb-1">Sede</label>
            <select
              value={qSede}
              onChange={(e) => setQSede(e.target.value as Sede)}
              className="w-full h-8 px-2 border border-slate-300 rounded text-xs bg-white"
            >
              <option value="KDT">KDT</option>
              <option value="EDP">EDP</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-600 mb-1">Nacimiento</label>
            <input
              type="date"
              value={qNac}
              onChange={(e) => setQNac(e.target.value)}
              className="w-full h-8 px-2 border border-slate-300 rounded text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-600 mb-1">Equipo</label>
            <select
              value={qCat}
              onChange={(e) => setQCat(Number(e.target.value) as EquipoCategoria)}
              className="w-full h-8 px-2 border border-slate-300 rounded text-xs bg-white"
            >
              <option value={1}>Cat. 1</option>
              <option value={2}>Cat. 2</option>
              <option value={3}>Cat. 3</option>
            </select>
          </div>
          <div className="flex gap-1.5">
            <button
              type="submit"
              className="flex-1 h-8 bg-[#08244b] text-white text-xs font-semibold rounded cursor-pointer"
            >
              Guardar
            </button>
            <button
              type="button"
              onClick={() => setQuickOpen(false)}
              className="h-8 px-2 border border-slate-300 text-xs rounded cursor-pointer"
            >
              Esc
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Buscar por apellido, nombre o DNI..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 pl-9 pr-3 bg-white border border-slate-300 rounded text-xs focus:outline-none focus:border-[#08244b]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded border border-slate-300 bg-white overflow-hidden text-xs font-semibold">
            {(['TODAS', 'KDT', 'EDP'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSedeFilter(s)}
                className={`px-3 py-1.5 cursor-pointer ${
                  sedeFilter === s ? 'bg-[#08244b] text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className={`h-8 px-3 rounded border text-xs font-semibold cursor-pointer ${
              showArchived
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-white border-slate-300 text-slate-600'
            }`}
          >
            {showArchived ? 'Viendo archivados' : 'Ver archivados'}
          </button>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {isAdmin && selectedIds.length > 0 && (
        <div className="bg-[#08244b] text-white px-4 py-2 rounded flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold tabular-nums">{selectedIds.length} seleccionados</span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                bulkUpdatePlayers(selectedIds, { sede: 'KDT' }, 'Reasignación masiva a KDT');
                setSelectedIds([]);
              }}
              className="px-2.5 py-1 bg-white/10 hover:bg-white/20 rounded font-medium cursor-pointer"
            >
              Mover a KDT
            </button>
            <button
              type="button"
              onClick={() => {
                bulkUpdatePlayers(selectedIds, { sede: 'EDP' }, 'Reasignación masiva a EDP');
                setSelectedIds([]);
              }}
              className="px-2.5 py-1 bg-white/10 hover:bg-white/20 rounded font-medium cursor-pointer"
            >
              Mover a EDP
            </button>
            <div className="flex items-center gap-1 bg-white/10 rounded px-1.5 py-0.5">
              <select
                aria-label="División destino"
                value={targetDivision}
                onChange={(e) => setTargetDivision(e.target.value as DivisionId)}
                className="bg-transparent text-white text-xs font-semibold focus:outline-none"
              >
                {DIVISIONS.map((d) => (
                  <option key={d} value={d} className="text-slate-900">
                    {d}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  promotePlayers(selectedIds, targetDivision);
                  setSelectedIds([]);
                }}
                className="px-2 py-0.5 bg-[#f4ad18] text-[#08244b] rounded font-bold cursor-pointer"
              >
                Promover / Mover división
              </button>
            </div>
            <button
              type="button"
              onClick={() => setConfirmBulkDelete(true)}
              className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" /> Borrar ({selectedIds.length})
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-2 py-1 text-slate-300 hover:text-white cursor-pointer"
            >
              Limpiar
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-slate-300 rounded overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
            <tr>
              {isAdmin && (
                <th className="p-2.5 w-8">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.length === filtered.length}
                    onChange={toggleSelectAll}
                  />
                </th>
              )}
              <th className="p-2.5">Apellido y Nombre</th>
              <th className="p-2.5">Sede</th>
              <th className="p-2.5">Equipo</th>
              <th className="p-2.5">Tel. Responsable</th>
              <th className="p-2.5 hidden sm:table-cell">Documentación</th>
              <th className="p-2.5 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-slate-500">
                  No se encontraron jugadores con los filtros actuales.
                </td>
              </tr>
            ) : (
              filtered.map((p) => {
                const docOk = p.aptoMedico === 'PRESENTADO' && p.fichaUrba === 'PRESENTADO';
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    {isAdmin && (
                      <td className="p-2.5">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(p.id)}
                          onChange={() => toggleSelect(p.id)}
                        />
                      </td>
                    )}
                    <td className="p-2.5">
                      <div className="font-bold text-slate-900">
                        {p.apellido}, {p.nombre}
                      </div>
                      <div className="text-[11px] text-slate-500 md:hidden tabular-nums">
                        {p.fechaNacimiento}
                      </div>
                    </td>
                    <td className="p-2.5">
                      {isAdmin ? (
                        <select
                          value={p.sede}
                          onChange={(e) =>
                            updatePlayer(p.id, { sede: e.target.value as Sede }, `Sede -> ${e.target.value}`)
                          }
                          className="h-7 px-1.5 bg-white border border-slate-300 rounded text-xs font-semibold"
                        >
                          <option value="KDT">KDT</option>
                          <option value="EDP">EDP</option>
                        </select>
                      ) : (
                        <span className="px-2 py-0.5 bg-slate-100 border border-slate-300 rounded font-semibold">
                          {p.sede}
                        </span>
                      )}
                    </td>
                    <td className="p-2.5">
                      {isAdmin ? (
                        <select
                          value={p.equipoCategoria}
                          onChange={(e) =>
                            updatePlayer(
                              p.id,
                              { equipoCategoria: Number(e.target.value) as EquipoCategoria },
                              `Equipo -> Cat ${e.target.value}`
                            )
                          }
                          className="h-7 px-1.5 bg-white border border-slate-300 rounded text-xs font-medium"
                        >
                          <option value={1}>Cat. 1</option>
                          <option value={2}>Cat. 2</option>
                          <option value={3}>Cat. 3</option>
                        </select>
                      ) : (
                        <span>Cat. {p.equipoCategoria}</span>
                      )}
                    </td>
                    <td className="p-2.5 tabular-nums text-slate-700">
                      {p.tutorTelefono ? (
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium">{p.tutorTelefono}</span>
                          <button
                            type="button"
                            title="Copiar teléfono"
                            onClick={() => {
                              navigator.clipboard.writeText(p.tutorTelefono);
                              showToast(`Teléfono copiado: ${p.tutorTelefono}`);
                            }}
                            className="p-1 text-slate-500 hover:text-[#08244b] rounded hover:bg-slate-200 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          <a
                            href={`tel:${p.tutorTelefono}`}
                            title="Llamar"
                            className="p-1 text-emerald-700 hover:bg-emerald-50 rounded"
                          >
                            <Phone className="w-3 h-3" />
                          </a>
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="p-2.5 hidden sm:table-cell">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold border ${
                          docOk
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {docOk ? 'Completa' : 'Incompleta'}
                      </span>
                    </td>
                    <td className="p-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          title="Ver ficha"
                          onClick={() => setViewingPlayer(p)}
                          className="px-2 py-1 text-[11px] font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 rounded flex items-center gap-1 cursor-pointer"
                        >
                          <FileText className="w-3 h-3" /> Ficha
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              title="Editar ficha"
                              onClick={() => setEditingPlayer(p)}
                              className="px-2 py-1 text-[11px] font-semibold bg-[#08244b] text-white hover:bg-[#0f366e] rounded flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" /> Editar
                            </button>
                            {p.activo ? (
                              <button
                                type="button"
                                title="Archivar (baja lógica)"
                                onClick={() => archivePlayer(p.id)}
                                className="p-1.5 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded cursor-pointer"
                              >
                                <Archive className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                title="Reactivar"
                                onClick={() => updatePlayer(p.id, { activo: true }, 'Reactivado')}
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              title="Borrar jugador"
                              onClick={() => setConfirmDeleteId(p.id)}
                              className="px-2 py-1 text-[11px] font-semibold bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 rounded flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" /> Borrar
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Side Panel (Admin) */}
      {editingPlayer && isAdmin && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 flex justify-end"
          onClick={() => setEditingPlayer(null)}
        >
          <div
            className="w-full max-w-md bg-white h-full border-l border-slate-300 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#08244b] text-white flex items-center justify-between border-b-2 border-[#f4ad18]">
              <h2 className="text-sm font-bold">
                Ficha: {editingPlayer.apellido}, {editingPlayer.nombre}
              </h2>
              <button
                type="button"
                onClick={() => setEditingPlayer(null)}
                className="p-1 hover:bg-[#0f366e] rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updatePlayer(editingPlayer.id, editingPlayer, 'Edición de ficha');
                setEditingPlayer(null);
              }}
              className="flex-1 overflow-y-auto p-4 space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Apellido</label>
                  <input
                    type="text"
                    required
                    value={editingPlayer.apellido}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, apellido: e.target.value })}
                    className="w-full h-9 px-2.5 border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Nombre</label>
                  <input
                    type="text"
                    required
                    value={editingPlayer.nombre}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, nombre: e.target.value })}
                    className="w-full h-9 px-2.5 border border-slate-300 rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">DNI</label>
                  <input
                    type="text"
                    value={editingPlayer.dni ?? ''}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, dni: e.target.value })}
                    className="w-full h-9 px-2.5 border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Fecha Nacimiento</label>
                  <input
                    type="date"
                    value={editingPlayer.fechaNacimiento}
                    onChange={(e) =>
                      setEditingPlayer({ ...editingPlayer, fechaNacimiento: e.target.value })
                    }
                    className="w-full h-9 px-2.5 border border-slate-300 rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Tutor / Contacto</label>
                  <input
                    type="text"
                    value={editingPlayer.tutorNombre}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, tutorNombre: e.target.value })}
                    className="w-full h-9 px-2.5 border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Teléfono Tutor</label>
                  <input
                    type="text"
                    value={editingPlayer.tutorTelefono}
                    onChange={(e) =>
                      setEditingPlayer({ ...editingPlayer, tutorTelefono: e.target.value })
                    }
                    className="w-full h-9 px-2.5 border border-slate-300 rounded"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <p className="font-bold text-[#08244b] uppercase tracking-wider text-[10px] mb-2">
                  Datos Médicos Sensibles (Solo Admin)
                </p>
                <div className="space-y-2">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Obra Social</label>
                    <input
                      type="text"
                      value={editingPlayer.obraSocial}
                      onChange={(e) =>
                        setEditingPlayer({ ...editingPlayer, obraSocial: e.target.value })
                      }
                      className="w-full h-9 px-2.5 border border-slate-300 rounded"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">N° Afiliado</label>
                      <input
                        type="text"
                        value={editingPlayer.numeroAfiliado}
                        onChange={(e) =>
                          setEditingPlayer({ ...editingPlayer, numeroAfiliado: e.target.value })
                        }
                        className="w-full h-9 px-2.5 border border-slate-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Tel. Emergencia</label>
                      <input
                        type="text"
                        value={editingPlayer.telefonoEmergencia}
                        onChange={(e) =>
                          setEditingPlayer({ ...editingPlayer, telefonoEmergencia: e.target.value })
                        }
                        className="w-full h-9 px-2.5 border border-slate-300 rounded"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPlayer(null)}
                  className="px-3 py-2 border border-slate-300 rounded font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#08244b] text-white rounded font-semibold cursor-pointer"
                >
                  Guardar cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Permanent Delete Confirmation */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-300 rounded p-5 max-w-sm w-full space-y-3">
            <h3 className="text-sm font-bold text-red-700">Confirmar borrado definitivo</h3>
            <p className="text-xs text-slate-600">
              Esta acción eliminará permanentemente al jugador del padrón. No se puede deshacer.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  deletePlayerPermanently(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="px-3 py-1.5 text-xs bg-red-600 text-white font-semibold rounded cursor-pointer"
              >
                Eliminar definitivamente
              </button>
            </div>
          </div>
        </div>
      )}

      {viewingPlayer && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 flex items-center justify-center p-4"
          onClick={() => setViewingPlayer(null)}
        >
          <div
            className="bg-white border border-slate-300 rounded-md w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#08244b] text-white flex items-center justify-between border-b-2 border-[#f4ad18]">
              <h2 className="text-sm font-bold">
                Ficha — {viewingPlayer.apellido}, {viewingPlayer.nombre}
              </h2>
              <button
                type="button"
                onClick={() => setViewingPlayer(null)}
                className="p-1 hover:bg-[#0f366e] rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-500 block">Sede</span>
                  <strong>{viewingPlayer.sede}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Equipo</span>
                  <strong>Categoría {viewingPlayer.equipoCategoria}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Nacimiento</span>
                  <strong className="tabular-nums">{viewingPlayer.fechaNacimiento}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">DNI</span>
                  <strong className="tabular-nums">{viewingPlayer.dni || '-'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Responsable</span>
                  <strong>{viewingPlayer.tutorNombre || '-'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Tel. Responsable</span>
                  <strong className="tabular-nums">{viewingPlayer.tutorTelefono || '-'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Apto Médico</span>
                  <strong>{viewingPlayer.aptoMedico}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Ficha URBA</span>
                  <strong>{viewingPlayer.fichaUrba}</strong>
                </div>
              </div>
              {isAdmin && (
                <div className="pt-2 border-t border-slate-200 grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-slate-500 block">Obra Social</span>
                    <strong>{viewingPlayer.obraSocial || '-'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">N° Afiliado</span>
                    <strong className="tabular-nums">{viewingPlayer.numeroAfiliado || '-'}</strong>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-500 block">Tel. Emergencia</span>
                    <strong className="tabular-nums">{viewingPlayer.telefonoEmergencia || '-'}</strong>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {confirmBulkDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-300 rounded p-5 max-w-sm w-full space-y-3">
            <h3 className="text-sm font-bold text-red-700">Confirmar borrado masivo</h3>
            <p className="text-xs text-slate-600">
              Se eliminarán permanentemente <strong>{selectedIds.length}</strong> jugadores seleccionados. Esta acción no se puede deshacer.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmBulkDelete(false)}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  deletePlayersBulk(selectedIds);
                  setSelectedIds([]);
                  setConfirmBulkDelete(false);
                }}
                className="px-3 py-1.5 text-xs bg-red-600 text-white font-semibold rounded cursor-pointer"
              >
                Borrar {selectedIds.length} jugadores
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDeleteAll && isAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-300 rounded p-5 max-w-sm w-full space-y-3">
            <h3 className="text-sm font-bold text-red-700">
              Borrar todos los jugadores de {session?.divisionId}
            </h3>
            <p className="text-xs text-slate-600">
              Se eliminarán permanentemente los <strong>{players.length}</strong> jugadores de la división <strong>{session?.divisionId}</strong> (incluyendo archivados). Esta acción no se puede deshacer.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteAll(false)}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  deletePlayersBulk(players.map((p) => p.id));
                  setSelectedIds([]);
                  setConfirmDeleteAll(false);
                }}
                className="px-3 py-1.5 text-xs bg-red-600 text-white font-semibold rounded cursor-pointer"
              >
                Borrar todos ({players.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {migrateOpen && isAdmin && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-3"
          onClick={() => setMigrateOpen(false)}
        >
          <div
            className="bg-white border border-slate-300 rounded-md w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#08244b] text-white flex items-center justify-between border-b-2 border-[#f4ad18]">
              <h2 className="text-sm font-bold">Migrar / Promover división</h2>
              <button
                type="button"
                onClick={() => setMigrateOpen(false)}
                className="p-1 hover:bg-[#0f366e] rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">División origen</label>
                  <select
                    value={migrateSource}
                    onChange={(e) => {
                      const nextSrc = e.target.value as DivisionId;
                      setMigrateSource(nextSrc);
                      setMigrateIds(
                        allPlayers.filter((p) => p.divisionId === nextSrc && p.activo).map((p) => p.id)
                      );
                    }}
                    className="w-full h-9 px-2.5 border border-slate-300 rounded bg-white font-semibold"
                  >
                    {DIVISIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">División destino</label>
                  <select
                    value={migrateTarget}
                    onChange={(e) => setMigrateTarget(e.target.value as DivisionId)}
                    className="w-full h-9 px-2.5 border border-slate-300 rounded bg-white font-semibold"
                  >
                    {DIVISIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <p className="text-slate-600">
                Se conservan ficha completa, tutores, teléfono del responsable, datos médicos, documentación e historial.
              </p>

              <div className="border border-slate-200 rounded overflow-hidden">
                <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={
                        migrateCandidates.length > 0 && migrateIds.length === migrateCandidates.length
                      }
                      onChange={() => {
                        if (migrateIds.length === migrateCandidates.length) {
                          setMigrateIds([]);
                        } else {
                          setMigrateIds(migrateCandidates.map((p) => p.id));
                        }
                      }}
                    />
                    Seleccionar todos ({migrateCandidates.length})
                  </label>
                  <span className="tabular-nums font-semibold text-[#08244b]">
                    {migrateIds.length} seleccionados
                  </span>
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                  {migrateCandidates.length === 0 ? (
                    <p className="p-4 text-center text-slate-500">
                      No hay jugadores activos en {migrateSource}.
                    </p>
                  ) : (
                    migrateCandidates.map((p) => (
                      <label
                        key={p.id}
                        className="px-3 py-2 flex items-center justify-between gap-2 hover:bg-slate-50 cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={migrateIds.includes(p.id)}
                            onChange={() =>
                              setMigrateIds((prev) =>
                                prev.includes(p.id)
                                  ? prev.filter((x) => x !== p.id)
                                  : [...prev, p.id]
                              )
                            }
                          />
                          <span className="font-semibold text-slate-900">
                            {p.apellido}, {p.nombre}
                          </span>
                          <span className="text-[11px] text-slate-500">{p.sede}</span>
                        </div>
                        <span className="tabular-nums text-[11px] text-slate-600">
                          {p.tutorTelefono || 'Sin tel.'}
                        </span>
                      </label>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMigrateOpen(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={migrateIds.length === 0 || migrateSource === migrateTarget}
                onClick={() => {
                  promotePlayers(migrateIds, migrateTarget, migrateSource);
                  setMigrateOpen(false);
                }}
                className="px-4 py-1.5 bg-[#08244b] disabled:opacity-40 text-white text-xs font-semibold rounded cursor-pointer"
              >
                Migrar {migrateIds.length} jugadores a {migrateTarget}
              </button>
            </div>
          </div>
        </div>
      )}

      {importerOpen && <PlayerImporterModal onClose={() => setImporterOpen(false)} />}
    </div>
  );
};
