import type {
  AttendanceSession,
  Convocatoria,
  DivisionId,
  DivisionSettings,
  FlagRecord,
  Notice,
  Player,
  SocialEvent,
} from '../types/domain';

export const SEED_PLAYERS: Player[] = [];
export const SEED_CONVOCATORIAS: Convocatoria[] = [];
export const SEED_ATTENDANCE: AttendanceSession[] = [];
export const SEED_NOTICES: Notice[] = [];
export const SEED_FLAGS: FlagRecord[] = [];
export const SEED_SOCIAL_EVENTS: SocialEvent[] = [];

export const DEFAULT_SETTINGS: Record<DivisionId, DivisionSettings> = {
  M6: { divisionId: 'M6', docDeadline: '2027-03-15', cycleYear: 2027 },
  M7: { divisionId: 'M7', docDeadline: '2027-03-15', cycleYear: 2027 },
  M8: { divisionId: 'M8', docDeadline: '2027-03-15', cycleYear: 2027 },
  M9: { divisionId: 'M9', docDeadline: '2027-03-15', cycleYear: 2027 },
  M10: { divisionId: 'M10', docDeadline: '2027-03-15', cycleYear: 2027 },
  M11: { divisionId: 'M11', docDeadline: '2027-03-15', cycleYear: 2027 },
  M12: { divisionId: 'M12', docDeadline: '2027-03-15', cycleYear: 2027 },
  M13: { divisionId: 'M13', docDeadline: '2027-03-15', cycleYear: 2027 },
  M14: { divisionId: 'M14', docDeadline: '2027-03-15', cycleYear: 2027 },
};
