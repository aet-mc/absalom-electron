const { app, BrowserWindow, Tray, Menu, nativeImage, globalShortcut, ipcMain } = require('electron');
const path = require('path');
const Store = require('electron-store');

const store = new Store();

let mainWindow = null;
let tray = null;
let currentState = 'idle';
let isQuitting = false;

// Prevent multiple instances
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  }
});

// Create tray icon from canvas
function createTrayIcon(state) {
  const size = 22;
  const canvas = `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
      <circle cx="${size/2}" cy="${size/2}" r="${size/2 - 2}" fill="${getStateColor(state)}" opacity="0.9"/>
      <circle cx="${size/2}" cy="${size/2}" r="${size/2 - 5}" fill="${getStateColorInner(state)}"/>
    </svg>
  `;
  return nativeImage.createFromBuffer(Buffer.from(canvas)).resize({ width: size, height: size });
}

function getStateColor(state) {
  switch (state) {
    case 'thinking': return '#c9a227';
    case 'responding': return '#2a8a5a';
    case 'listening': return '#1a6b4a';
    default: return '#1a6b4a';
  }
}

function getStateColorInner(state) {
  switch (state) {
    case 'thinking': return '#8a7020';
    case 'responding': return '#1a6b4a';
    case 'listening': return '#0d4d3d';
    default: return '#0d4d3d';
  }
}

function createTray() {
  const icon = createTrayIcon('idle');
  tray = new Tray(icon);
  tray.setToolTip('Absalom');
  
  const contextMenu = Menu.buildFromTemplate([
    { 
      label: 'Show/Hide', 
      click: () => toggleWindow() 
    },
    { type: 'separator' },
    {
      label: 'Always on Top',
      type: 'checkbox',
      checked: store.get('alwaysOnTop', false),
      click: (menuItem) => {
        store.set('alwaysOnTop', menuItem.checked);
        if (mainWindow) mainWindow.setAlwaysOnTop(menuItem.checked);
      }
    },
    {
      label: 'Launch at Login',
      type: 'checkbox',
      checked: app.getLoginItemSettings().openAtLogin,
      click: (menuItem) => {
        app.setLoginItemSettings({ openAtLogin: menuItem.checked });
      }
    },
    { type: 'separator' },
    {
      label: 'Set WebSocket URL...',
      click: () => {
        // For now, just log - could add dialog later
        const { dialog } = require('electron');
        dialog.showMessageBox({
          type: 'info',
          title: 'WebSocket URL',
          message: `Current URL: ${store.get('wsUrl', 'Not set')}\n\nSet ABSALOM_WS_URL environment variable or edit config.`
        });
      }
    },
    { type: 'separator' },
    { 
      label: 'Quit', 
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);
  
  tray.setContextMenu(contextMenu);
  tray.on('click', () => toggleWindow());
}

function toggleWindow() {
  if (!mainWindow) {
    createWindow();
  } else if (mainWindow.isVisible()) {
    mainWindow.hide();
  } else {
    mainWindow.show();
    mainWindow.focus();
  }
}

function createWindow() {
  const bounds = store.get('windowBounds', { width: 400, height: 450, x: undefined, y: undefined });
  
  mainWindow = new BrowserWindow({
    width: bounds.width,
    height: bounds.height,
    x: bounds.x,
    y: bounds.y,
    frame: false,
    transparent: true,
    resizable: true,
    alwaysOnTop: store.get('alwaysOnTop', false),
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  
  // Save window bounds on move/resize
  mainWindow.on('resize', saveWindowBounds);
  mainWindow.on('move', saveWindowBounds);
  
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
  
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
  
  // Send initial config to renderer
  mainWindow.webContents.on('did-finish-load', () => {
    const wsUrl = process.env.ABSALOM_WS_URL || store.get('wsUrl', null);
    mainWindow.webContents.send('config', { wsUrl });
  });
}

function saveWindowBounds() {
  if (mainWindow) {
    store.set('windowBounds', mainWindow.getBounds());
  }
}

// Update tray icon when state changes
ipcMain.on('state-change', (event, state) => {
  currentState = state;
  if (tray) {
    tray.setImage(createTrayIcon(state));
    tray.setToolTip(`Absalom - ${state}`);
  }
});

// Handle WS URL updates
ipcMain.on('set-ws-url', (event, url) => {
  store.set('wsUrl', url);
});

app.whenReady().then(() => {
  createTray();
  createWindow();
  
  // Register global shortcut
  globalShortcut.register('CommandOrControl+Shift+A', () => {
    toggleWindow();
  });
});

app.on('window-all-closed', () => {
  // Don't quit on macOS when windows close
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  } else {
    mainWindow.show();
  }
});
