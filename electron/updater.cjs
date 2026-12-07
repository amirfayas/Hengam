const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const https = require('https');
const { spawn } = require('child_process');

const SAFE_REPO_REGEX = /^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/;
const SAFE_SEMVER_REGEX = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const TRUSTED_UPDATE_HOSTS = new Set([
  'github.com',
  'raw.githubusercontent.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
]);

function isTrustedUpdateHttpsUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl));
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return TRUSTED_UPDATE_HOSTS.has(host) || host.endsWith('.githubusercontent.com');
  } catch {
    return false;
  }
}

function compareSemver(a, b) {
  const pa = String(a).replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

function downloadFile(url, destPath, onProgress, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    if (!isTrustedUpdateHttpsUrl(url)) {
      return reject(new Error('Untrusted update URL'));
    }

    let settled = false;
    const finishError = (err) => {
      if (settled) return;
      settled = true;
      fs.unlink(destPath, () => {});
      reject(err);
    };
    const finishOk = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    const req = https.get(url, { headers: { 'User-Agent': 'Hengam-Updater' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirectsLeft > 0) {
        const nextUrl = new URL(res.headers.location, url).toString();
        res.resume();
        settled = true;
        return resolve(downloadFile(nextUrl, destPath, onProgress, redirectsLeft - 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return finishError(new Error(`HTTP ${res.statusCode}`));
      }

      const totalBytes = parseInt(res.headers['content-length'] || '0', 10) || 0;
      const startedAt = Date.now();
      let downloadedBytes = 0;
      let lastPercent = -1;
      let lastEmitAt = 0;

      const file = fs.createWriteStream(destPath);

      res.on('data', (chunk) => {
        downloadedBytes += chunk.length;
        if (typeof onProgress === 'function') {
          const now = Date.now();
          let pct = lastPercent < 0 ? 1 : lastPercent;
          if (totalBytes > 0) {
            pct = Math.min(96, Math.round((downloadedBytes / totalBytes) * 96));
          } else if (now - lastEmitAt >= 200) {
            pct = Math.min(90, Math.max(5, lastPercent < 0 ? 5 : lastPercent + 3));
          }

          let etaSeconds = null;
          const elapsedSec = (now - startedAt) / 1000;
          if (totalBytes > 0 && elapsedSec >= 0.7 && downloadedBytes >= 16384) {
            const bytesPerSec = downloadedBytes / elapsedSec;
            if (bytesPerSec > 0) {
              etaSeconds = Math.max(1, Math.round((totalBytes - downloadedBytes) / bytesPerSec));
            }
          }

          if (pct !== lastPercent || now - lastEmitAt >= 300 || pct === 96) {
            lastPercent = pct;
            lastEmitAt = now;
            onProgress({
              percent: pct,
              etaSeconds,
              downloadedBytes,
              totalBytes,
            });
          }
        }
      });

      res.on('aborted', () => {
        file.destroy();
        finishError(new Error('Download aborted'));
      });

      res.on('error', (err) => {
        file.destroy();
        finishError(err);
      });

      res.pipe(file);
      file.on('finish', () => {
        file.close(() => {
          if (totalBytes > 0 && downloadedBytes < totalBytes) {
            return finishError(new Error('Incomplete download'));
          }
          finishOk(destPath);
        });
      });
      file.on('error', (err) => {
        res.destroy();
        finishError(err);
      });
    });

    req.setTimeout(60000, () => {
      req.destroy(new Error('Download timeout'));
    });
    req.on('error', finishError);
  });
}

async function downloadFileWithRetry(url, destPath, onProgress, attempts = 2) {
  let lastErr;
  for (let i = 0; i < attempts; i += 1) {
    try {
      return await downloadFile(url, destPath, onProgress);
    } catch (err) {
      lastErr = err;
      if (i + 1 < attempts) {
        await new Promise((r) => setTimeout(r, 900));
      }
    }
  }
  throw lastErr || new Error('Download failed');
}

function computeSha256(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex').toLowerCase()));
    stream.on('error', reject);
  });
}

