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
  updates: {
    state: () => ipcRenderer.invoke('updates:state'),
    check: () => ipcRenderer.invoke('updates:check'),
    download: () => ipcRenderer.invoke('updates:download'),
    setAuto: (on) => ipcRenderer.invoke('updates:setAuto', on),
    install: () => ipcRenderer.invoke('updates:install'),
    moveToApplications: () => ipcRenderer.invoke('updates:moveToApplications'),
    onState: (cb) => {
      const listener = (_e, state) => cb(state);
      ipcRenderer.on('updates:state', listener);
      return () => ipcRenderer.removeListener('updates:state', listener);
    },
  },
  version: () => ipcRenderer.invoke('app:version'),
  // The main process asks for a final save before the window closes or the app quits.
  onFlush: (cb) => {
    const listener = async () => {
      try { await cb(); } finally { ipcRenderer.send('app:flushed'); }
    };
    ipcRenderer.on('app:flush', listener);
    return () => ipcRenderer.removeListener('app:flush', listener);
  },
  openExternal: (url) => ipcRenderer.invoke('app:openExternal', url),
  setTheme: (theme) => ipcRenderer.invoke('app:setTheme', theme),
});
