const { app, BrowserWindow, ipcMain, Notification } = require('electron');
const path = require('path');
const fs = require('fs');
const {
  compareSemver,
  checkAndStageUpdate,
  schedulePortableSwapOnExit,
} = require('./updater.cjs');

let mainWindow = null;
let stagedUpdateInfo = null;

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

function getPortableDataDir() {
  const portableDir = process.env.PORTABLE_EXECUTABLE_DIR;
  if (portableDir) {
    try {
      const dir = path.join(portableDir, 'hengam-data');
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.accessSync(dir, fs.constants.W_OK);
      return dir;
    } catch {
      // Fall back to userData if exe directory is read-only
    }
  }
  return app.getPath('userData');
}

function getStateFilePath() {
  return path.join(getPortableDataDir(), 'hengam-state.json');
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
      // Stale override (e.g. full .exe already upgraded past override) -> clean up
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
    width: 1280,
    height: 840,
    minWidth: 420,
    minHeight: 580,
    title: 'هنگام | Hengam',
    icon: path.join(__dirname, 'icon.png'),
    autoHideMenuBar: true,
    backgroundColor: '#F8F9FB',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(boot.indexPath, {
    query: { hengamVersion: boot.effectiveVersion },
  });

  // Safety fallback if an overridden bundle ever fails to load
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
    createWindow();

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
        fs.writeFileSync(getStateFilePath(), JSON.stringify(data, null, 2), 'utf8');
      } catch {
        // ignore write errors
      }
    });

    ipcMain.handle('hengam:check-update', async (_event, repo) => {
      const localShellVersion = getLocalShellVersion();
      const dataDir = getPortableDataDir();
      const result = await checkAndStageUpdate(
        repo,
        activeVersion,
        localShellVersion,
        dataDir,
        (progress) => {
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('hengam:update-progress', progress);
          }
        }
      );

      if (result.status === 'update-available' && result.manifest) {
        if (result.updateMode === 'bundle') {
          activeVersion = result.manifest.version;
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('hengam:update-ready', result.manifest);
          }
        } else if (result.stagedPath) {
          stagedUpdateInfo = result;
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('hengam:update-ready', result.manifest);
          }
        }
      }

      return {
        status: result.status,
        currentVersion: activeVersion,
        manifest: result.manifest,
      };
    });

    ipcMain.on('hengam:native-notify', (_event, { title, body }) => {
      if (Notification.isSupported()) {
        new Notification({ title, body, silent: true }).show();
      }
    });
  });

  app.on('will-quit', () => {
    if (stagedUpdateInfo && stagedUpdateInfo.stagedPath) {
      schedulePortableSwapOnExit(stagedUpdateInfo.stagedPath);
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