function parsePaxPath(paxBuffer) {
  const text = paxBuffer.toString('utf8');
  for (const line of text.split('\n')) {
    const eq = line.indexOf('=');
    if (eq > 0) {
      const sp = line.indexOf(' ');
      if (sp > 0 && sp < eq) {
        const key = line.slice(sp + 1, eq);
        if (key === 'path') {
          return line.slice(eq + 1);
        }
      }
    }
  }
  return null;
}

function extractTarGz(tarGzPath, destDir) {
  const gz = fs.readFileSync(tarGzPath);
  const tar = zlib.gunzipSync(gz);
  const resolvedDest = path.resolve(destDir);
  fs.mkdirSync(resolvedDest, { recursive: true });

  let offset = 0;
  let nextLongName = null;

  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512);
    offset += 512;
    if (header.every((b) => b === 0)) break;

    const rawName = header.subarray(0, 100).toString('utf8').replace(/\0.*$/, '');
    const rawPrefix = header.subarray(345, 500).toString('utf8').replace(/\0.*$/, '');
    const sizeOctal = header.subarray(124, 136).toString('utf8').replace(/\0.*$/, '').trim();
    const size = parseInt(sizeOctal || '0', 8) || 0;
    const typeFlag = String.fromCharCode(header[156] || 48);

    if (typeFlag === 'L') {
      nextLongName = tar.subarray(offset, offset + size).toString('utf8').replace(/\0.*$/, '');
      offset += Math.ceil(size / 512) * 512;
      continue;
    }

    if (typeFlag === 'x') {
      const paxPath = parsePaxPath(tar.subarray(offset, offset + size));
      if (paxPath) nextLongName = paxPath;
      offset += Math.ceil(size / 512) * 512;
      continue;
    }

    if (typeFlag === 'g') {
      offset += Math.ceil(size / 512) * 512;
      continue;
    }

    const fullName = (
      nextLongName || (rawPrefix ? `${rawPrefix}/${rawName}` : rawName)
    ).replace(/^\.\//, '');
    nextLongName = null;

    const safeRel = path.normalize(fullName);
    const outPath = path.resolve(resolvedDest, safeRel);
    const isInside =
      outPath === resolvedDest || outPath.startsWith(resolvedDest + path.sep);

    if (!safeRel || safeRel === '.' || !isInside) {
      offset += Math.ceil(size / 512) * 512;
      continue;
    }

    if (typeFlag === '5') {
      fs.mkdirSync(outPath, { recursive: true });
    } else if (typeFlag === '0' || typeFlag === '\0') {
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, tar.subarray(offset, offset + size));
    }

    offset += Math.ceil(size / 512) * 512;
  }
}

async function fetchJsonWithTimeout(url, headers = {}, timeoutMs = 10000, attempts = 2) {
  for (let i = 0; i < attempts; i += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        cache: 'no-store',
        headers: {
          'User-Agent': 'Hengam-Updater',
          ...headers,
        },
        signal: controller.signal,
      });
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // retry once below
    } finally {
      clearTimeout(timeout);
    }
    if (i + 1 < attempts) {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  return null;
}

