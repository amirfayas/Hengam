const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('hengamDesktop', {
  isDesktop: true,
  loadPortableState: () => ipcRenderer.invoke('hengam:load-state'),
  savePortableState: (data) => ipcRenderer.send('hengam:save-state', data),
  checkUpdate: (repo) => ipcRenderer.invoke('hengam:check-update', repo),
  restartApp: () => ipcRenderer.invoke('hengam:restart-app'),
  setThemeIcon: (themeId, enabled) => ipcRenderer.send('hengam:set-theme-icon', { themeId, enabled }),
  nativeNotify: (title, body) => ipcRenderer.send('hengam:native-notify', { title, body }),
  saveBackupSnapshot: (snapshot) => ipcRenderer.send('hengam:save-backup', snapshot),
  listBackupSnapshots: () => ipcRenderer.invoke('hengam:list-backups'),
  deleteBackupSnapshot: (id) => ipcRenderer.send('hengam:delete-backup', id),
  onUpdateReady: (callback) => {
    const handler = (_event, manifest) => callback(manifest);
    ipcRenderer.on('hengam:update-ready', handler);
    return () => ipcRenderer.removeListener('hengam:update-ready', handler);
  },
  onUpdateProgress: (callback) => {
    const handler = (_event, progress) => callback(progress);
    ipcRenderer.on('hengam:update-progress', handler);
    return () => ipcRenderer.removeListener('hengam:update-progress', handler);
  },
});
