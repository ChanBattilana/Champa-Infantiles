export type DivisionId = 'M6' | 'M7' | 'M8' | 'M9' | 'M10' | 'M11' | 'M12' | 'M13' | 'M14';

export const DIVISIONS: DivisionId[] = ['M6', 'M7', 'M8', 'M9', 'M10', 'M11', 'M12', 'M13', 'M14'];

export type Sede = 'KDT' | 'EDP';
export type EquipoCategoria = 1 | 2 | 3;
export type Role = 'COACH' | 'ADMIN';

export type ModuleId =
  | 'inicio'
  | 'jugadores'
  | 'convocatorias'
  | 'asistencia'
  | 'documentacion'
  | 'banderas'
  | 'estadisticas'
  | 'eventos'
  | 'equipos';

export interface AuthSession {
  actorName: string;
  role: Role;
  divisionId: DivisionId;
  loginAt: string;
}

export type DocStatus = 'PRESENTADO' | 'PENDIENTE';

export interface Player {
  id: string;
  divisionId: DivisionId;
  apellido: string;
  nombre: string;
  dni?: string;
  fechaNacimiento: string; // YYYY-MM-DD
  sede: Sede;
  equipoCategoria: EquipoCategoria;
  tutorNombre: string;
  tutorTelefono: string;
  // Sensitive medical fields (ADMIN only)
  obraSocial: string;
  numeroAfiliado: string;
  telefonoEmergencia: string;
  // Documentation
  aptoMedico: DocStatus;
  fichaUrba: DocStatus;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ConvocatoriaTipo = 'PARTIDO' | 'EVENTO' | 'ENTRENAMIENTO' | 'OTRO';
export type RsvpEstado = 'ASISTE' | 'NO_ASISTE' | 'PENDIENTE';

export interface RsvpResponse {
  playerId: string;
  estado: RsvpEstado;
  respondedAt: string;
  respondedBy: string;
  isLateAddition?: boolean;
}

export interface Convocatoria {
  id: string;
  divisionId: DivisionId;
  titulo: string;
  tipo: ConvocatoriaTipo;
  fechaHora: string; // ISO local datetime YYYY-MM-DDTHH:mm
  lugarSede: string;
  puntoEncuentro: string;
  googleMapsUrl: string;
  infoAdicional: string;
  responses: Record<string, RsvpResponse>;
  suspendida?: boolean;
  esRecurrente?: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type ActivityType = 'ENTRENAMIENTO' | 'PARTIDO';
export type MatchVenue = 'LOCAL' | 'VISITANTE';
export type AttendanceStatus = 'PRESENTE' | 'AUSENTE';

export interface AttendanceSession {
  id: string;
  divisionId: DivisionId;
  fecha: string; // YYYY-MM-DD
  tipoActividad: ActivityType;
  sedeEntrenamiento?: Sede; // Only when tipoActividad === 'ENTRENAMIENTO'
  matchVenue?: MatchVenue; // Only when tipoActividad === 'PARTIDO'
  titulo?: string;
  records: Record<string, AttendanceStatus>;
  updatedBy: string;
  updatedAt: string;
}

export interface Notice {
  id: string;
  divisionId: DivisionId;
  titulo: string;
  cuerpo: string;
  pinned: boolean;
  archived: boolean;
  author: string;
  createdAt: string;
}

export interface FlagRecord {
  id: string;
  divisionId: DivisionId;
  fecha: string;
  playerId: string;
  tipo: 'DESTACADO' | 'COMPROMISO' | 'COMPANERISMO' | 'ATENCION';
  motivo: string;
  createdBy: string;
  createdAt: string;
}

export interface FlagRoundPlayer {
  playerId: string;
  ronda1: boolean;
  ronda2: boolean;
  ronda3: boolean;
  ronda4: boolean;
}

export interface SocialRsvp {
  id: string;
  familia: string;
  participa: boolean;
  adultos: number;
  menores: number;
  pagado: boolean;
  updatedAt: string;
}

export interface SocialEvent {
  id: string;
  divisionId: DivisionId;
  titulo: string;
  fecha: string;
  lugar: string;
  descripcion: string;
  responsables: string;
  rsvps?: Record<string, SocialRsvp>;
  createdBy: string;
  createdAt: string;
}

export interface TeamFormationTeam {
  nombre: string;
  playerIds: string[];
}

export interface TeamFormationHistory {
  id: string;
  divisionId: DivisionId;
  fecha: string;
  modalidad: 'BASE_3_POR_CAT' | 'CAT1_2_JUNTAS_CAT3_SEP';
  equipos: TeamFormationTeam[];
  createdBy: string;
  createdAt: string;
}

export interface CoachUser {
  id: string;
  nombre: string;
  divisionId: DivisionId;
  activo: boolean;
  canMarkSocialPayment?: boolean;
  createdAt: string;
}

export interface DivisionSettings {
  divisionId: DivisionId;
  docDeadline: string; // YYYY-MM-DD
  cycleYear: number;
}

export interface AuditLogEntry {
  id: string;
  division_id: DivisionId;
  actor: string;
  rol: Role;
  accion: string;
  entidad: string;
  registro_id: string;
  resumen: string;
  timestamp: string;
}
