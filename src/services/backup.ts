import { BackupFrequency, BackupSnapshotMeta } from '../types/calendar';
import { HengamPersistedState, normalizePersistedState } from './storage';
import {
  deletePortableBackup,
  listPortableBackups,
  savePortableBackup,
} from '../adapters/platform';

export interface LocalBackupSnapshot extends BackupSnapshotMeta {
  schemaVersion: 2;
  state: HengamPersistedState;
}

export interface BackupValidationResult {
  valid: boolean;
  snapshot?: LocalBackupSnapshot;
  errorReason?: 'invalid-json' | 'invalid-structure';
}

const BACKUPS_STORAGE_KEY = 'hengam_local_backups_v2';
const MAX_LOCAL_SNAPSHOTS = 8;

const FREQUENCY_INTERVAL_MS: Record<Exclude<BackupFrequency, 'off'>, number> = {
  hourly: 60 * 60 * 1000,
  daily: 24 * 60 * 60 * 1000,
  weekly: 7 * 24 * 60 * 60 * 1000,
};

export function isBackupDue(
  frequency: BackupFrequency,
  lastBackupAt: string | null | undefined,
  nowMs: number = Date.now()
): boolean {
  if (frequency === 'off') return false;
  if (!lastBackupAt) return true;
  const lastMs = Date.parse(lastBackupAt);
  if (!Number.isFinite(lastMs)) return true;
  return nowMs - lastMs >= FREQUENCY_INTERVAL_MS[frequency];
}

export function countNotesAndChecklists(state: HengamPersistedState): number {
  let count = 0;
  for (const rec of Object.values(state.dayRecords)) {
    if (rec && (rec.note?.trim() || (rec.checklist && rec.checklist.length > 0))) {
      count += 1;
    }
  }
  return count;
}

export function createBackupSnapshot(
  state: HengamPersistedState,
  reason: BackupSnapshotMeta['reason'],
  appVersion: string,
  createdAt: string = new Date().toISOString()
): LocalBackupSnapshot {
  const normalized = normalizePersistedState(state);
  const stampId = `${reason}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id: stampId,
    schemaVersion: 2,
    createdAt,
    appVersion,
    reason,
    eventCount: normalized.events.length,
    noteCount: countNotesAndChecklists(normalized),
    occasionCount: normalized.customOccasions.length,
    state: normalized,
  };
}

function readLocalBackupStore(): LocalBackupSnapshot[] {
  try {
    const raw = localStorage.getItem(BACKUPS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LocalBackupSnapshot =>
        Boolean(item && typeof item === 'object' && item.id && item.state)
    );
  } catch {
    return [];
  }
}

function writeLocalBackupStore(list: LocalBackupSnapshot[]): void {
  try {
    localStorage.setItem(BACKUPS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Fallback: prune aggressively if storage quota is tight
    try {
      localStorage.setItem(BACKUPS_STORAGE_KEY, JSON.stringify(list.slice(0, 3)));
    } catch {
      // Ignore unrecoverable storage quota errors silently
    }
  }
}

export function saveBackupSnapshot(snapshot: LocalBackupSnapshot): LocalBackupSnapshot[] {
  const current = readLocalBackupStore().filter((item) => item.id !== snapshot.id);
  const next = [snapshot, ...current]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, MAX_LOCAL_SNAPSHOTS);
  writeLocalBackupStore(next);
  savePortableBackup(snapshot);
  return next;
}

export async function listAllBackupSnapshots(): Promise<LocalBackupSnapshot[]> {
  const local = readLocalBackupStore();
  const portable = await listPortableBackups();

  const map = new Map<string, LocalBackupSnapshot>();
  for (const item of local) {
    map.set(item.id, item);
  }
  for (const raw of portable) {
    const validated = validateBackupObject(raw);
    if (validated.valid && validated.snapshot && !map.has(validated.snapshot.id)) {
      map.set(validated.snapshot.id, validated.snapshot);
    }
  }

  return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function removeBackupSnapshot(id: string): LocalBackupSnapshot[] {
  const next = readLocalBackupStore().filter((item) => item.id !== id);
  writeLocalBackupStore(next);
  deletePortableBackup(id);
  return next;
}

export function validateBackupObject(raw: unknown): BackupValidationResult {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errorReason: 'invalid-structure' };
  }

  const obj = raw as Record<string, unknown>;
  // Format A: Full LocalBackupSnapshot wrapper
  if (obj.state && typeof obj.state === 'object') {
    const rawState = obj.state as Partial<HengamPersistedState>;
    if (
      !rawState.settings &&
      !Array.isArray(rawState.events) &&
      !rawState.dayRecords &&
      !Array.isArray(rawState.customOccasions)
    ) {
      return { valid: false, errorReason: 'invalid-structure' };
    }
    const normalized = normalizePersistedState(rawState);
    const createdAt =
      typeof obj.createdAt === 'string' && obj.createdAt
        ? obj.createdAt
        : new Date().toISOString();
    const appVersion =
      typeof obj.appVersion === 'string' && obj.appVersion ? obj.appVersion : '2.0.0';

    return {
      valid: true,
      snapshot: {
        id: typeof obj.id === 'string' && obj.id ? obj.id : `imported-${Date.now()}`,
        schemaVersion: 2,
        createdAt,
        appVersion,
        reason:
          obj.reason === 'auto' || obj.reason === 'pre-restore' ? obj.reason : 'manual',
        eventCount: normalized.events.length,
        noteCount: countNotesAndChecklists(normalized),
        occasionCount: normalized.customOccasions.length,
        state: normalized,
      },
    };
  }

  // Format B: Direct hengam-state.json export
  if (
    'settings' in obj ||
    Array.isArray(obj.events) ||
    ('dayRecords' in obj && typeof obj.dayRecords === 'object')
  ) {
    const normalized = normalizePersistedState(obj as Partial<HengamPersistedState>);
    return {
      valid: true,
      snapshot: {
        id: `imported-${Date.now()}`,
        schemaVersion: 2,
        createdAt: new Date().toISOString(),
        appVersion: '2.0.0',
        reason: 'manual',
        eventCount: normalized.events.length,
        noteCount: countNotesAndChecklists(normalized),
        occasionCount: normalized.customOccasions.length,
        state: normalized,
      },
    };
  }

  return { valid: false, errorReason: 'invalid-structure' };
}

export function parseAndValidateBackupFile(rawText: string): BackupValidationResult {
  try {
    const parsed = JSON.parse(rawText);
    return validateBackupObject(parsed);
  } catch {
    return { valid: false, errorReason: 'invalid-json' };
  }
}

export function triggerBackupFileDownload(snapshot: LocalBackupSnapshot): void {
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const datePart = snapshot.createdAt.slice(0, 10);
  a.href = url;
  a.download = `hengam-backup-${datePart}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
