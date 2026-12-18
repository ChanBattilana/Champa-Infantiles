import React, { useState } from 'react';
import { ChampaShield } from '../../components/ChampaShield';
import { DIVISIONS, type DivisionId, type Role } from '../../types/domain';
import { useApp } from '../../context/AppContext';
import { ShieldCheck, UserCheck, ArrowRight } from 'lucide-react';

export const LoginScreen: React.FC = () => {
  const { login } = useApp();
  const [role, setRole] = useState<Role>('COACH');
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [divisionId, setDivisionId] = useState<DivisionId>('M10');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = login(name, role, divisionId, pin);
    if (!res.ok) {
      setError(res.error ?? 'Error al ingresar');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-300 rounded-md overflow-hidden">
        {/* Top institutional bar */}
        <div className="bg-[#08244b] text-white px-6 py-5 border-b-4 border-[#f4ad18] flex items-center gap-4">
          <ChampaShield className="w-14 h-14 shrink-0 drop-shadow-sm" />
          <div>
            <p className="text-[11px] uppercase tracking-widest text-[#f4ad18] font-semibold">
              Club Champagnat
            </p>
            <h1 className="text-lg font-bold tracking-tight leading-tight">
              Gestión de Rugby Infantil
            </h1>
          </div>
        </div>

        {/* Role selector */}
        <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={() => {
              setRole('COACH');
              setError('');
            }}
            className={`py-3 px-4 text-sm font-semibold flex items-center justify-center gap-2 border-b-2 transition-colors ${
              role === 'COACH'
                ? 'border-[#08244b] text-[#08244b] bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            Entrenador
          </button>
          <button
            type="button"
            onClick={() => {
              setRole('ADMIN');
              setError('');
            }}
            className={`py-3 px-4 text-sm font-semibold flex items-center justify-center gap-2 border-b-2 transition-colors ${
              role === 'ADMIN'
                ? 'border-[#08244b] text-[#08244b] bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            Administrador
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              División
            </label>
            <select
              value={divisionId}
              onChange={(e) => setDivisionId(e.target.value as DivisionId)}
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded text-sm font-medium text-slate-900 focus:outline-none focus:border-[#08244b]"
            >
              {DIVISIONS.map((div) => (
                <option key={div} value={div}>
                  División {div}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Nombre y Apellido
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={role === 'COACH' ? 'Ej: Juan Pérez' : 'Ej: Coordinador'}
              autoFocus
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded text-sm text-slate-900 focus:outline-none focus:border-[#08244b]"
            />
          </div>

          {role === 'ADMIN' && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                PIN de Administrador
              </label>
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••"
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded text-sm text-slate-900 tracking-widest focus:outline-none focus:border-[#08244b]"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                PIN de prueba habilitado: 1956 o 1234
              </p>
            </div>
          )}

          {error && (
            <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full h-11 bg-[#08244b] hover:bg-[#0f366e] text-white font-semibold text-sm rounded flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            Ingresar a {divisionId}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 flex justify-between">
          <span>Sedes KDT / EDP</span>
          <span>Estándar URBA — Ciclo 2027</span>
        </div>
      </div>
    </div>
  );
};
