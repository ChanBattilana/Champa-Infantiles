import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import type {
  AttendanceSession,
  AuditLogEntry,
  AuthSession,
  CoachUser,
  Convocatoria,
  DivisionId,
  DivisionSettings,
  FlagRecord,
  FlagRoundPlayer,
  Notice,
  Player,
  Role,
  SocialEvent,
  SocialRsvp,
  TeamFormationHistory,
} from '../types/domain';
import { storageAdapter } from '../repositories/storageAdapter';
import {
  DEFAULT_SETTINGS,
  SEED_ATTENDANCE,
  SEED_CONVOCATORIAS,
  SEED_FLAGS,
  SEED_NOTICES,
  SEED_PLAYERS,
  SEED_SOCIAL_EVENTS,
} from '../data/seedData';

export interface ToastMessage {
  id: string;
  text: string;
  onUndo?: () => void;
}

interface AppContextValue {
  session: AuthSession | null;
  login: (actorName: string, role: Role, divisionId: DivisionId, pin?: string) => { ok: boolean; error?: string };
  logout: () => void;
  setDivision: (divisionId: DivisionId) => void;
  isAdmin: boolean;
  remoteReady: boolean;
  canMarkSocialPayment: boolean;

  // Scoped to current division
  players: Player[];
  allPlayers: Player[];
  convocatorias: Convocatoria[];
  allConvocatorias: Convocatoria[];
  attendanceSessions: AttendanceSession[];
  notices: Notice[];
  flags: FlagRecord[];
  socialEvents: SocialEvent[];
  allSocialEvents: SocialEvent[];
  settings: DivisionSettings;
  auditLog: AuditLogEntry[];

  // Actions
  addPlayer: (player: Omit<Player, 'id' | 'createdAt' | 'updatedAt'>) => Player;
  importPlayers: (newPlayers: Omit<Player, 'id' | 'createdAt' | 'updatedAt'>[]) => number;
  updatePlayer: (id: string, patch: Partial<Player>, auditSummary?: string) => void;
  bulkUpdatePlayers: (ids: string[], patch: Partial<Player>, auditSummary: string) => void;
  promotePlayers: (ids: string[], targetDivision: DivisionId, sourceDivision?: DivisionId) => void;
  archivePlayer: (id: string) => void;
  deletePlayerPermanently: (id: string) => void;
  deletePlayersBulk: (ids: string[]) => void;

  coaches: CoachUser[];
  addCoach: (coach: Omit<CoachUser, 'id' | 'createdAt'>) => void;
  updateCoach: (id: string, patch: Partial<CoachUser>) => void;
  deleteCoach: (id: string) => void;

  addConvocatoria: (conv: Omit<Convocatoria, 'id' | 'createdAt' | 'updatedAt' | 'responses'>) => Convocatoria;
  updateConvocatoria: (id: string, patch: Partial<Convocatoria>) => void;
  deleteConvocatoria: (id: string) => void;
  submitRsvp: (convId: string, playerId: string, estado: 'ASISTE' | 'NO_ASISTE', respondedBy: string, isLateAddition?: boolean) => Promise<boolean>;

  saveAttendanceSession: (sessionData: Omit<AttendanceSession, 'id' | 'updatedAt'> & { id?: string }) => AttendanceSession;

  addNotice: (notice: Omit<Notice, 'id' | 'createdAt'>) => void;
  updateNotice: (id: string, patch: Partial<Notice>) => void;

  addFlag: (flag: Omit<FlagRecord, 'id' | 'createdAt'>) => void;
  deleteFlag: (id: string) => void;

  addSocialEvent: (event: Omit<SocialEvent, 'id' | 'createdAt'>) => void;
  deleteSocialEvent: (id: string) => void;
  submitSocialRsvp: (eventId: string, rsvp: Omit<SocialRsvp, 'id' | 'updatedAt'> & { id?: string }) => Promise<boolean>;
  toggleSocialPayment: (eventId: string, rsvpId: string) => void;
  importSocialRsvps: (eventId: string, rsvps: Omit<SocialRsvp, 'id' | 'updatedAt'>[]) => void;

