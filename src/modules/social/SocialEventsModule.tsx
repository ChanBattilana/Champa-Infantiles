import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { Plus, Trash2, Copy, Download, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const SocialEventsModule: React.FC = () => {
  const {
    session,
    isAdmin,
    canMarkSocialPayment,
    socialEvents,
    addSocialEvent,
    deleteSocialEvent,
    toggleSocialPayment,
    importSocialRsvps,
    showToast,
  } = useApp();

  const [selectedId, setSelectedId] = useState(socialEvents[0]?.id ?? '');
  const [showCreate, setShowCreate] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [fecha, setFecha] = useState('2026-12-22');
  const [lugar, setLugar] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [responsables, setResponsables] = useState('');

  const selected = socialEvents.find((e) => e.id === selectedId) ?? socialEvents[0] ?? null;
  const rsvps = selected ? Object.values(selected.rsvps ?? {}) : [];
  const confirmed = rsvps.filter((r) => r.participa);
  const totalAdultos = confirmed.reduce((acc, r) => acc + r.adultos, 0);
  const totalMenores = confirmed.reduce((acc, r) => acc + r.menores, 0);
  const totalGeneral = totalAdultos + totalMenores;
  const paidCount = confirmed.filter((r) => r.pagado).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !titulo.trim()) return;
    addSocialEvent({
      divisionId: session.divisionId,
      titulo: titulo.trim(),
      fecha,
      lugar: lugar.trim() || 'Club Champagnat',
      descripcion: descripcion.trim(),
      responsables: responsables.trim(),
      rsvps: {},
      createdBy: session.actorName,
    });
    setTitulo('');
    setLugar('');
    setDescripcion('');
    setResponsables('');
    setShowCreate(false);
  };

  const handleCopyWhatsApp = () => {
    if (!selected) return;
    const link = `${window.location.origin}/?social=${selected.id}`;
    const text = [
      `*CLUB CHAMPAGNAT — ${selected.divisionId}*`,
      `*${selected.titulo}*`,
      `Fecha: ${selected.fecha}`,
      `Lugar: ${selected.lugar}`,
      selected.descripcion ? selected.descripcion : '',
      '',
      `Confirmar asistencia y cantidad de adultos/menores:`,
      link,
    ]
      .filter(Boolean)
      .join('\n');
    navigator.clipboard.writeText(text);
    showToast('Invitación de evento social copiada para WhatsApp');
  };

  const handleExport = () => {
    if (!selected) return;
    const rows = rsvps.map((r) => ({
      Evento: selected.titulo,
      Familia: r.familia,
      Participa: r.participa ? 'Sí' : 'No',
      Adultos: r.adultos,
      Menores: r.menores,
      Pago: r.pagado ? 'Pago' : 'No pago',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'EventoSocial');
    XLSX.writeFile(wb, `Champa_${session?.divisionId}_EventoSocial.xlsx`);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selected) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const data = new Uint8Array(evt.target?.result as ArrayBuffer);
      const wb = XLSX.read(data, { type: 'array' });
      const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]], {
        defval: '',
      });
      const parsed = json
        .map((row) => ({
          familia: String(row.Familia ?? row.familia ?? '').trim(),
          participa: String(row.Participa ?? 'Si').toLowerCase().startsWith('s'),
          adultos: Number(row.Adultos ?? row.adultos ?? 0) || 0,
          menores: Number(row.Menores ?? row.menores ?? 0) || 0,
          pagado: String(row.Pago ?? '').toLowerCase() === 'pago',
        }))
        .filter((r) => r.familia);
      if (parsed.length > 0) importSocialRsvps(selected.id, parsed);
    };
    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-[#08244b] tracking-tight">
            Eventos Sociales — {session?.divisionId}
          </h1>
          <p className="text-xs text-slate-500">
            Control de familias, adultos/menores y estado de pago
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="h-9 px-3 bg-[#08244b] text-white text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer self-start"
          >
            <Plus className="w-3.5 h-3.5" /> Nuevo evento
          </button>
        )}
      </div>

      {showCreate && (
        <form onSubmit={handleAdd} className="bg-white border border-[#08244b] rounded p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <input
            type="text"
            required
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Título del evento *"
            className="h-9 px-2.5 border border-slate-300 rounded"
          />
          <input
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="h-9 px-2.5 border border-slate-300 rounded"
          />
          <input
            type="text"
            value={lugar}
            onChange={(e) => setLugar(e.target.value)}
            placeholder="Lugar (Quincho EDP / KDT)"
            className="h-9 px-2.5 border border-slate-300 rounded"
          />
          <input
            type="text"
            value={responsables}
            onChange={(e) => setResponsables(e.target.value)}
            placeholder="Responsables"
            className="h-9 px-2.5 border border-slate-300 rounded"
          />
          <div className="sm:col-span-2 flex gap-2">
            <input
              type="text"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Descripción breve..."
              className="flex-1 h-9 px-2.5 border border-slate-300 rounded"
            />
            <button type="submit" className="h-9 px-4 bg-[#08244b] text-white font-semibold rounded cursor-pointer">
              Crear
            </button>
          </div>
        </form>
      )}

      {socialEvents.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {socialEvents.map((ev) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => setSelectedId(ev.id)}
              className={`px-3 py-1.5 rounded border text-xs font-semibold cursor-pointer shrink-0 ${
                selected?.id === ev.id
                  ? 'bg-[#08244b] text-white border-[#08244b]'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              {ev.titulo}
            </button>
          ))}
        </div>
      )}

      {selected ? (
        <>
          {/* 5 KPIs incluyendo Pagaron */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className="bg-white border border-slate-300 rounded p-3">
              <p className="text-[10px] font-bold uppercase text-slate-500">Familias confirmadas</p>
              <p className="text-2xl font-bold text-[#08244b] tabular-nums mt-1">{confirmed.length}</p>
            </div>
            <div className="bg-white border border-slate-300 rounded p-3">
              <p className="text-[10px] font-bold uppercase text-slate-500">Total adultos</p>
              <p className="text-2xl font-bold text-[#08244b] tabular-nums mt-1">{totalAdultos}</p>
            </div>
            <div className="bg-white border border-slate-300 rounded p-3">
              <p className="text-[10px] font-bold uppercase text-slate-500">Total menores</p>
              <p className="text-2xl font-bold text-[#08244b] tabular-nums mt-1">{totalMenores}</p>
            </div>
            <div className="bg-white border border-slate-300 rounded p-3">
              <p className="text-[10px] font-bold uppercase text-slate-500">Total general</p>
              <p className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">{totalGeneral}</p>
            </div>
            <div className="bg-emerald-50 border border-emerald-300 rounded p-3">
              <p className="text-[10px] font-bold uppercase text-emerald-800">Han pagado</p>
              <p className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">
                {paidCount}/{confirmed.length}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyWhatsApp}
              className="h-9 px-3 bg-[#08244b] text-white text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> Copiar WhatsApp + Link
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="h-9 px-3 bg-white border border-slate-300 text-slate-800 text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Exportar Excel
            </button>
            <label className="h-9 px-3 bg-white border border-slate-300 text-slate-800 text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Importar Excel
              <input type="file" accept=".xlsx,.xls,.csv" onChange={handleImport} className="hidden" />
            </label>
            <button
              type="button"
              onClick={() => deleteSocialEvent(selected.id)}
              className="h-9 px-3 bg-white border border-red-200 text-red-700 text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer ml-auto"
            >
              <Trash2 className="w-3.5 h-3.5" /> Eliminar evento
            </button>
          </div>

          {/* Bottom list */}
          <div className="bg-white border border-slate-300 rounded overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase text-[11px]">
                <tr>
                  <th className="p-2.5">Familia</th>
                  <th className="p-2.5">Participa</th>
                  <th className="p-2.5">Adultos / Menores</th>
                  <th className="p-2.5 text-right">Estado de Pago</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {rsvps.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-slate-500">
                      Sin confirmaciones registradas aún.
                    </td>
                  </tr>
                ) : (
                  rsvps.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="p-2.5 font-bold text-slate-900">{r.familia}</td>
                      <td className="p-2.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                            r.participa
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-300'
                          }`}
                        >
                          {r.participa ? 'Participa' : 'No participa'}
                        </span>
                      </td>
                      <td className="p-2.5 tabular-nums text-slate-700">
                        Adultos {r.adultos} / Menores {r.menores}
                      </td>
                      <td className="p-2.5 text-right">
                        <button
                          type="button"
                          disabled={!canMarkSocialPayment}
                          onClick={() => toggleSocialPayment(selected.id, r.id)}
                          className={`px-2.5 py-1 rounded border text-[11px] font-semibold ${
                            canMarkSocialPayment ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'
                          } ${
                            r.pagado
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : 'bg-amber-50 text-amber-800 border-amber-300'
                          }`}
                        >
                          {r.pagado ? 'Pago' : 'No pago'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="bg-white border border-slate-300 rounded p-8 text-center text-xs text-slate-500">
          No hay eventos sociales creados.
        </div>
      )}
    </div>
  );
};
