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
    const req = https.get(url, { headers: { 'User-Agent': 'Hengam-Updater' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirectsLeft > 0) {
        const nextUrl = new URL(res.headers.location, url).toString();
        res.resume();
        return resolve(downloadFile(nextUrl, destPath, onProgress, redirectsLeft - 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode}`));
      }

      const totalBytes = parseInt(res.headers['content-length'] || '0', 10) || 0;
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
            pct = Math.min(90, Math.max(5, (lastPercent < 0 ? 5 : lastPercent + 3)));
          }
          if (pct !== lastPercent && (now - lastEmitAt >= 90 || pct === 96)) {
            lastPercent = pct;
            lastEmitAt = now;
            onProgress(pct);
          }
        }
      });

      res.on('aborted', () => {
        file.destroy();
        fs.unlink(destPath, () => {});
        reject(new Error('Download aborted'));
      });

      res.on('error', (err) => {
        file.destroy();
        fs.unlink(destPath, () => {});
        reject(err);
      });

      res.pipe(file);
      file.on('finish', () => {
        file.close(() => {
          if (totalBytes > 0 && downloadedBytes < totalBytes) {
            fs.unlink(destPath, () => {});
            return reject(new Error('Incomplete download'));
          }
          resolve(destPath);
        });
      });
      file.on('error', (err) => {
        fs.unlink(destPath, () => {});
        reject(err);
      });
    });

    req.setTimeout(35000, () => {
      req.destroy(new Error('Download timeout'));
    });
    req.on('error', reject);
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
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const cleanRepo = String(repo || '').trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/$/, '');
    if (!cleanRepo.includes('/')) {
      return { status: 'offline' };
    }

    const manifestUrl = `https://raw.githubusercontent.com/${cleanRepo}/main/latest.json`;
    const res = await fetch(manifestUrl, { cache: 'no-store', signal: controller.signal });
    clearTimeout(timeout);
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
    clearTimeout(timeout);
    onProgress?.({ stage: 'error', version: '', percent: 0 });
    return { status: 'offline' };
  }
}

function schedulePortableSwapOnExit(stagedExePath, relaunchAfterSwap = false) {
  const targetExe = process.env.PORTABLE_EXECUTABLE_FILE;
  if (!targetExe || !fs.existsSync(stagedExePath) || process.platform !== 'win32') {
    return;
  }

  const scriptPath = path.join(os.tmpdir(), `hengam-swap-${Date.now()}.cmd`);
  const relaunchLine = relaunchAfterSwap ? `start "" "${targetExe}"` : '';
  const scriptContent = [
    '@echo off',
    'set tries=0',
    'timeout /t 2 /nobreak > nul',
    `:retry`,
    `move /y "${stagedExePath}" "${targetExe}" > nul 2>&1`,
    'if errorlevel 1 (',
    '  set /a tries+=1',
    '  if %tries% geq 45 goto cleanup',
    '  timeout /t 1 /nobreak > nul',
    '  goto retry',
    ')',
    'ie4uinit.exe -show > nul 2>&1',
    relaunchLine,
    ':cleanup',
    `del "%~f0"`,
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
  extractTarGz,
};
