import { Language, UpdateManifest } from '../types/calendar';
import { localizeDigits, TRANSLATIONS } from '../i18n/translations';

export const APP_VERSION = '2.0.5';

export function getEffectiveAppVersion(): string {
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('hengamVersion');
    if (param && /^\d+\.\d+\.\d+/.test(param)) {
      return param;
    }
  }
  return APP_VERSION;
}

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
  reason?: string;
}

export function formatUpdateEtaText(
  etaSeconds: number | null | undefined,
  lang: Language
): string {
  const t = TRANSLATIONS[lang];
  if (etaSeconds == null || !Number.isFinite(etaSeconds) || etaSeconds <= 0) {
    return t.etaCalculating;
  }
  const rounded = Math.max(1, Math.round(etaSeconds));
  if (rounded < 60) {
    return `${localizeDigits(rounded, lang)} ${t.etaRemainingSeconds}`;
  }
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  if (secs === 0 || mins >= 5) {
    return `${localizeDigits(mins, lang)} ${t.etaRemainingMinutes}`;
  }
  return lang === 'fa'
    ? `${localizeDigits(mins, lang)} د و ${localizeDigits(secs, lang)} ث مانده`
    : `${mins}m ${secs}s left`;
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 6000): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { cache: 'no-store', signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

interface GithubReleaseResponse {
  tag_name?: string;
  published_at?: string;
  body?: string;
  assets?: Array<{ name?: string; browser_download_url?: string }>;
}

async function fetchLatestManifestFromReleasesApi(
  cleanRepo: string
): Promise<UpdateManifest | null> {
  const rel = await fetchJsonWithTimeout<GithubReleaseResponse>(
    `https://api.github.com/repos/${cleanRepo}/releases/latest`
  );
  if (!rel?.tag_name) return null;

  const version = rel.tag_name.replace(/^v/i, '').trim();
  if (!/^\d+\.\d+\.\d+/.test(version)) return null;

  const assets = Array.isArray(rel.assets) ? rel.assets : [];
  const manifestAsset = assets.find((a) => a.name === 'latest.json' && a.browser_download_url);
  if (manifestAsset?.browser_download_url) {
    const exactManifest = await fetchJsonWithTimeout<UpdateManifest>(
      manifestAsset.browser_download_url
    );
    if (exactManifest?.version) {
      return exactManifest;
    }
  }

  const exeAsset = assets.find(
    (a) => a.name?.toLowerCase().endsWith('.exe') && a.browser_download_url
  );
  const bundleAsset = assets.find(
    (a) => a.name?.toLowerCase().endsWith('.tar.gz') && a.browser_download_url
  );
  if (!exeAsset?.browser_download_url) return null;

  return {
    version,
    releaseDate: rel.published_at ? rel.published_at.slice(0, 10) : '',
    downloadUrl: exeAsset.browser_download_url,
    bundleUrl: bundleAsset?.browser_download_url,
    notesEn: rel.body || '',
    notesFa: '',
  };
}

export async function checkGithubUpdate(repo: string): Promise<UpdateCheckResult> {
  const activeVersion = getEffectiveAppVersion();
  const cleanRepo = repo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/$/, '');
  if (!cleanRepo || !cleanRepo.includes('/')) {
    return { status: 'offline', currentVersion: activeVersion };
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

  const rawUrl = `https://raw.githubusercontent.com/${cleanRepo}/main/latest.json?t=${Date.now()}`;
  let manifest = await fetchJsonWithTimeout<UpdateManifest>(rawUrl);

  // Fallback to GitHub Releases API if raw latest.json is unreachable or lagging behind latest release
  if (!manifest?.version || compareSemver(manifest.version, activeVersion) <= 0) {
    const apiManifest = await fetchLatestManifestFromReleasesApi(cleanRepo);
    if (
      apiManifest?.version &&
      (!manifest?.version || compareSemver(apiManifest.version, manifest.version) > 0)
    ) {
      manifest = apiManifest;
    }
  }

  if (!manifest?.version) {
    return { status: 'offline', currentVersion: activeVersion };
  }

  if (compareSemver(manifest.version, activeVersion) > 0) {
    return {
      status: 'update-available',
      currentVersion: activeVersion,
      manifest,
    };
  }

  return {
    status: 'up-to-date',
    currentVersion: activeVersion,
    manifest,
  };
}
