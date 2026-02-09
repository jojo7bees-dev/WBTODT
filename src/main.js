const { app, BrowserWindow, ipcMain, nativeTheme, session, shell, Menu, globalShortcut } = require('electron');
const path = require('path');
const Store = require('electron-store');

const store = new Store();

let mainWindow;

function createWindow() {
  const settings = store.get('settings');

  mainWindow = new BrowserWindow({
    width: settings?.width || 1200,
    height: settings?.height || 800,
    x: settings?.x,
    y: settings?.y,
    title: settings?.name || 'Web to Desktop',
    autoHideMenuBar: settings?.hideMenuBar || false,
    icon: path.join(__dirname, 'icon.png'), // Placeholder for icon
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      spellcheck: true,
    },
  });

  setupMenu(settings);

  if (settings?.url) {
    loadUrl(settings);
  } else {
    mainWindow.loadFile(path.join(__dirname, 'index.html'));
  }

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith(settings?.url)) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  mainWindow.on('close', () => {
    const bounds = mainWindow.getBounds();
    store.set('settings.width', bounds.width);
    store.set('settings.height', bounds.height);
    store.set('settings.x', bounds.x);
    store.set('settings.y', bounds.y);
  });
}

function loadUrl(settings) {
  if (settings.userAgent) {
    mainWindow.webContents.setUserAgent(settings.userAgent);
  }

  mainWindow.loadURL(settings.url).then(() => {
    if (settings.customCSS) {
      mainWindow.webContents.insertCSS(settings.customCSS);
    }
    if (settings.customJS) {
      mainWindow.webContents.executeJavaScript(settings.customJS);
    }
  }).catch(err => {
    console.error('Failed to load URL:', err);
    mainWindow.loadFile(path.join(__dirname, 'index.html'));
  });

  // Handle dark mode
  if (settings.darkMode) {
    nativeTheme.themeSource = 'dark';
  } else {
    nativeTheme.themeSource = 'light';
  }
}

function setupMenu(settings) {
  const template = [
    {
      label: 'App',
      submenu: [
        {
          label: 'Settings',
          accelerator: 'CmdOrCtrl+,',
          click: () => {
            mainWindow.loadFile(path.join(__dirname, 'index.html'));
          }
        },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

app.whenReady().then(() => {
  createWindow();

  // Register a shortcut to go back to settings
  globalShortcut.register('CmdOrCtrl+Shift+S', () => {
    mainWindow.loadFile(path.join(__dirname, 'index.html'));
  });

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});

// IPC Handlers
ipcMain.handle('get-settings', () => {
  return store.get('settings');
});

ipcMain.handle('save-settings', (event, newSettings) => {
  const currentSettings = store.get('settings') || {};
  const updatedSettings = { ...currentSettings, ...newSettings };
  store.set('settings', updatedSettings);

  // Reload the window with new settings
  if (updatedSettings.url) {
    loadUrl(updatedSettings);
  } else {
    mainWindow.loadFile(path.join(__dirname, 'index.html'));
  }
  return { success: true };
});

ipcMain.handle('reset-settings', () => {
  store.delete('settings');
  mainWindow.loadFile(path.join(__dirname, 'index.html'));
  return { success: true };
});

ipcMain.handle('clear-cache', async () => {
  await session.defaultSession.clearCache();
  await session.defaultSession.clearStorageData();
  return { success: true };
});