async function fetchManifestFromReleasesApi(cleanRepo) {
  const rel = await fetchJsonWithTimeout(
    `https://api.github.com/repos/${cleanRepo}/releases/latest`,
    { Accept: 'application/vnd.github+json' },
    10000
  );
  if (!rel || !rel.tag_name) return null;

  const version = String(rel.tag_name).replace(/^v/i, '').trim();
  if (!/^\d+\.\d+\.\d+/.test(version)) return null;

  const assets = Array.isArray(rel.assets) ? rel.assets : [];
  const manifestAsset = assets.find((a) => a && a.name === 'latest.json' && a.browser_download_url);
  if (manifestAsset) {
    const exactManifest = await fetchJsonWithTimeout(manifestAsset.browser_download_url, {}, 10000);
    if (exactManifest && exactManifest.version) {
      return exactManifest;
    }
  }

  const exeAsset = assets.find(
    (a) => a && typeof a.name === 'string' && a.name.toLowerCase().endsWith('.exe') && a.browser_download_url
  );
  const bundleAsset = assets.find(
    (a) => a && typeof a.name === 'string' && a.name.toLowerCase().endsWith('.tar.gz') && a.browser_download_url
  );
  if (!exeAsset) return null;

  return {
    version,
    releaseDate: rel.published_at ? String(rel.published_at).slice(0, 10) : '',
    downloadUrl: exeAsset.browser_download_url,
    bundleUrl: bundleAsset ? bundleAsset.browser_download_url : undefined,
    notesEn: rel.body || '',
    notesFa: '',
    shellVersion: -1,
  };
}

async function applyLightweightBundleUpdate(manifest, localShellVersion, dataDir, onProgress) {
  if (!SAFE_SEMVER_REGEX.test(String(manifest.version || ''))) {
    return null;
  }
  const safeVer = String(manifest.version).replace(/[^0-9A-Za-z.-]/g, '');
  const tempArchive = path.join(os.tmpdir(), `hengam-app-${safeVer}-${Date.now()}.tar.gz`);
  const nextDir = path.join(dataDir, 'app-override-next');
  const liveDir = path.join(dataDir, 'app-override');

  try {
    onProgress?.({ stage: 'downloading', version: manifest.version, percent: 0, etaSeconds: null });
    await downloadFileWithRetry(manifest.bundleUrl, tempArchive, (info) => {
      onProgress?.({
        stage: 'downloading',
        version: manifest.version,
        percent: info.percent,
        etaSeconds: info.etaSeconds,
        downloadedBytes: info.downloadedBytes,
        totalBytes: info.totalBytes,
      });
    });

    onProgress?.({ stage: 'downloading', version: manifest.version, percent: 97, etaSeconds: 1 });

    if (manifest.bundleSha256) {
      const actualHash = await computeSha256(tempArchive);
      if (actualHash !== manifest.bundleSha256.toLowerCase()) {
        fs.rmSync(tempArchive, { force: true });
        return null;
      }
    }

    fs.rmSync(nextDir, { recursive: true, force: true });
    extractTarGz(tempArchive, nextDir);
    fs.rmSync(tempArchive, { force: true });

    if (!fs.existsSync(path.join(nextDir, 'index.html'))) {
      fs.rmSync(nextDir, { recursive: true, force: true });
      return null;
    }

    fs.writeFileSync(
      path.join(nextDir, 'meta.json'),
      JSON.stringify({ version: manifest.version, shellVersion: localShellVersion }, null, 2),
      'utf8'
    );

    fs.rmSync(liveDir, { recursive: true, force: true });
    fs.renameSync(nextDir, liveDir);

    onProgress?.({ stage: 'done', version: manifest.version, percent: 100 });

    return {
      status: 'update-available',
      updateMode: 'bundle',
      manifest,
      stagedPath: null,
    };
  } catch {
    fs.rmSync(tempArchive, { force: true });
    fs.rmSync(nextDir, { recursive: true, force: true });
    return null;
  }
}

