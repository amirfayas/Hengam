import { ActiveThemeId } from '../types/calendar';
import { checkGithubUpdate, UpdateCheckResult } from '../services/updater';

export type RuntimePlatform = 'windows-portable' | 'android' | 'ios' | 'web';

interface DesktopBridge {
  isDesktop?: boolean;
  restartApp?: () => Promise<void>;
  setThemeIcon?: (themeId: string, enabled: boolean) => void;
  nativeNotify?: (title: string, body: string) => void;
  saveBackupSnapshot?: (snapshot: unknown) => void;
  listBackupSnapshots?: () => Promise<unknown[]>;
  deleteBackupSnapshot?: (id: string) => void;
}

function getDesktopBridge(): DesktopBridge | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { hengamDesktop?: DesktopBridge }).hengamDesktop;
}

export function detectRuntimePlatform(): RuntimePlatform {
  if (typeof window === 'undefined') return 'web';
  if (getDesktopBridge()?.isDesktop) return 'windows-portable';
  const cap = (window as unknown as { Capacitor?: { getPlatform?: () => string } }).Capacitor;
  const capPlat = cap?.getPlatform?.();
  if (capPlat === 'android') return 'android';
  if (capPlat === 'ios') return 'ios';
  if (typeof navigator !== 'undefined') {
    const ua = navigator.userAgent || '';
    if (/Android/i.test(ua)) return 'android';
    if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  }
  return 'web';
}

export function isWindowsPortableRuntime(): boolean {
  return detectRuntimePlatform() === 'windows-portable';
}

export function applyDesktopThemeIcon(themeId: ActiveThemeId, enabled: boolean): void {
  const bridge = getDesktopBridge();
  bridge?.setThemeIcon?.(themeId, enabled);
}

export async function restartApplication(): Promise<void> {
  const bridge = getDesktopBridge();
  if (bridge?.restartApp) {
    await bridge.restartApp();
    return;
  }
  if (typeof window !== 'undefined') {
    window.location.reload();
  }
}

export async function checkUpdatesForPlatform(repo: string): Promise<UpdateCheckResult> {
  return checkGithubUpdate(repo);
}

export function sendPlatformNotification(title: string, body: string): void {
  const bridge = getDesktopBridge();
  if (bridge?.nativeNotify) {
    bridge.nativeNotify(title, body);
  }
}

export function savePortableBackup(snapshot: unknown): void {
  const bridge = getDesktopBridge();
  bridge?.saveBackupSnapshot?.(snapshot);
}

export async function listPortableBackups(): Promise<unknown[]> {
  const bridge = getDesktopBridge();
  if (!bridge?.listBackupSnapshots) return [];
  try {
    const res = await bridge.listBackupSnapshots();
    return Array.isArray(res) ? res : [];
  } catch {
    return [];
  }
}

export function deletePortableBackup(id: string): void {
  const bridge = getDesktopBridge();
  bridge?.deleteBackupSnapshot?.(id);
}

