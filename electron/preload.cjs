const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('hengamDesktop', {
  isDesktop: true,
  loadPortableState: () => ipcRenderer.invoke('hengam:load-state'),
  savePortableState: (data) => ipcRenderer.send('hengam:save-state', data),
  checkUpdate: (repo) => ipcRenderer.invoke('hengam:check-update', repo),
  nativeNotify: (title, body) => ipcRenderer.send('hengam:native-notify', { title, body }),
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
