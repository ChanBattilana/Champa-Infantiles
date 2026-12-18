import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { X, Upload, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { EquipoCategoria, Player, Sede } from '../../types/domain';

interface PlayerImporterModalProps {
  onClose: () => void;
}

type RawRow = Record<string, unknown>;

const TARGET_FIELDS = [
  { key: 'apellido', label: 'Apellido *', required: true },
  { key: 'nombre', label: 'Nombre *', required: true },
  { key: 'sede', label: 'Sede (KDT/EDP)', required: false },
  { key: 'fechaNacimiento', label: 'Fecha Nacimiento', required: false },
  { key: 'dni', label: 'DNI', required: false },
  { key: 'tutorNombre', label: 'Tutor', required: false },
  { key: 'tutorTelefono', label: 'Teléfono Tutor', required: false },
  { key: 'equipoCategoria', label: 'Categoría Equipo (1/2/3)', required: false },
] as const;

export const PlayerImporterModal: React.FC<PlayerImporterModalProps> = ({ onClose }) => {
  const { session, players, importPlayers } = useApp();
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<RawRow[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [fileName, setFileName] = useState('');

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (evt) => {
      const data = new Uint8Array(evt.target?.result as ArrayBuffer);
      const wb = XLSX.read(data, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json<RawRow>(sheet, { defval: '' });
      if (json.length > 0) {
        const cols = Object.keys(json[0]);
        setHeaders(cols);
        setRows(json);
        // Auto-map by similar header names
        const autoMap: Record<string, string> = {};
        for (const f of TARGET_FIELDS) {
          const match = cols.find((c) => c.toLowerCase().includes(f.key.toLowerCase().slice(0, 4)));
          if (match) autoMap[f.key] = match;
        }
        setMapping(autoMap);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const parsedPreview = rows.map((row, idx) => {
    const apellido = String(row[mapping.apellido] ?? '').trim();
    const nombre = String(row[mapping.nombre] ?? '').trim();
    const rawSede = String(row[mapping.sede] ?? 'KDT').trim().toUpperCase();
    const sede: Sede = rawSede === 'EDP' ? 'EDP' : 'KDT';
    const fechaNacimiento = String(row[mapping.fechaNacimiento] ?? '2016-01-01').trim();
    const dni = String(row[mapping.dni] ?? '').trim();
    const tutorNombre = String(row[mapping.tutorNombre] ?? '').trim();
    const tutorTelefono = String(row[mapping.tutorTelefono] ?? '').trim();
    const rawCat = Number(row[mapping.equipoCategoria] ?? 1);
    const equipoCategoria: EquipoCategoria = rawCat === 2 ? 2 : rawCat === 3 ? 3 : 1;

    const isDuplicate = players.some((p) => {
      if (dni && p.dni && p.dni === dni) return true;
      return (
        p.apellido.toLowerCase() === apellido.toLowerCase() &&
        p.nombre.toLowerCase() === nombre.toLowerCase() &&
        p.fechaNacimiento === fechaNacimiento
      );
    });

    return {
      idx,
      apellido,
      nombre,
      sede,
      fechaNacimiento,
      dni,
      tutorNombre,
      tutorTelefono,
      equipoCategoria,
      isDuplicate,
      valid: Boolean(apellido && nombre),
    };
  });

  const validNonDuplicates = parsedPreview.filter((r) => r.valid && !r.isDuplicate);

  const handleConfirmImport = () => {
    if (!session || validNonDuplicates.length === 0) return;
    const toCreate: Omit<Player, 'id' | 'createdAt' | 'updatedAt'>[] = validNonDuplicates.map((r) => ({
      divisionId: session.divisionId,
      apellido: r.apellido,
      nombre: r.nombre,
      dni: r.dni || undefined,
      fechaNacimiento: r.fechaNacimiento || '2016-01-01',
      sede: r.sede,
      equipoCategoria: r.equipoCategoria,
      tutorNombre: r.tutorNombre,
      tutorTelefono: r.tutorTelefono,
      obraSocial: '',
      numeroAfiliado: '',
      telefonoEmergencia: r.tutorTelefono,
      aptoMedico: 'PENDIENTE',
      fichaUrba: 'PENDIENTE',
      activo: true,
    }));
    importPlayers(toCreate);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-3" onClick={onClose}>
      <div
        className="bg-white border border-slate-300 rounded-md w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-[#08244b] text-white flex items-center justify-between border-b-2 border-[#f4ad18]">
          <h2 className="text-sm font-bold">Importar Padrón (.xlsx, .xls, .csv) — {session?.divisionId}</h2>
          <button type="button" onClick={onClose} className="p-1 hover:bg-[#0f366e] rounded cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-4 flex-1">
          <div className="border border-dashed border-slate-300 rounded p-4 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-600">
              <p className="font-semibold text-slate-800">Seleccioná un archivo Excel o CSV</p>
              <p>Se detectan duplicados por Apellido + Nombre + Fecha de nacimiento o DNI.</p>
            </div>
            <label className="px-3 py-2 bg-[#08244b] text-white text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer shrink-0">
              <Upload className="w-3.5 h-3.5" />
              {fileName || 'Elegir archivo'}
              <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFile} className="hidden" />
            </label>
          </div>

          {headers.length > 0 && (
            <>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                  Mapeo de columnas
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {TARGET_FIELDS.map((f) => (
                    <div key={f.key}>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">{f.label}</label>
                      <select
                        value={mapping[f.key] ?? ''}
                        onChange={(e) => setMapping((prev) => ({ ...prev, [f.key]: e.target.value }))}
                        className="w-full h-8 px-2 bg-white border border-slate-300 rounded text-xs"
                      >
                        <option value="">-- Ignorar --</option>
                        {headers.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Previsualización ({rows.length} filas)
                  </h3>
                  <span className="text-xs text-slate-600 tabular-nums">
                    Listos para importar: <strong>{validNonDuplicates.length}</strong>
                  </span>
                </div>
                <div className="border border-slate-200 rounded overflow-x-auto max-h-60">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-100 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="p-2">Estado</th>
                        <th className="p-2">Apellido</th>
                        <th className="p-2">Nombre</th>
                        <th className="p-2">Sede</th>
                        <th className="p-2">Nacimiento</th>
                        <th className="p-2">DNI</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsedPreview.slice(0, 50).map((r) => (
                        <tr key={r.idx} className={r.isDuplicate ? 'bg-amber-50' : ''}>
                          <td className="p-2">
                            {r.isDuplicate ? (
                              <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                                <AlertTriangle className="w-3 h-3" /> Duplicado
                              </span>
                            ) : r.valid ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                <CheckCircle2 className="w-3 h-3" /> Nuevo
                              </span>
                            ) : (
                              <span className="text-red-600 font-semibold">Incompleto</span>
                            )}
                          </td>
                          <td className="p-2 font-medium">{r.apellido || '-'}</td>
                          <td className="p-2">{r.nombre || '-'}</td>
                          <td className="p-2">{r.sede}</td>
                          <td className="p-2 tabular-nums">{r.fechaNacimiento}</td>
                          <td className="p-2 tabular-nums">{r.dni || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={validNonDuplicates.length === 0}
            onClick={handleConfirmImport}
            className="px-4 py-1.5 bg-[#08244b] disabled:opacity-40 text-white text-xs font-semibold rounded cursor-pointer"
          >
            Importar {validNonDuplicates.length} jugadores
          </button>
        </div>
      </div>
    </div>
  );
};