async function checkAndStageUpdate(
  repo,
  currentVersion,
  localShellVersion = 1,
  dataDir = os.tmpdir(),
  onProgress,
  options = {}
) {
  try {
    const cleanRepo = String(repo || '').trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/$/, '');
    if (!SAFE_REPO_REGEX.test(cleanRepo)) {
      return { status: 'offline' };
    }

    const manifestUrl = `https://raw.githubusercontent.com/${cleanRepo}/main/latest.json?t=${Date.now()}`;
    let manifest = await fetchJsonWithTimeout(manifestUrl, {}, 10000);

    // Fallback to GitHub Releases API if raw latest.json is unreachable or lagging behind latest release
    if (!manifest || !manifest.version || compareSemver(manifest.version, currentVersion) <= 0) {
      const apiManifest = await fetchManifestFromReleasesApi(cleanRepo);
      if (
        apiManifest &&
        apiManifest.version &&
        (!manifest || !manifest.version || compareSemver(apiManifest.version, manifest.version) > 0)
      ) {
        manifest = apiManifest;
      }
    }

    if (!manifest || !manifest.version || !SAFE_SEMVER_REGEX.test(String(manifest.version))) {
      return { status: 'offline', reason: 'manifest-unreachable' };
    }

    if (compareSemver(manifest.version, currentVersion) <= 0) {
      return { status: 'up-to-date', manifest };
    }

    // Reuse already-staged portable .exe if same version is already ready on disk
    if (
      options &&
      options.stagedVersion &&
      compareSemver(manifest.version, options.stagedVersion) <= 0 &&
      options.stagedPath &&
      fs.existsSync(options.stagedPath)
    ) {
      return {
        status: 'update-available',
        updateMode: 'full',
        manifest,
        stagedPath: options.stagedPath,
        alreadyStaged: true,
      };
    }

    // 1. Smart fast path: If Electron shell didn't change, download only the ~1.7 MB app bundle
    if (
      manifest.bundleUrl &&
      Number(manifest.shellVersion) === Number(localShellVersion)
    ) {
      const bundleResult = await applyLightweightBundleUpdate(
        manifest,
        localShellVersion,
        dataDir,
        onProgress
      );
      if (bundleResult) {
        return bundleResult;
      }
    }

    // 2. Full portable .exe fallback (when Electron shell / icon changes or bundle update fails)
    if (!manifest.downloadUrl || !process.env.PORTABLE_EXECUTABLE_FILE) {
      onProgress?.({ stage: 'error', version: manifest.version, percent: 0 });
      return {
        status: 'offline',
        reason: !process.env.PORTABLE_EXECUTABLE_FILE ? 'not-portable' : 'missing-url',
      };
    }

    onProgress?.({ stage: 'downloading', version: manifest.version, percent: 0, etaSeconds: null });
    const safeVer = String(manifest.version).replace(/[^0-9A-Za-z.-]/g, '');
    const tempExe = path.join(os.tmpdir(), `Hengam-Update-${safeVer}-${Date.now()}.exe`);
    await downloadFileWithRetry(manifest.downloadUrl, tempExe, (info) => {
      onProgress?.({
        stage: 'downloading',
        version: manifest.version,
        percent: info.percent,
        etaSeconds: info.etaSeconds,
        downloadedBytes: info.downloadedBytes,
        totalBytes: info.totalBytes,
      });
    });

    onProgress?.({ stage: 'downloading', version: manifest.version, percent: 98, etaSeconds: 1 });

    if (manifest.sha256) {
      const actualHash = await computeSha256(tempExe);
      if (actualHash !== manifest.sha256.toLowerCase()) {
        fs.rmSync(tempExe, { force: true });
        onProgress?.({ stage: 'error', version: manifest.version, percent: 0 });
        return { status: 'offline', reason: 'hash-mismatch' };
      }
    }

    onProgress?.({ stage: 'done', version: manifest.version, percent: 100 });

    return {
      status: 'update-available',
      updateMode: 'full',
      manifest,
      stagedPath: tempExe,
    };
  } catch {
    onProgress?.({ stage: 'error', version: '', percent: 0 });
    return { status: 'offline', reason: 'network-error' };
  }
}

