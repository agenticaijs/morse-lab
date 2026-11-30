'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('morseAPI', {
  openReference: function () {
    return ipcRenderer.invoke('open-reference');
  },
  appInfo: function () {
    return ipcRenderer.invoke('app-info');
  },
  setTheme: function (theme) {
    return ipcRenderer.invoke('set-theme', theme);
  },
  onTheme: function (callback) {
    ipcRenderer.on('theme', function (event, theme) { callback(theme); });
  }
});
