const { app, BrowserWindow, ipcMain, Notification, nativeImage, session } = require('electron');
const path = require('path');
const fs = require('fs');
const {
  compareSemver,
  checkAndStageUpdate,
  schedulePortableSwapOnExit,
  refreshWindowsExplorerIcon,
} = require('./updater.cjs');
const { THEME_ICON_PALETTES, generateThemeIconPngBuffer } = require('./iconAdapter.cjs');

app.setName('Hengam');
if (process.platform === 'win32') {
  app.setAppUserModelId('com.amiralmasi.hengam');
}

let mainWindow = null;
let stagedUpdateInfo = null;
let swapScheduled = false;
let inFlightUpdatePromise = null;
let latestUpdateProgress = null;

function getLocalShellVersion() {
  try {
    const p = path.join(__dirname, 'shell.json');
    if (fs.existsSync(p)) {
      const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
      return Number(parsed.shellVersion) || 1;
    }
  } catch {
    // ignore
  }
  return 1;
}

function migrateLegacyPortableDataDirIfNeeded(userDataDir) {
  const portableDir = process.env.PORTABLE_EXECUTABLE_DIR;
  if (!portableDir) return;

  try {
    const legacyDir = path.join(portableDir, 'hengam-data');
    if (!fs.existsSync(legacyDir) || path.resolve(legacyDir) === path.resolve(userDataDir)) {
      return;
    }

    const legacyState = path.join(legacyDir, 'hengam-state.json');
    const targetState = path.join(userDataDir, 'hengam-state.json');
    if (fs.existsSync(legacyState) && !fs.existsSync(targetState)) {
      fs.copyFileSync(legacyState, targetState);
    }

    const legacyMarker = path.join(legacyDir, 'shell-icon-ver.txt');
    const targetMarker = path.join(userDataDir, 'shell-icon-ver.txt');
    if (fs.existsSync(legacyMarker) && !fs.existsSync(targetMarker)) {
      fs.copyFileSync(legacyMarker, targetMarker);
    }

    const legacyBackups = path.join(legacyDir, 'backups');
    if (fs.existsSync(legacyBackups)) {
      const targetBackups = path.join(userDataDir, 'backups');
      if (!fs.existsSync(targetBackups)) {
        fs.mkdirSync(targetBackups, { recursive: true });
      }
      for (const name of fs.readdirSync(legacyBackups)) {
        if (!name.endsWith('.json')) continue;
        const src = path.join(legacyBackups, name);
        const dst = path.join(targetBackups, name);
        if (!fs.existsSync(dst)) {
          fs.copyFileSync(src, dst);
        }
      }
    }
  } catch {
    // Ignore non-critical legacy migration issues
  }
}

function getPortableDataDir() {
  const userDataDir = app.getPath('userData');
  try {
    if (!fs.existsSync(userDataDir)) {
      fs.mkdirSync(userDataDir, { recursive: true });
    }
  } catch {
    // ignore mkdir errors
  }
  return userDataDir;
}

function getStateFilePath() {
  return path.join(getPortableDataDir(), 'hengam-state.json');
}

