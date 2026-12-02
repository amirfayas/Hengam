import { UpdateManifest } from '../types/calendar';

export const APP_VERSION = '1.0.0';

export function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

export interface UpdateCheckResult {
  status: 'up-to-date' | 'update-available' | 'offline';
  currentVersion: string;
  manifest?: UpdateManifest;
}

export async function checkGithubUpdate(repo: string): Promise<UpdateCheckResult> {
  const cleanRepo = repo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/$/, '');
  if (!cleanRepo || !cleanRepo.includes('/')) {
    return { status: 'offline', currentVersion: APP_VERSION };
  }

  // If running inside Electron Portable shell, prefer native silent updater IPC
  const desktopBridge = (window as unknown as {
    hengamDesktop?: {
      checkUpdate?: (repo: string) => Promise<UpdateCheckResult>;
    };
  }).hengamDesktop;

  if (desktopBridge?.checkUpdate) {
    try {
      return await desktopBridge.checkUpdate(cleanRepo);
    } catch {
      // fall through cleanly
    }
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const url = `https://raw.githubusercontent.com/${cleanRepo}/main/latest.json`;
    const res = await fetch(url, { cache: 'no-store', signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) {
      return { status: 'offline', currentVersion: APP_VERSION };
    }

    const manifest = (await res.json()) as UpdateManifest;
    if (manifest?.version && compareSemver(manifest.version, APP_VERSION) > 0) {
      return {
        status: 'update-available',
        currentVersion: APP_VERSION,
        manifest,
      };
    }

    return {
      status: 'up-to-date',
      currentVersion: APP_VERSION,
      manifest,
    };
  } catch {
    // Silent offline resilience: never surface noisy network errors
    return { status: 'offline', currentVersion: APP_VERSION };
  }
}
