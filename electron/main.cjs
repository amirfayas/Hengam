const { app, BrowserWindow, ipcMain, Notification } = require('electron');
const path = require('path');
const fs = require('fs');
const { checkAndStageUpdate, schedulePortableSwapOnExit } = require('./updater.cjs');

let mainWindow = null;
let stagedUpdateInfo = null;

function getPortableDataDir() {
  const portableDir = process.env.PORTABLE_EXECUTABLE_DIR;
  if (portableDir) {
    const dir = path.join(portableDir, 'hengam-data');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return dir;
  }
  return app.getPath('userData');
}

function getStateFilePath() {
  return path.join(getPortableDataDir(), 'hengam-state.json');
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 420,
    minHeight: 580,
    title: 'هنگام | Hengam',
    icon: path.join(__dirname, 'icon.png'),
    autoHideMenuBar: true,
    backgroundColor: '#0B0F17',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const distIndex = path.join(__dirname, '..', 'dist', 'index.html');
  mainWindow.loadFile(distIndex);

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
      const result = await checkAndStageUpdate(repo, app.getVersion());
      if (result.status === 'update-available' && result.stagedPath && result.manifest) {
        stagedUpdateInfo = result;
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('hengam:update-ready', result.manifest);
        }
      }
      return {
        status: result.status,
        currentVersion: app.getVersion(),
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