function buildIconRefreshPsContent(deleteSelf = false) {
  return [
    'param([string]$TargetPath)',
    'try {',
    '  if ($TargetPath -and (Test-Path -LiteralPath $TargetPath)) {',
    '    (Get-Item -LiteralPath $TargetPath).LastWriteTime = Get-Date',
    '  }',
    '  Add-Type -TypeDefinition @"',
    'using System;',
    'using System.Runtime.InteropServices;',
    'public static class HengamShellNotify {',
    '  [DllImport("shell32.dll", CharSet = CharSet.Unicode)]',
    '  public static extern void SHChangeNotify(int wEventId, int uFlags, IntPtr dwItem1, IntPtr dwItem2);',
    '}',
    '"@ -ErrorAction SilentlyContinue',
    '  if ($TargetPath) {',
    '    $ptr = [System.Runtime.InteropServices.Marshal]::StringToHGlobalUni($TargetPath)',
    '    try {',
    '      [HengamShellNotify]::SHChangeNotify(0x00002000, 0x0005, $ptr, [IntPtr]::Zero)',
    '    } finally {',
    '      [System.Runtime.InteropServices.Marshal]::FreeHGlobal($ptr)',
    '    }',
    '  }',
    '  [HengamShellNotify]::SHChangeNotify(0x08000000, 0x0000, [IntPtr]::Zero, [IntPtr]::Zero)',
    '} catch {}',
    deleteSelf ? 'try { Remove-Item -LiteralPath $PSCommandPath -Force -ErrorAction SilentlyContinue } catch {}' : '',
  ]
    .filter(Boolean)
    .join('\r\n');
}

function refreshWindowsExplorerIcon(targetExePath) {
  if (process.platform !== 'win32' || !targetExePath || !fs.existsSync(targetExePath)) {
    return;
  }
  try {
    const ieClear = spawn('ie4uinit.exe', ['-ClearIconCache'], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    ieClear.unref();
  } catch {
    // ignore
  }
  try {
    const psPath = path.join(os.tmpdir(), `hengam-icon-refresh-${Date.now()}.ps1`);
    fs.writeFileSync(psPath, buildIconRefreshPsContent(true), 'utf8');
    const psChild = spawn(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-WindowStyle',
        'Hidden',
        '-File',
        psPath,
        targetExePath,
      ],
      {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      }
    );
    psChild.unref();
  } catch {
    // ignore
  }
}

function schedulePortableSwapOnExit(stagedExePath, relaunchAfterSwap = false) {
  const targetExe = process.env.PORTABLE_EXECUTABLE_FILE;
  if (!targetExe || !fs.existsSync(stagedExePath) || process.platform !== 'win32') {
    return;
  }

  const stamp = Date.now();
  const scriptPath = path.join(os.tmpdir(), `hengam-swap-${stamp}.cmd`);
  const psPath = path.join(os.tmpdir(), `hengam-icon-${stamp}.ps1`);
  fs.writeFileSync(psPath, buildIconRefreshPsContent(false), 'utf8');

  const relaunchLine = relaunchAfterSwap ? `start "" "${targetExe}"` : '';
  const scriptContent = [
    '@echo off',
    'chcp 65001 > nul',
    'set tries=0',
    'timeout /t 2 /nobreak > nul',
    ':retry',
    `move /y "${stagedExePath}" "${targetExe}" > nul 2>&1`,
    'if errorlevel 1 (',
    '  set /a tries+=1',
    '  if %tries% geq 45 goto cleanup',
    '  timeout /t 1 /nobreak > nul',
    '  goto retry',
    ')',
    'ie4uinit.exe -ClearIconCache > nul 2>&1',
    'ie4uinit.exe -show > nul 2>&1',
    `powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File "${psPath}" "${targetExe}" > nul 2>&1`,
    relaunchLine,
    ':cleanup',
    `del /f /q "${psPath}" > nul 2>&1`,
    'del "%~f0"',
  ]
    .filter(Boolean)
    .join('\r\n');

  fs.writeFileSync(scriptPath, scriptContent, 'utf8');
  const child = spawn('cmd.exe', ['/c', scriptPath], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  });
  child.unref();
}

module.exports = {
  compareSemver,
  checkAndStageUpdate,
  schedulePortableSwapOnExit,
  refreshWindowsExplorerIcon,
  extractTarGz,
};
