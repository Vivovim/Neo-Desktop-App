const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("path");
const { pathToFileURL } = require("url");

const HOME_URL = "https://neo.ctopher.me";
const WINDOW_TITLE = "Neo Desktop";
const BROWSER_DIMENSIONS = Object.freeze({
  width: 1814,
  height: 2028
});

let mainWindow;

function isTrustedAppUrl(targetUrl) {
  return targetUrl === pathToFileURL(path.join(__dirname, "src", "index.html")).toString();
}

function isTrustedWebsite(targetUrl) {
  try {
    const parsedUrl = new URL(targetUrl);
    return parsedUrl.origin === new URL(HOME_URL).origin;
  } catch (_error) {
    return false;
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1720,
    height: 1080,
    minWidth: 1200,
    minHeight: 820,
    title: WINDOW_TITLE,
    backgroundColor: "#000000",
    autoHideMenuBar: true,
    fullscreen: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      safeDialogs: true,
      webviewTag: true
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isTrustedWebsite(url)) {
      shell.openExternal(url);
    }

    return { action: "deny" };
  });

  mainWindow.webContents.on("will-attach-webview", (event, webPreferences, params) => {
    if (!isTrustedWebsite(params.src)) {
      event.preventDefault();
      return;
    }

    webPreferences.nodeIntegration = false;
    webPreferences.contextIsolation = true;
    webPreferences.sandbox = true;
    webPreferences.allowRunningInsecureContent = false;
    webPreferences.preload = undefined;
    webPreferences.enableRemoteModule = false;
  });

  mainWindow.webContents.on("will-navigate", (event, targetUrl) => {
    if (!isTrustedAppUrl(targetUrl)) {
      event.preventDefault();
    }
  });

  mainWindow.webContents.session.setPermissionRequestHandler(
    (_webContents, _permission, callback) => {
      callback(false);
    }
  );

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  mainWindow.loadFile(path.join(__dirname, "src", "index.html"));
}

app.whenReady().then(() => {
  ipcMain.handle("app:get-config", () => ({
    homeUrl: HOME_URL,
    browserWidth: BROWSER_DIMENSIONS.width,
    browserHeight: BROWSER_DIMENSIONS.height,
    title: WINDOW_TITLE
  }));

  ipcMain.handle("app:open-external", async (_event, targetUrl) => {
    if (!isTrustedWebsite(targetUrl)) {
      return false;
    }

    await shell.openExternal(targetUrl);
    return true;
  });

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
