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
  { key: 'tutorNombre', label: 'Tutor / Responsable', required: false },
  { key: 'tutorTelefono', label: 'Teléfono Tutor', required: false },
  { key: 'equipoCategoria', label: 'Categoría Equipo (1/2/3)', required: false },
] as const;

function normText(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normalizePhone(raw: string): string {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 6) return '';
  return hasPlus ? `+${digits}` : digits;
}

function splitTutorAndPhone(rawTutor: string, rawPhone: string): { tutor: string; phone: string } {
  const phoneRegex = /\+?\d[\d\s\-().]{5,}\d/;
  let tutor = rawTutor.trim();
  let phone = normalizePhone(rawPhone);

  // If rawPhone had text + number combined (e.g. "Juan Perez 11-5555-1234"), extract both
  if (!phone && rawPhone.trim()) {
    const m = rawPhone.match(phoneRegex);
    if (m) {
      phone = normalizePhone(m[0]);
      if (!tutor) {
        tutor = rawPhone.replace(m[0], '').replace(/[/|\-:;,]+/g, ' ').trim();
      }
    }
  }

  // If tutor cell actually has phone + name combined (e.g. "Tutor / Tel")
  if (tutor) {
    const m = tutor.match(phoneRegex);
    if (m) {
      if (!phone) phone = normalizePhone(m[0]);
      const cleanedName = tutor.replace(m[0], '').replace(/[/|\-:;,]+/g, ' ').trim();
      tutor = cleanedName;
    }
  }

  return { tutor, phone };
}

function autoMapHeaders(cols: string[]): Record<string, string> {
  const autoMap: Record<string, string> = {};
  const normalizedCols = cols.map((col) => ({ col, norm: normText(col) }));
  const used = new Set<string>();

  const pick = (patterns: string[], exclude: string[] = []): string | undefined => {
    const match = normalizedCols.find(({ col, norm }) => {
      if (used.has(col)) return false;
      if (exclude.some((ex) => norm.includes(ex))) return false;
      return patterns.some((pat) => norm === pat || norm.includes(pat));
    });
    if (match) {
      used.add(match.col);
      return match.col;
    }
    return undefined;
  };

  // Match phone BEFORE tutor so "Tutor / Tel" or "Telefono Tutor" maps to phone, never to tutorName only
  const phoneCol = pick(
    ['telefono', 'tel responsable', 'celular', 'whatsapp', 'wsp', 'movil', 'tel', 'contacto', 'phone'],
    ['emergencia', 'email', 'mail']
  );
  if (phoneCol) autoMap.tutorTelefono = phoneCol;

  const tutorCol = pick(
    ['tutor', 'responsable', 'padre', 'madre', 'apoderado'],
    ['telefono', 'tel', 'celular', 'whatsapp', 'wsp', 'movil', 'emergencia']
  );
  if (tutorCol) autoMap.tutorNombre = tutorCol;

  // If a combined column like "Tutor / Tel" was mapped to phone and there is no separate tutor column, reuse it
  if (!autoMap.tutorNombre && autoMap.tutorTelefono) {
    const phoneNorm = normText(autoMap.tutorTelefono);
    if (phoneNorm.includes('tutor') || phoneNorm.includes('responsable')) {
      autoMap.tutorNombre = autoMap.tutorTelefono;
    }
  }

  const apellidoCol = pick(['apellido', 'surname', 'last name']);
  if (apellidoCol) autoMap.apellido = apellidoCol;

  const nombreCol = pick(['nombre', 'first name'], ['tutor', 'responsable', 'padre', 'madre']);
  if (nombreCol) autoMap.nombre = nombreCol;

  const sedeCol = pick(['sede', 'club', 'localidad']);
  if (sedeCol) autoMap.sede = sedeCol;

  const nacCol = pick(['fecha nacimiento', 'nacimiento', 'fecha nac', 'nac', 'birth']);
  if (nacCol) autoMap.fechaNacimiento = nacCol;

  const dniCol = pick(['dni', 'documento', 'doc']);
  if (dniCol) autoMap.dni = dniCol;

  const catCol = pick(['categoria', 'equipo', 'cat']);
  if (catCol) autoMap.equipoCategoria = catCol;

  return autoMap;
}

export const PlayerImporterModal: React.FC<PlayerImporterModalProps> = ({ onClose }) => {
  const { session, players, allPlayers, importPlayers } = useApp();
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<RawRow[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [fileName, setFileName] = useState('');
  const [recoverMissingPhones, setRecoverMissingPhones] = useState(true);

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
        setMapping(autoMapHeaders(cols));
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
    const rawTutor = mapping.tutorNombre ? String(row[mapping.tutorNombre] ?? '') : '';
    const rawPhone = mapping.tutorTelefono ? String(row[mapping.tutorTelefono] ?? '') : '';
    const { tutor, phone } = splitTutorAndPhone(rawTutor, rawPhone);

    const rawCat = Number(row[mapping.equipoCategoria] ?? 1);
    const equipoCategoria: EquipoCategoria = rawCat === 2 ? 2 : rawCat === 3 ? 3 : 1;

    // Look for an existing player across ALL divisions to recover phone if missing
    const matchOtherDivision = allPlayers.find((p) => {
      if (dni && p.dni && p.dni.trim() === dni) return true;
      return (
        apellido &&
        nombre &&
        normText(p.apellido) === normText(apellido) &&
        normText(p.nombre) === normText(nombre)
      );
    });

    const recoveredPhone =
      !phone && recoverMissingPhones && matchOtherDivision?.tutorTelefono
        ? normalizePhone(matchOtherDivision.tutorTelefono)
        : '';
    const recoveredFromDiv = recoveredPhone ? matchOtherDivision?.divisionId : undefined;
    const finalPhone = phone || recoveredPhone;
    const finalTutor = tutor || (matchOtherDivision?.tutorNombre ?? '');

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
      tutorNombre: finalTutor,
      tutorTelefono: finalPhone,
      recoveredFromDiv,
      equipoCategoria,
      isDuplicate,
      valid: Boolean(apellido && nombre),
    };
  });

  const validNonDuplicates = parsedPreview.filter((r) => r.valid && !r.isDuplicate);
  const recoveredCount = validNonDuplicates.filter((r) => Boolean(r.recoveredFromDiv)).length;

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
        className="bg-white border border-slate-300 rounded-md w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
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
              <p>Se detectan duplicados por Apellido + Nombre + Fecha de nacimiento o DNI. El teléfono nunca se pisa con el nombre del tutor.</p>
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
                <label className="mt-3 inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={recoverMissingPhones}
                    onChange={(e) => setRecoverMissingPhones(e.target.checked)}
                  />
                  Recuperar teléfono automáticamente si el jugador ya existe en otra división (ej. M10) y el Excel viene sin número
                </label>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Previsualización ({rows.length} filas)
                  </h3>
                  <span className="text-xs text-slate-600 tabular-nums">
                    Listos para importar: <strong>{validNonDuplicates.length}</strong>
                    {recoveredCount > 0 && (
                      <span className="ml-2 text-emerald-700 font-semibold">
                        ({recoveredCount} teléfonos recuperados)
                      </span>
                    )}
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
                        <th className="p-2">Tutor</th>
                        <th className="p-2">Tel. Responsable</th>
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
                          <td className="p-2">{r.tutorNombre || '-'}</td>
                          <td className="p-2 tabular-nums">
                            {r.tutorTelefono || '-'}
                            {r.recoveredFromDiv && (
                              <span className="ml-1.5 px-1 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded text-[10px] font-semibold">
                                de {r.recoveredFromDiv}
                              </span>
                            )}
                          </td>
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
