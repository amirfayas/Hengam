const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const https = require('https');
const { spawn } = require('child_process');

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
    https
      .get(url, { headers: { 'User-Agent': 'Hengam-Updater' } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirectsLeft > 0) {
          return resolve(downloadFile(res.headers.location, destPath, onProgress, redirectsLeft - 1));
        }
        if (res.statusCode !== 200) {
          return reject(new Error(`HTTP ${res.statusCode}`));
        }

        const totalBytes = parseInt(res.headers['content-length'] || '0', 10) || 0;
        let downloadedBytes = 0;
        let lastPercent = -1;
        let lastEmitAt = 0;

        const file = fs.createWriteStream(destPath);

        res.on('data', (chunk) => {
          downloadedBytes += chunk.length;
          if (typeof onProgress === 'function' && totalBytes > 0) {
            const pct = Math.min(96, Math.round((downloadedBytes / totalBytes) * 96));
            const now = Date.now();
            if (pct !== lastPercent && (now - lastEmitAt >= 90 || pct === 96)) {
              lastPercent = pct;
              lastEmitAt = now;
              onProgress(pct);
            }
          }
        });

        res.pipe(file);
        file.on('finish', () => file.close(() => resolve(destPath)));
        file.on('error', (err) => {
          fs.unlink(destPath, () => {});
          reject(err);
        });
      })
      .on('error', reject);
  });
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

function extractTarGz(tarGzPath, destDir) {
  const gz = fs.readFileSync(tarGzPath);
  const tar = zlib.gunzipSync(gz);
  const resolvedDest = path.resolve(destDir);
  fs.mkdirSync(resolvedDest, { recursive: true });

  let offset = 0;
  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512);
    offset += 512;
    if (header.every((b) => b === 0)) break;

    const rawName = header.subarray(0, 100).toString('utf8').replace(/\0.*$/, '');
    const rawPrefix = header.subarray(345, 500).toString('utf8').replace(/\0.*$/, '');
    const fullName = (rawPrefix ? `${rawPrefix}/${rawName}` : rawName).replace(/^\.\//, '');
    const sizeOctal = header.subarray(124, 136).toString('utf8').replace(/\0.*$/, '').trim();
    const size = parseInt(sizeOctal || '0', 8) || 0;
    const typeFlag = String.fromCharCode(header[156] || 48);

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

async function applyLightweightBundleUpdate(manifest, localShellVersion, dataDir, onProgress) {
  const tempArchive = path.join(os.tmpdir(), `hengam-app-${manifest.version}.tar.gz`);
  const nextDir = path.join(dataDir, 'app-override-next');
  const liveDir = path.join(dataDir, 'app-override');

  try {
    onProgress?.({ stage: 'downloading', version: manifest.version, percent: 0 });
    await downloadFile(manifest.bundleUrl, tempArchive, (pct) => {
      onProgress?.({ stage: 'downloading', version: manifest.version, percent: pct });
    });

    onProgress?.({ stage: 'downloading', version: manifest.version, percent: 97 });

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
  onProgress
) {
  try {
    const cleanRepo = String(repo || '').trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/$/, '');
    if (!cleanRepo.includes('/')) {
      return { status: 'offline' };
    }

    const manifestUrl = `https://raw.githubusercontent.com/${cleanRepo}/main/latest.json`;
    const res = await fetch(manifestUrl, { cache: 'no-store' });
    if (!res.ok) return { status: 'offline' };

    const manifest = await res.json();
    if (!manifest || !manifest.version || compareSemver(manifest.version, currentVersion) <= 0) {
      return { status: 'up-to-date', manifest };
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

    // 2. Full portable .exe fallback (only when Electron shell / icon changes)
    if (!manifest.downloadUrl || !process.env.PORTABLE_EXECUTABLE_FILE) {
      onProgress?.({ stage: 'error', version: manifest.version, percent: 0 });
      return { status: 'offline' };
    }

    onProgress?.({ stage: 'downloading', version: manifest.version, percent: 0 });
    const tempExe = path.join(os.tmpdir(), `Hengam-Update-${manifest.version}.exe`);
    await downloadFile(manifest.downloadUrl, tempExe, (pct) => {
      onProgress?.({ stage: 'downloading', version: manifest.version, percent: pct });
    });

    onProgress?.({ stage: 'downloading', version: manifest.version, percent: 98 });

    if (manifest.sha256) {
      const actualHash = await computeSha256(tempExe);
      if (actualHash !== manifest.sha256.toLowerCase()) {
        fs.unlinkSync(tempExe);
        onProgress?.({ stage: 'error', version: manifest.version, percent: 0 });
        return { status: 'offline' };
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
    return { status: 'offline' };
  }
}

function schedulePortableSwapOnExit(stagedExePath) {
  const targetExe = process.env.PORTABLE_EXECUTABLE_FILE;
  if (!targetExe || !fs.existsSync(stagedExePath) || process.platform !== 'win32') {
    return;
  }

  const scriptPath = path.join(os.tmpdir(), `hengam-swap-${Date.now()}.cmd`);
  const scriptContent = [
    '@echo off',
    'timeout /t 2 /nobreak > nul',
    `:retry`,
    `move /y "${stagedExePath}" "${targetExe}" > nul 2>&1`,
    'if errorlevel 1 (',
    '  timeout /t 1 /nobreak > nul',
    '  goto retry',
    ')',
    'ie4uinit.exe -show > nul 2>&1',
    `del "%~f0"`,
  ].join('\r\n');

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
};
