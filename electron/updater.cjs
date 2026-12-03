const fs = require('fs');
const os = require('os');
const path = require('path');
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

function downloadFile(url, destPath, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    https
      .get(url, { headers: { 'User-Agent': 'Hengam-Updater' } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirectsLeft > 0) {
          return resolve(downloadFile(res.headers.location, destPath, redirectsLeft - 1));
        }
        if (res.statusCode !== 200) {
          return reject(new Error(`HTTP ${res.statusCode}`));
        }
        const file = fs.createWriteStream(destPath);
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

async function checkAndStageUpdate(repo, currentVersion) {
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

    if (!manifest.downloadUrl || !process.env.PORTABLE_EXECUTABLE_FILE) {
      return { status: 'update-available', manifest, stagedPath: null };
    }

    const tempExe = path.join(os.tmpdir(), `Hengam-Update-${manifest.version}.exe`);
    await downloadFile(manifest.downloadUrl, tempExe);

    if (manifest.sha256) {
      const actualHash = await computeSha256(tempExe);
      if (actualHash !== manifest.sha256.toLowerCase()) {
        fs.unlinkSync(tempExe);
        return { status: 'offline' };
      }
    }

    return { status: 'update-available', manifest, stagedPath: tempExe };
  } catch {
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
  checkAndStageUpdate,
  schedulePortableSwapOnExit,
};
