// Exposes a small, explicit API to the renderer. Nothing else from Node is reachable.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('keystone', {
  platform: process.platform,
  store: {
    load: () => ipcRenderer.invoke('store:load'),
    save: (data) => ipcRenderer.invoke('store:save', data),
    path: () => ipcRenderer.invoke('store:path'),
  },
  tutor: {
    status: (opts) => ipcRenderer.invoke('tutor:status', opts || {}),
    send: (req) => ipcRenderer.invoke('tutor:send', req),
    cancel: (requestId) => ipcRenderer.invoke('tutor:cancel', { requestId }),
    onEvent: (cb) => {
      const listener = (_e, payload) => cb(payload);
      ipcRenderer.on('tutor:event', listener);
      return () => ipcRenderer.removeListener('tutor:event', listener);
    },
  },
  forge: {
    generate: (req) => ipcRenderer.invoke('forge:generate', req),
  },
  openExternal: (url) => ipcRenderer.invoke('app:openExternal', url),
  setTheme: (theme) => ipcRenderer.invoke('app:setTheme', theme),
});
