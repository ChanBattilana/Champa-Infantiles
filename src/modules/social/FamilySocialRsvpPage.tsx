import React, { useState } from 'react';
import { ChampaShield } from '../../components/ChampaShield';
import { useApp } from '../../context/AppContext';
import { Calendar, MapPin, CheckCircle2 } from 'lucide-react';

interface FamilySocialRsvpPageProps {
  socialId: string;
}

export const FamilySocialRsvpPage: React.FC<FamilySocialRsvpPageProps> = ({ socialId }) => {
  const { socialEvents, submitSocialRsvp } = useApp();
  const ev = socialEvents.find((e) => e.id === socialId) ?? null;

  const [familia, setFamilia] = useState('');
  const [participa, setParticipa] = useState(true);
  const [adultos, setAdultos] = useState(2);
  const [menores, setMenores] = useState(1);
  const [done, setDone] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ev || !familia.trim()) return;
    submitSocialRsvp(ev.id, {
      familia: familia.trim(),
      participa,
      adultos: participa ? adultos : 0,
      menores: participa ? menores : 0,
      pagado: false,
    });
    setDone(true);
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

        {!ev ? (
          <div className="p-6 text-center text-xs text-slate-600">
            Evento social no encontrado.
          </div>
        ) : done ? (
          <div className="p-6 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-700 mx-auto" />
            <p className="text-sm font-bold text-emerald-900">Confirmación registrada</p>
            <p className="text-xs text-slate-600">
              {familia}: {participa ? `Participa (${adultos} adultos, ${menores} menores)` : 'No participa'}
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
              <label className="block font-bold text-slate-700 mb-1">Jugador / Familia *</label>
              <input
                type="text"
                required
                value={familia}
                onChange={(e) => setFamilia(e.target.value)}
                placeholder="Ej: Familia Gómez (Mateo)"
                className="w-full h-10 px-2.5 border border-slate-300 rounded text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setParticipa(true)}
                className={`h-10 rounded border font-bold cursor-pointer ${
                  participa ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                Participa
              </button>
              <button
                type="button"
                onClick={() => setParticipa(false)}
                className={`h-10 rounded border font-bold cursor-pointer ${
                  !participa ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-700 border-slate-300'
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

            <button
              type="submit"
              className="w-full h-11 bg-[#f4ad18] hover:bg-[#d9960b] text-[#08244b] font-bold text-sm rounded cursor-pointer"
            >
              Confirmar
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
