const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('absalom', {
  // Notify main process of state changes (for tray icon)
  onStateChange: (state) => {
    ipcRenderer.send('state-change', state);
  },
  
  // Receive config from main process
  onConfig: (callback) => {
    ipcRenderer.on('config', (event, config) => callback(config));
  },
  
  // Save WS URL
  setWsUrl: (url) => {
    ipcRenderer.send('set-ws-url', url);
  }
});