  flagRounds: Record<string, FlagRoundPlayer>;
  toggleFlagRound: (playerId: string, round: 'ronda1' | 'ronda2' | 'ronda3' | 'ronda4') => void;

  teamFormations: TeamFormationHistory[];
  saveTeamFormation: (formation: Omit<TeamFormationHistory, 'id' | 'createdAt'>) => void;

  updateSettings: (patch: Partial<DivisionSettings>) => void;

  toast: ToastMessage | null;
  showToast: (text: string, onUndo?: () => void) => void;
  dismissToast: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const ADMIN_PINS = ['1956', '1234'];

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(() =>
    storageAdapter.get<AuthSession | null>('session', null)
  );
  const [allPlayers, setAllPlayers] = useState<Player[]>(() =>
    storageAdapter.get<Player[]>('players', SEED_PLAYERS)
  );
  const [allConvocatorias, setAllConvocatorias] = useState<Convocatoria[]>(() =>
    storageAdapter.get<Convocatoria[]>('convocatorias', SEED_CONVOCATORIAS)
  );
  const [allAttendance, setAllAttendance] = useState<AttendanceSession[]>(() =>
    storageAdapter.get<AttendanceSession[]>('attendance', SEED_ATTENDANCE)
  );
  const [allNotices, setAllNotices] = useState<Notice[]>(() =>
    storageAdapter.get<Notice[]>('notices', SEED_NOTICES)
  );
  const [allFlags, setAllFlags] = useState<FlagRecord[]>(() =>
    storageAdapter.get<FlagRecord[]>('flags', SEED_FLAGS)
  );
  const [allSocialEvents, setAllSocialEvents] = useState<SocialEvent[]>(() =>
    storageAdapter.get<SocialEvent[]>('socialEvents', SEED_SOCIAL_EVENTS)
  );
  const [allSettings, setAllSettings] = useState<Record<DivisionId, DivisionSettings>>(() =>
    storageAdapter.get<Record<DivisionId, DivisionSettings>>('settings', DEFAULT_SETTINGS)
  );
  const [allAuditLog, setAllAuditLog] = useState<AuditLogEntry[]>(() =>
    storageAdapter.get<AuditLogEntry[]>('auditLog', [])
  );
  const [flagRounds, setFlagRounds] = useState<Record<string, FlagRoundPlayer>>(() =>
    storageAdapter.get<Record<string, FlagRoundPlayer>>('flagRounds', {})
  );
  const [allTeamFormations, setAllTeamFormations] = useState<TeamFormationHistory[]>(() =>
    storageAdapter.get<TeamFormationHistory[]>('teamFormations', [])
  );
  const [allCoaches, setAllCoaches] = useState<CoachUser[]>(() =>
    storageAdapter.get<CoachUser[]>('coaches', [])
  );
  const [remoteReady, setRemoteReady] = useState(false);