function getPortableBackupsDir() {
  const dir = path.join(getPortableDataDir(), 'backups');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function resolveBootEntry() {
  const builtinIndex = path.join(__dirname, '..', 'dist', 'index.html');
  const localShellVersion = getLocalShellVersion();
  const dataDir = getPortableDataDir();
  const overrideDir = path.join(dataDir, 'app-override');
  const overrideIndex = path.join(overrideDir, 'index.html');
  const overrideMeta = path.join(overrideDir, 'meta.json');

  try {
    if (fs.existsSync(overrideIndex) && fs.existsSync(overrideMeta)) {
      const meta = JSON.parse(fs.readFileSync(overrideMeta, 'utf8'));
      if (
        Number(meta.shellVersion) === localShellVersion &&
        meta.version &&
        compareSemver(meta.version, app.getVersion()) > 0
      ) {
        return {
          indexPath: overrideIndex,
          effectiveVersion: meta.version,
          isOverride: true,
          builtinIndex,
        };
      }
      fs.rmSync(overrideDir, { recursive: true, force: true });
    }
  } catch {
    // Fall back cleanly to built-in bundle
  }

  return {
    indexPath: builtinIndex,
    effectiveVersion: app.getVersion(),
    isOverride: false,
    builtinIndex,
  };
}

let activeVersion = app.getVersion();

function createWindow() {
  const boot = resolveBootEntry();
  activeVersion = boot.effectiveVersion;

  mainWindow = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 380,
    minHeight: 580,
    title: 'Hengam',
    icon: path.join(__dirname, 'icon.png'),
    autoHideMenuBar: true,
    backgroundColor: '#FAF7F1',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    try {
      const parsed = new URL(targetUrl);
      if (parsed.protocol !== 'file:') {
        event.preventDefault();
      }
    } catch {
      event.preventDefault();
    }
  });

  mainWindow.on('page-title-updated', (event) => {
    event.preventDefault();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setTitle('Hengam');
    }
  });

  mainWindow.once('ready-to-show', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setTitle('Hengam');
    }
  });

  mainWindow.loadFile(boot.indexPath, {
    query: { hengamVersion: boot.effectiveVersion },
  });

  if (boot.isOverride) {
    mainWindow.webContents.once('did-fail-load', () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        activeVersion = app.getVersion();
        mainWindow.loadFile(boot.builtinIndex, {
          query: { hengamVersion: activeVersion },
        });
      }
    });
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function refreshDesktopExecutableIconIfNeeded() {
  const targetExe = process.env.PORTABLE_EXECUTABLE_FILE;
  if (process.platform !== 'win32' || !targetExe) return;
  try {
    const markerPath = path.join(getPortableDataDir(), 'shell-icon-ver.txt');
    const currentShell = String(getLocalShellVersion());
    const savedShell = fs.existsSync(markerPath)
      ? fs.readFileSync(markerPath, 'utf8').trim()
      : '';
    if (savedShell !== currentShell) {
      fs.writeFileSync(markerPath, currentShell, 'utf8');
      refreshWindowsExplorerIcon(targetExe);
    }
  } catch {
    // ignore non-critical icon cache refresh errors
  }
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
      if (String(details.url).startsWith('file://')) {
        callback({
          responseHeaders: {
            ...details.responseHeaders,
            'Content-Security-Policy': [
              "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com https://raw.githubusercontent.com https://api.github.com https://objects.githubusercontent.com https://api.web3forms.com; object-src 'none'; base-uri 'self'",
            ],
          },
        });
        return;
      }
      callback({ responseHeaders: details.responseHeaders });
    });

    migrateLegacyPortableDataDirIfNeeded(getPortableDataDir());
    createWindow();
    refreshDesktopExecutableIconIfNeeded();

    ipcMain.handle('hengam:load-state', () => {
      try {
        const p = getStateFilePath();
        if (fs.existsSync(p)) {
          return JSON.parse(fs.readFileSync(p, 'utf8'));
        }
      } catch {
        // ignore corrupt/missing file
      }
      return null;
    });

    ipcMain.on('hengam:save-state', (_event, data) => {
      try {
        if (!data || typeof data !== 'object' || Array.isArray(data)) return;
        fs.writeFileSync(getStateFilePath(), JSON.stringify(data, null, 2), 'utf8');
      } catch {
        // ignore write errors
      }
    });

    ipcMain.on('hengam:save-backup', (_event, snapshot) => {
      try {
        if (!snapshot || typeof snapshot !== 'object' || !snapshot.id) return;
        const backupsDir = path.resolve(getPortableBackupsDir());
        const safeId = String(snapshot.id).replace(/[^a-zA-Z0-9_-]/g, '_');
        const filePath = path.resolve(backupsDir, `${safeId}.json`);
        if (!filePath.startsWith(backupsDir + path.sep)) return;
        fs.writeFileSync(filePath, JSON.stringify(snapshot, null, 2), 'utf8');

        const files = fs
          .readdirSync(backupsDir)
          .filter((name) => name.endsWith('.json'))
          .map((name) => ({
            name,
            mtime: fs.statSync(path.join(backupsDir, name)).mtimeMs,
          }))
          .sort((a, b) => b.mtime - a.mtime);

        if (files.length > 12) {
          for (const old of files.slice(12)) {
            if (!old.name.startsWith('pre-restore')) {
              fs.rmSync(path.join(backupsDir, old.name), { force: true });
            }
          }
        }
      } catch {
        // ignore backup write errors
      }
    });

    ipcMain.handle('hengam:list-backups', () => {
      try {
        const backupsDir = getPortableBackupsDir();
        const files = fs.readdirSync(backupsDir).filter((name) => name.endsWith('.json'));
        const list = [];
        for (const name of files) {
          try {
            const parsed = JSON.parse(fs.readFileSync(path.join(backupsDir, name), 'utf8'));
            list.push(parsed);
          } catch {
            // skip malformed file
          }
        }
        return list;
      } catch {
        return [];
      }
    });

    ipcMain.on('hengam:delete-backup', (_event, id) => {
      try {
        if (!id) return;
        const backupsDir = path.resolve(getPortableBackupsDir());
        const safeId = String(id).replace(/[^a-zA-Z0-9_-]/g, '_');
        const filePath = path.resolve(backupsDir, `${safeId}.json`);
        if (!filePath.startsWith(backupsDir + path.sep)) return;
        if (fs.existsSync(filePath)) {
          fs.rmSync(filePath, { force: true });
        }
      } catch {
        // ignore
      }
    });

    ipcMain.on('hengam:set-theme-icon', (_event, { themeId, enabled }) => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      try {
        if (!enabled || !(themeId in THEME_ICON_PALETTES)) {
          mainWindow.setIcon(path.join(__dirname, 'icon.png'));
          return;
        }
        const pngBuf = generateThemeIconPngBuffer(themeId, 64);
        const img = nativeImage.createFromBuffer(pngBuf);
        if (!img.isEmpty()) {
          mainWindow.setIcon(img);
        }
      } catch {
        // Ignore icon errors silently
      }
    });

    ipcMain.handle('hengam:check-update', async (_event, repo) => {
      if (inFlightUpdatePromise) {
        if (latestUpdateProgress && mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('hengam:update-progress', latestUpdateProgress);
        }
        return inFlightUpdatePromise;
      }

      latestUpdateProgress = null;
      inFlightUpdatePromise = (async () => {
        const localShellVersion = getLocalShellVersion();
        const dataDir = getPortableDataDir();
        const result = await checkAndStageUpdate(
          repo,
          activeVersion,
          localShellVersion,
          dataDir,
          (progress) => {
            latestUpdateProgress = progress.stage === 'downloading' ? progress : null;
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send('hengam:update-progress', progress);
            }
          },
          {
            stagedVersion: stagedUpdateInfo?.manifest?.version,
            stagedPath: stagedUpdateInfo?.stagedPath,
          }
        );

        if (result.status === 'update-available' && result.manifest) {
          if (result.updateMode === 'bundle') {
            activeVersion = result.manifest.version;
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send('hengam:update-ready', result.manifest);
            }
          } else if (result.stagedPath) {
            if (!result.alreadyStaged) {
              const prevStagedPath = stagedUpdateInfo?.stagedPath;
              if (prevStagedPath && prevStagedPath !== result.stagedPath) {
                fs.rmSync(prevStagedPath, { force: true });
              }
              stagedUpdateInfo = result;
              if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send('hengam:update-ready', result.manifest);
              }
            }
          }
        }

        return {
          status: result.status,
          currentVersion: activeVersion,
          manifest: result.manifest,
          reason: result.reason,
        };
      })().finally(() => {
        inFlightUpdatePromise = null;
        latestUpdateProgress = null;
      });

      return inFlightUpdatePromise;
    });

    ipcMain.handle('hengam:restart-app', () => {
      if (stagedUpdateInfo && stagedUpdateInfo.stagedPath && !swapScheduled) {
        swapScheduled = true;
        schedulePortableSwapOnExit(stagedUpdateInfo.stagedPath, true);
        app.quit();
        return;
      }
      app.releaseSingleInstanceLock();
      const portableExe = process.env.PORTABLE_EXECUTABLE_FILE;
      if (portableExe && fs.existsSync(portableExe)) {
        app.relaunch({ execPath: portableExe });
      } else {
        app.relaunch();
      }
      app.exit(0);
    });

    ipcMain.on('hengam:native-notify', (_event, payload) => {
      if (!payload || typeof payload !== 'object') return;
      const title = String(payload.title || '').slice(0, 140);
      const body = String(payload.body || '').slice(0, 400);
      if (title && Notification.isSupported()) {
        new Notification({ title, body, silent: true }).show();
      }
    });
  });

  app.on('will-quit', () => {
    if (stagedUpdateInfo && stagedUpdateInfo.stagedPath && !swapScheduled) {
      swapScheduled = true;
      schedulePortableSwapOnExit(stagedUpdateInfo.stagedPath, false);
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
