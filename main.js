'use strict';

const { app, BrowserWindow, ipcMain, shell, Menu, screen } = require('electron');
const path = require('path');

let mainWindow = null;
let refWindow = null;
let currentTheme = 'dark';

function themeColors(theme) {
  return theme === 'light'
    ? { bg: '#eef2f8', bar: '#f4f8fd', symbol: '#16233a' }
    : { bg: '#080b11', bar: '#0a0f17', symbol: '#e9eef8' };
}

function windowOptions(extra) {
  const theme = themeColors(currentTheme);
  return Object.assign({
    backgroundColor: theme.bg,
    show: false,
    autoHideMenuBar: true,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: theme.bar,
      symbolColor: theme.symbol,
      height: 42
    },
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  }, extra || {});
}

function hardenWindow(win) {
  win.webContents.setWindowOpenHandler(function (details) {
    if (/^https?:/i.test(details.url)) shell.openExternal(details.url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', function (event, url) {
    if (!url.startsWith('file://')) {
      event.preventDefault();
      if (/^https?:/i.test(url)) shell.openExternal(url);
    }
  });
}

function fitSize(width, height, minWidth, minHeight) {
  const area = screen.getPrimaryDisplay().workAreaSize;
  return {
    width: Math.min(width, Math.max(minWidth, area.width - 32)),
    height: Math.min(height, Math.max(minHeight, area.height - 32))
  };
}

function createMainWindow() {
  const size = fitSize(1440, 940, 1024, 700);
  mainWindow = new BrowserWindow(windowOptions({
    width: size.width,
    height: size.height,
    minWidth: 1024,
    minHeight: 700,
    title: 'Morse Lab — тренажёр CW'
  }));
  hardenWindow(mainWindow);
  mainWindow.loadFile(path.join(__dirname, 'app', 'index.html'));
  mainWindow.once('ready-to-show', function () {
    mainWindow.show();
  });
  mainWindow.on('closed', function () {
    mainWindow = null;
    if (refWindow && !refWindow.isDestroyed()) refWindow.close();
  });
}

function openReferenceWindow() {
  if (refWindow && !refWindow.isDestroyed()) {
    try {
      if (refWindow.isMinimized()) refWindow.restore();
      if (!refWindow.isVisible()) refWindow.show();
      refWindow.moveTop();
      refWindow.focus();
      return;
    } catch (e) {
      // Если окно уже закрывается — создадим новое ниже.
      try { refWindow.destroy(); } catch (err) {}
      refWindow = null;
    }
  }
  const win = new BrowserWindow(windowOptions({
    width: Math.min(1220, screen.getPrimaryDisplay().workAreaSize.width - 48),
    height: Math.min(880, screen.getPrimaryDisplay().workAreaSize.height - 48),
    minWidth: 900,
    minHeight: 600,
    title: 'Morse Lab — справочник'
  }));
  refWindow = win;
  hardenWindow(win);
  win.loadFile(path.join(__dirname, 'app', 'reference.html')).catch(function () {
    if (!win.isDestroyed()) win.close();
  });
  win.once('ready-to-show', function () {
    if (!win.isDestroyed()) win.show();
  });
  win.on('closed', function () {
    if (refWindow === win) refWindow = null;
  });
}

ipcMain.handle('open-reference', function () {
  openReferenceWindow();
  return true;
});

ipcMain.handle('app-info', function () {
  return {
    version: app.getVersion(),
    electron: process.versions.electron,
    platform: process.platform
  };
});

ipcMain.handle('set-theme', function (event, theme) {
  currentTheme = theme === 'light' ? 'light' : 'dark';
  const colors = themeColors(currentTheme);
  [mainWindow, refWindow].forEach(function (win) {
    if (!win || win.isDestroyed()) return;
    try { win.setBackgroundColor(colors.bg); } catch (e) {}
    try {
      win.setTitleBarOverlay({ color: colors.bar, symbolColor: colors.symbol, height: 42 });
    } catch (e) {}
    if (!win.webContents.isDestroyed()) win.webContents.send('theme', currentTheme);
  });
  return currentTheme;
});

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', function () {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(function () {
    Menu.setApplicationMenu(null);
    createMainWindow();

    app.on('activate', function () {
      if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
    });
  });

  app.on('window-all-closed', function () {
    if (process.platform !== 'darwin') app.quit();
  });
}
