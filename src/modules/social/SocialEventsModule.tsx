import React, { useState } from 'react';
import { Plus, Trash2, MapPin, Calendar } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const SocialEventsModule: React.FC = () => {
  const { session, socialEvents, addSocialEvent, deleteSocialEvent } = useApp();
  const [titulo, setTitulo] = useState('');
  const [fecha, setFecha] = useState('2026-12-22');
  const [lugar, setLugar] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [responsables, setResponsables] = useState('');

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
      createdBy: session.actorName,
    });
    setTitulo('');
    setLugar('');
    setDescripcion('');
    setResponsables('');
  };

  return (
    <div className="space-y-5">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl font-bold text-[#08244b] tracking-tight">
          Eventos Sociales — {session?.divisionId}
        </h1>
        <p className="text-xs text-slate-500">
          Terceros tiempos, asados de división y encuentros de familias
        </p>
      </div>

      <form onSubmit={handleAdd} className="bg-white border border-slate-300 rounded p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <label className="block font-semibold text-slate-600 mb-1">Título *</label>
          <input
            type="text"
            required
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ej: Tercer tiempo vs Newman"
            className="w-full h-9 px-2.5 border border-slate-300 rounded"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-600 mb-1">Fecha</label>
          <input
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="w-full h-9 px-2.5 border border-slate-300 rounded"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-600 mb-1">Lugar</label>
          <input
            type="text"
            value={lugar}
            onChange={(e) => setLugar(e.target.value)}
            placeholder="Quincho EDP / KDT"
            className="w-full h-9 px-2.5 border border-slate-300 rounded"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-600 mb-1">Responsables</label>
          <input
            type="text"
            value={responsables}
            onChange={(e) => setResponsables(e.target.value)}
            placeholder="Padres delegados"
            className="w-full h-9 px-2.5 border border-slate-300 rounded"
          />
        </div>
        <div className="sm:col-span-2 flex gap-2">
          <input
            type="text"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Descripción breve..."
            className="flex-1 h-9 px-2.5 border border-slate-300 rounded"
          />
          <button
            type="submit"
            className="h-9 px-4 bg-[#08244b] text-white font-semibold rounded flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Agregar
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {socialEvents.map((ev) => (
          <div key={ev.id} className="bg-white border border-slate-300 rounded p-4 space-y-2 text-xs">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-bold text-[#08244b]">{ev.titulo}</h3>
              <button
                type="button"
                onClick={() => deleteSocialEvent(ev.id)}
                className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-4 text-slate-600">
              <span className="flex items-center gap-1 tabular-nums">
                <Calendar className="w-3.5 h-3.5" /> {ev.fecha}
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> {ev.lugar}
              </span>
            </div>
            {ev.descripcion && <p className="text-slate-700">{ev.descripcion}</p>}
            {ev.responsables && (
              <p className="text-[11px] text-slate-500">Responsables: {ev.responsables}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
