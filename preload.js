const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("neoApp", {
  getConfig() {
    return ipcRenderer.invoke("app:get-config");
  },
  openExternal(targetUrl) {
    return ipcRenderer.invoke("app:open-external", targetUrl);
  }
});