  // Hydrate shared state from Vercel Upstash Redis on mount
  useEffect(() => {
    Promise.all([
      storageAdapter.getRemote<Player[]>('players').then((v) => Array.isArray(v) && setAllPlayers(v)),
      storageAdapter.getRemote<Convocatoria[]>('convocatorias').then((v) => Array.isArray(v) && setAllConvocatorias(v)),
      storageAdapter.getRemote<AttendanceSession[]>('attendance').then((v) => Array.isArray(v) && setAllAttendance(v)),
      storageAdapter.getRemote<Notice[]>('notices').then((v) => Array.isArray(v) && setAllNotices(v)),
      storageAdapter.getRemote<FlagRecord[]>('flags').then((v) => Array.isArray(v) && setAllFlags(v)),
      storageAdapter.getRemote<SocialEvent[]>('socialEvents').then((v) => Array.isArray(v) && setAllSocialEvents(v)),
      storageAdapter
        .getRemote<Record<DivisionId, DivisionSettings>>('settings')
        .then((v) => v && typeof v === 'object' && !Array.isArray(v) && setAllSettings(v)),
      storageAdapter.getRemote<AuditLogEntry[]>('auditLog').then((v) => Array.isArray(v) && setAllAuditLog(v)),
      storageAdapter
        .getRemote<Record<string, FlagRoundPlayer>>('flagRounds')
        .then((v) => v && typeof v === 'object' && !Array.isArray(v) && setFlagRounds(v)),
      storageAdapter
        .getRemote<TeamFormationHistory[]>('teamFormations')
        .then((v) => Array.isArray(v) && setAllTeamFormations(v)),
      storageAdapter.getRemote<CoachUser[]>('coaches').then((v) => Array.isArray(v) && setAllCoaches(v)),
    ]).finally(() => setRemoteReady(true));
  }, []);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, onUndo?: () => void) => {
    const id = uid('toast');
    setToast({ id, text, onUndo });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 5000);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const logAudit = useCallback(
    (
      divisionId: DivisionId,
      actor: string,
      rol: Role,
      accion: string,
      entidad: string,
      registroId: string,
      resumen: string
    ) => {
      const entry: AuditLogEntry = {
        id: uid('aud'),
        division_id: divisionId,
        actor,
        rol,
        accion,
        entidad,
        registro_id: registroId,
        resumen,
        timestamp: new Date().toISOString(),
      };
      setAllAuditLog((prev) => {
        const next = [entry, ...prev].slice(0, 500);
        storageAdapter.set('auditLog', next);
        return next;
      });
    },
    []
  );

  const login = useCallback(
    (actorName: string, role: Role, divisionId: DivisionId, pin?: string) => {
      const cleanName = actorName.trim();
      if (!cleanName) {
        return { ok: false, error: 'Ingresá tu nombre para continuar.' };
      }
      if (role === 'ADMIN') {
        if (!pin || !ADMIN_PINS.includes(pin.trim())) {
          return { ok: false, error: 'PIN de administrador incorrecto.' };
        }
      }
      const nextSession: AuthSession = {
        actorName: cleanName,
        role,
        divisionId,
        loginAt: new Date().toISOString(),
      };
      setSession(nextSession);
      storageAdapter.set('session', nextSession);
      logAudit(divisionId, cleanName, role, 'LOGIN', 'Sesión', divisionId, `Ingreso como ${role}`);
      return { ok: true };
    },
    [logAudit]
  );

  const logout = useCallback(() => {
    setSession(null);
    storageAdapter.remove('session');
  }, []);

  const setDivision = useCallback((divisionId: DivisionId) => {
    setSession((prev) => {
      if (!prev) return prev;
      const next = { ...prev, divisionId };
      storageAdapter.set('session', next);
      return next;
    });
  }, []);

  const currentDivision: DivisionId = session?.divisionId ?? 'M10';
  const isAdmin = session?.role === 'ADMIN';

  // Scoped collections
  const players = useMemo(
    () => allPlayers.filter((p) => p.divisionId === currentDivision),
    [allPlayers, currentDivision]
  );
  const convocatorias = useMemo(
    () => allConvocatorias.filter((c) => c.divisionId === currentDivision),
    [allConvocatorias, currentDivision]
  );
  const attendanceSessions = useMemo(
    () => allAttendance.filter((a) => a.divisionId === currentDivision),
    [allAttendance, currentDivision]
  );
  const notices = useMemo(
    () => allNotices.filter((n) => n.divisionId === currentDivision),
    [allNotices, currentDivision]
  );
  const flags = useMemo(
    () => allFlags.filter((f) => f.divisionId === currentDivision),
    [allFlags, currentDivision]
  );
  const socialEvents = useMemo(
    () => allSocialEvents.filter((s) => s.divisionId === currentDivision),
    [allSocialEvents, currentDivision]
  );
  const settings = allSettings[currentDivision] ?? DEFAULT_SETTINGS[currentDivision];
  const auditLog = useMemo(
    () => allAuditLog.filter((a) => a.division_id === currentDivision),
    [allAuditLog, currentDivision]
  );
  const teamFormations = useMemo(
    () => allTeamFormations.filter((t) => t.divisionId === currentDivision),
    [allTeamFormations, currentDivision]
  );
  const coaches = useMemo(
    () => allCoaches.filter((c) => c.divisionId === currentDivision),
    [allCoaches, currentDivision]
  );
  const canMarkSocialPayment = useMemo(() => {
    if (isAdmin) return true;
    if (!session) return false;
    const match = coaches.find(
      (c) => c.activo && c.nombre.toLowerCase() === session.actorName.toLowerCase()
    );
    return Boolean(match?.canMarkSocialPayment);
  }, [isAdmin, session, coaches]);

  // Players CRUD
  const addPlayer = useCallback(
    (data: Omit<Player, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const created: Player = { ...data, id: uid('p'), createdAt: now, updatedAt: now };
      setAllPlayers((prev) => {
        const next = [...prev, created];
        storageAdapter.set('players', next);
        return next;
      });
      if (session) {
        logAudit(
          data.divisionId,
          session.actorName,
          session.role,
          'ALTA',
          'Jugador',
          created.id,
          `${created.apellido}, ${created.nombre} (${created.sede})`
        );
      }
      showToast(`Jugador agregado: ${created.apellido}, ${created.nombre}`);
      return created;
    },
    [session, logAudit, showToast]
  );

  const importPlayers = useCallback(
    (newPlayers: Omit<Player, 'id' | 'createdAt' | 'updatedAt'>[]) => {
      const now = new Date().toISOString();
      const createdList: Player[] = newPlayers.map((p) => ({
        ...p,
        id: uid('p'),
        createdAt: now,
        updatedAt: now,
      }));
      setAllPlayers((prev) => {
        const next = [...prev, ...createdList];
        storageAdapter.set('players', next);
        return next;
      });
      if (session && createdList.length > 0) {
        logAudit(
          currentDivision,
          session.actorName,
          session.role,
          'IMPORTACION',
          'Jugador',
          'lote',
          `Importados ${createdList.length} jugadores`
        );
      }
      showToast(`Se importaron ${createdList.length} jugadores`);
      return createdList.length;
    },
    [session, currentDivision, logAudit, showToast]
  );

  const updatePlayer = useCallback(
    (id: string, patch: Partial<Player>, auditSummary?: string) => {
      let previousSnapshot: Player | undefined;
      setAllPlayers((prev) => {
        const next = prev.map((p) => {
          if (p.id !== id) return p;
          previousSnapshot = p;
          return { ...p, ...patch, updatedAt: new Date().toISOString() };
        });
        storageAdapter.set('players', next);
        return next;
      });
      if (session && previousSnapshot) {
        logAudit(
          previousSnapshot.divisionId,
          session.actorName,
          session.role,
          'EDICION',
          'Jugador',
          id,
          auditSummary ?? `${previousSnapshot.apellido}, ${previousSnapshot.nombre}`
        );
      }
      if (previousSnapshot) {
        const snap = previousSnapshot;
        showToast(`Actualizado: ${snap.apellido}, ${snap.nombre}`, () => {
          setAllPlayers((prev) => {
            const restored = prev.map((p) => (p.id === id ? snap : p));
            storageAdapter.set('players', restored);
            return restored;
          });
        });
      }
    },
    [session, logAudit, showToast]
  );

  const bulkUpdatePlayers = useCallback(
    (ids: string[], patch: Partial<Player>, auditSummary: string) => {
      const idSet = new Set(ids);
      setAllPlayers((prev) => {
        const next = prev.map((p) =>
          idSet.has(p.id) ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
        );
        storageAdapter.set('players', next);
        return next;
      });
      if (session) {
        logAudit(
          currentDivision,
          session.actorName,
          session.role,
          'EDICION_MASIVA',
          'Jugador',
          `${ids.length} registros`,
          auditSummary
        );
      }
      showToast(`${ids.length} jugadores actualizados`);
    },
    [session, currentDivision, logAudit, showToast]
  );

  const promotePlayers = useCallback(
    (ids: string[], targetDivision: DivisionId, sourceDivision?: DivisionId) => {
      const origin = sourceDivision ?? currentDivision;
      const idSet = new Set(ids);
      setAllPlayers((prev) => {
        const next = prev.map((p) =>
          idSet.has(p.id)
            ? { ...p, divisionId: targetDivision, updatedAt: new Date().toISOString() }
            : p
        );
        storageAdapter.set('players', next);
        return next;
      });
      if (session) {
        logAudit(
          origin,
          session.actorName,
          session.role,
          'MIGRACION_DIVISION',
          'Jugador',
          `${ids.length} registros`,
          `Promovidos ${ids.length} jugadores de ${origin} a ${targetDivision}`
        );
      }
      showToast(`${ids.length} jugadores movidos de ${origin} a ${targetDivision}`);
    },
    [session, currentDivision, logAudit, showToast]
  );

  const addCoach = useCallback(
    (data: Omit<CoachUser, 'id' | 'createdAt'>) => {
      const created: CoachUser = { ...data, id: uid('coach'), createdAt: new Date().toISOString() };
      setAllCoaches((prev) => {
        const next = [...prev, created];
        storageAdapter.set('coaches', next);
        return next;
      });
      if (session) {
        logAudit(data.divisionId, session.actorName, session.role, 'ALTA', 'Entrenador', created.id, created.nombre);
      }
      showToast(`Entrenador agregado: ${created.nombre}`);
    },
    [session, logAudit, showToast]
  );

  const updateCoach = useCallback(
    (id: string, patch: Partial<CoachUser>) => {
      setAllCoaches((prev) => {
        const next = prev.map((c) => (c.id === id ? { ...c, ...patch } : c));
        storageAdapter.set('coaches', next);
        return next;
      });
      showToast('Entrenador actualizado');
    },
    [showToast]
  );

  const deleteCoach = useCallback(
    (id: string) => {
      setAllCoaches((prev) => {
        const next = prev.filter((c) => c.id !== id);
        storageAdapter.set('coaches', next);
        return next;
      });
      showToast('Entrenador eliminado');
    },
    [showToast]
  );

  const archivePlayer = useCallback(
    (id: string) => {
      updatePlayer(id, { activo: false }, 'Baja lógica (archivado)');
    },
    [updatePlayer]
  );

  const deletePlayerPermanently = useCallback(
    (id: string) => {
      const target = allPlayers.find((p) => p.id === id);
      setAllPlayers((prev) => {
        const next = prev.filter((p) => p.id !== id);
        storageAdapter.set('players', next);
        return next;
      });
      if (session && target) {
        logAudit(
          target.divisionId,
          session.actorName,
          session.role,
          'BORRADO_DEFINITIVO',
          'Jugador',
          id,
          `${target.apellido}, ${target.nombre}`
        );
      }
      showToast('Jugador eliminado definitivamente');
    },
    [allPlayers, session, logAudit, showToast]
  );

  const deletePlayersBulk = useCallback(
    (ids: string[]) => {
      const idSet = new Set(ids);
      setAllPlayers((prev) => {
        const next = prev.filter((p) => !idSet.has(p.id));
        storageAdapter.set('players', next);
        return next;
      });
      if (session) {
        logAudit(
          currentDivision,
          session.actorName,
          session.role,
          'BORRADO_MASIVO',
          'Jugador',
          `${ids.length} registros`,
          `Eliminados definitivamente ${ids.length} jugadores`
        );
      }
      showToast(`${ids.length} jugadores eliminados definitivamente`);
    },
    [session, currentDivision, logAudit, showToast]
  );

  // Convocatorias
  const addConvocatoria = useCallback(
    (data: Omit<Convocatoria, 'id' | 'createdAt' | 'updatedAt' | 'responses'>) => {
      const now = new Date().toISOString();
      const created: Convocatoria = {
        ...data,
        id: uid('conv'),
        responses: {},
        createdAt: now,
        updatedAt: now,
      };
      setAllConvocatorias((prev) => {
        const next = [created, ...prev];
        storageAdapter.set('convocatorias', next);
        return next;
      });
      if (session) {
        logAudit(data.divisionId, session.actorName, session.role, 'ALTA', 'Convocatoria', created.id, created.titulo);
      }
      showToast(`Convocatoria creada: ${created.titulo}`);
      return created;
    },
    [session, logAudit, showToast]
  );

  const updateConvocatoria = useCallback(
    (id: string, patch: Partial<Convocatoria>) => {
      setAllConvocatorias((prev) => {
        const next = prev.map((c) =>
          c.id === id ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c
        );
        storageAdapter.set('convocatorias', next);
        return next;
      });
      if (session) {
        logAudit(currentDivision, session.actorName, session.role, 'EDICION', 'Convocatoria', id, 'Actualización');
      }
      showToast('Convocatoria actualizada');
    },
    [session, currentDivision, logAudit, showToast]
  );

  const deleteConvocatoria = useCallback(
    (id: string) => {
      setAllConvocatorias((prev) => {
        const next = prev.filter((c) => c.id !== id);
        storageAdapter.set('convocatorias', next);
        return next;
      });
      if (session) {
        logAudit(currentDivision, session.actorName, session.role, 'ELIMINACION', 'Convocatoria', id, 'Eliminada');
      }
      showToast('Convocatoria eliminada');
    },
    [session, currentDivision, logAudit, showToast]
  );

  const submitRsvp = useCallback(
    async (
      convId: string,
      playerId: string,
      estado: 'ASISTE' | 'NO_ASISTE',
      respondedBy: string,
      isLateAddition = false
    ): Promise<boolean> => {
      const item = {
        playerId,
        estado,
        respondedAt: new Date().toISOString(),
        respondedBy,
        isLateAddition,
      };
      setAllConvocatorias((prev) => {
        const next = prev.map((c) => {
          if (c.id !== convId) return c;
          return {
            ...c,
            updatedAt: new Date().toISOString(),
            responses: {
              ...c.responses,
              [playerId]: item,
            },
          };
        });
        window.localStorage.setItem('champa_infantiles_v1_convocatorias', JSON.stringify(next));
        return next;
      });
      const ok = await storageAdapter.patchRemote({
        action: 'merge_rsvp',
        targetId: convId,
        itemId: playerId,
        item,
      });
      if (session) {
        logAudit(
          currentDivision,
          session.actorName,
          session.role,
          isLateAddition ? 'CARGA_TARDIA_RSVP' : 'RSVP',
          'Convocatoria',
          convId,
          `Jugador ${playerId}: ${estado}`
        );
      }
      return ok;
    },
    [session, currentDivision, logAudit]
  );

  // Attendance
  const saveAttendanceSession = useCallback(
    (sessionData: Omit<AttendanceSession, 'id' | 'updatedAt'> & { id?: string }) => {
      const now = new Date().toISOString();
      const id = sessionData.id ?? uid('att');
      const saved: AttendanceSession = {
        ...sessionData,
        id,
        updatedAt: now,
      };
      setAllAttendance((prev) => {
        const exists = prev.some((a) => a.id === id);
        const next = exists ? prev.map((a) => (a.id === id ? saved : a)) : [saved, ...prev];
        storageAdapter.set('attendance', next);
        return next;
      });
      if (session) {
        logAudit(
          saved.divisionId,
          session.actorName,
          session.role,
          'ASISTENCIA',
          'Asistencia',
          saved.id,
          `${saved.tipoActividad} ${saved.fecha} (${Object.keys(saved.records).length} jugadores)`
        );
      }
      showToast('Asistencia guardada correctamente');
      return saved;
    },
    [session, logAudit, showToast]
  );

  // Notices
  const addNotice = useCallback(
    (data: Omit<Notice, 'id' | 'createdAt'>) => {
      const created: Notice = { ...data, id: uid('not'), createdAt: new Date().toISOString() };
      setAllNotices((prev) => {
        const next = [created, ...prev];
        storageAdapter.set('notices', next);
        return next;
      });
      showToast('Aviso publicado');
    },
    [showToast]
  );

  const updateNotice = useCallback((id: string, patch: Partial<Notice>) => {
    setAllNotices((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, ...patch } : n));
      storageAdapter.set('notices', next);
      return next;
    });
  }, []);

  // Flags
  const addFlag = useCallback(
    (data: Omit<FlagRecord, 'id' | 'createdAt'>) => {
      const created: FlagRecord = { ...data, id: uid('flg'), createdAt: new Date().toISOString() };
      setAllFlags((prev) => {
        const next = [created, ...prev];
        storageAdapter.set('flags', next);
        return next;
      });
      if (session) {
        logAudit(data.divisionId, session.actorName, session.role, 'ALTA', 'Bandera', created.id, data.tipo);
      }
      showToast('Bandera registrada');
    },
    [session, logAudit, showToast]
  );

  const deleteFlag = useCallback(
    (id: string) => {
      setAllFlags((prev) => {
        const next = prev.filter((f) => f.id !== id);
        storageAdapter.set('flags', next);
        return next;
      });
      showToast('Registro eliminado');
    },
    [showToast]
  );

  // Social Events
  const addSocialEvent = useCallback(
    (data: Omit<SocialEvent, 'id' | 'createdAt'>) => {
      const created: SocialEvent = { ...data, id: uid('soc'), createdAt: new Date().toISOString() };
      setAllSocialEvents((prev) => {
        const next = [created, ...prev];
        storageAdapter.set('socialEvents', next);
        return next;
      });
      showToast('Evento social agregado');
    },
    [showToast]
  );

  const deleteSocialEvent = useCallback(
    (id: string) => {
      setAllSocialEvents((prev) => {
        const next = prev.filter((e) => e.id !== id);
        storageAdapter.set('socialEvents', next);
        return next;
      });
      showToast('Evento social eliminado');
    },
    [showToast]
  );

  const submitSocialRsvp = useCallback(
    async (
      eventId: string,
      rsvp: Omit<SocialRsvp, 'id' | 'updatedAt'> & { id?: string }
    ): Promise<boolean> => {
      const id = rsvp.id ?? uid('srsvp');
      const entry: SocialRsvp = {
        ...rsvp,
        id,
        updatedAt: new Date().toISOString(),
      };
      setAllSocialEvents((prev) => {
        const next = prev.map((ev) =>
          ev.id === eventId ? { ...ev, rsvps: { ...(ev.rsvps ?? {}), [id]: entry } } : ev
        );
        window.localStorage.setItem('champa_infantiles_v1_socialEvents', JSON.stringify(next));
        return next;
      });
      const ok = await storageAdapter.patchRemote({
        action: 'merge_social_rsvp',
        targetId: eventId,
        itemId: id,
        item: entry,
      });
      showToast('Confirmación social registrada');
      return ok;
    },
    [showToast]
  );

  const toggleSocialPayment = useCallback((eventId: string, rsvpId: string) => {
    setAllSocialEvents((prev) => {
      const next = prev.map((ev) => {
        if (ev.id !== eventId || !ev.rsvps?.[rsvpId]) return ev;
        const curr = ev.rsvps[rsvpId];
        return {
          ...ev,
          rsvps: {
            ...ev.rsvps,
            [rsvpId]: { ...curr, pagado: !curr.pagado, updatedAt: new Date().toISOString() },
          },
        };
      });
      storageAdapter.set('socialEvents', next);
      return next;
    });
  }, []);

  const importSocialRsvps = useCallback(
    (eventId: string, rsvps: Omit<SocialRsvp, 'id' | 'updatedAt'>[]) => {
      const now = new Date().toISOString();
      setAllSocialEvents((prev) => {
        const next = prev.map((ev) => {
          if (ev.id !== eventId) return ev;
          const nextMap = { ...(ev.rsvps ?? {}) };
          for (const r of rsvps) {
            const id = uid('srsvp');
            nextMap[id] = { ...r, id, updatedAt: now };
          }
          return { ...ev, rsvps: nextMap };
        });
        storageAdapter.set('socialEvents', next);
        return next;
      });
      showToast(`Se importaron ${rsvps.length} familias`);
    },
    [showToast]
  );

  const toggleFlagRound = useCallback(
    (playerId: string, round: 'ronda1' | 'ronda2' | 'ronda3' | 'ronda4') => {
      setFlagRounds((prev) => {
        const curr = prev[playerId] ?? {
          playerId,
          ronda1: false,
          ronda2: false,
          ronda3: false,
          ronda4: false,
        };
        const next = {
          ...prev,
          [playerId]: { ...curr, [round]: !curr[round] },
        };
        storageAdapter.set('flagRounds', next);
        return next;
      });
    },
    []
  );

  const saveTeamFormation = useCallback(
    (formation: Omit<TeamFormationHistory, 'id' | 'createdAt'>) => {
      const created: TeamFormationHistory = {
        ...formation,
        id: uid('tf'),
        createdAt: new Date().toISOString(),
      };
      setAllTeamFormations((prev) => {
        const next = [created, ...prev];
        storageAdapter.set('teamFormations', next);
        return next;
      });
      if (session) {
        logAudit(
          formation.divisionId,
          session.actorName,
          session.role,
          'FORMACION',
          'Equipos',
          created.id,
          `${formation.equipos.length} equipos (${formation.modalidad})`
        );
      }
      showToast('Formación de equipos guardada en el historial');
    },
    [session, logAudit, showToast]
  );

  // Settings
  const updateSettings = useCallback(
    (patch: Partial<DivisionSettings>) => {
      setAllSettings((prev) => {
        const current = prev[currentDivision] ?? DEFAULT_SETTINGS[currentDivision];
        const next = { ...prev, [currentDivision]: { ...current, ...patch } };
        storageAdapter.set('settings', next);
        return next;
      });
      if (session) {
        logAudit(currentDivision, session.actorName, session.role, 'CONFIG', 'División', currentDivision, 'Actualización de fecha límite');
      }
      showToast('Configuración guardada');
    },
    [currentDivision, session, logAudit, showToast]
  );

  return (
    <AppContext.Provider
      value={{
        session,
        login,
        logout,
        setDivision,
        isAdmin,
        remoteReady,
        canMarkSocialPayment,
        players,
        allPlayers,
        convocatorias,
        allConvocatorias,
        attendanceSessions,
        notices,
        flags,
        socialEvents,
        allSocialEvents,
        settings,
        auditLog,
        addPlayer,
        importPlayers,
        updatePlayer,
        bulkUpdatePlayers,
        promotePlayers,
        archivePlayer,
        deletePlayerPermanently,
        deletePlayersBulk,
        coaches,
        addCoach,
        updateCoach,
        deleteCoach,
        addConvocatoria,
        updateConvocatoria,
        deleteConvocatoria,
        submitRsvp,
        saveAttendanceSession,
        addNotice,
        updateNotice,
        addFlag,
        deleteFlag,
        addSocialEvent,
        deleteSocialEvent,
        submitSocialRsvp,
        toggleSocialPayment,
        importSocialRsvps,
        flagRounds,
        toggleFlagRound,
        teamFormations,
        saveTeamFormation,
        updateSettings,
        toast,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
