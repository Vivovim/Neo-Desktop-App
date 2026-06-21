window.addEventListener("DOMContentLoaded", async () => {
  const appConfig = await window.neoApp.getConfig();
  const canvas = document.getElementById("viz-canvas");
  const stage = document.getElementById("stage");
  const browserShell = document.getElementById("browser-shell");
  const siteView = document.getElementById("site-view");
  const browserMask = document.getElementById("browser-mask");
  const loadState = document.getElementById("load-state");
  const urlText = document.getElementById("url-text");
  const systemLabel = document.getElementById("system-label");
  const gridButton = document.getElementById("grid-button");
  const gridState = document.getElementById("grid-state");
  const pulseButton = document.getElementById("pulse-button");
  const clearButton = document.getElementById("clear-button");
  const reloadButton = document.getElementById("reload-button");
  const homeButton = document.getElementById("home-button");
  const externalLink = document.getElementById("external-link");
  const speedSlider = document.getElementById("speed-slider");
  const speedValue = document.getElementById("speed-value");
  const densitySlider = document.getElementById("density-slider");
  const densityValue = document.getElementById("density-value");
  const scaleValue = document.getElementById("scale-value");
  const boxCount = document.getElementById("box-count");

  systemLabel.textContent = appConfig.title.toLowerCase();
  urlText.textContent = appConfig.homeUrl;
  externalLink.setAttribute("href", appConfig.homeUrl);

  browserShell.style.width = `${appConfig.browserWidth}px`;
  browserShell.style.height = `${appConfig.browserHeight}px`;

  const visualEngine = new window.VisualEngine({
    canvas,
    focusElement: browserShell
  });

  const updateBrowserScale = () => {
    const bounds = stage.getBoundingClientRect();
    const scale = Math.min(
      bounds.width / appConfig.browserWidth,
      bounds.height / appConfig.browserHeight,
      1
    );

    document.documentElement.style.setProperty("--browser-scale", `${scale}`);
    scaleValue.textContent = `${Math.round(scale * 100)}%`;
  };

  const refreshStatus = () => {
    const status = visualEngine.getStatus();
    speedValue.textContent = `${status.speed.toFixed(1)}x`;
    densityValue.textContent = `${status.density}`;
    boxCount.textContent = `${status.boxes}`;
    gridState.textContent = status.grid ? "on" : "off";
    gridButton.setAttribute("aria-pressed", status.grid ? "true" : "false");
  };

  const setLoadState = (value, currentUrl) => {
    loadState.textContent = value;
    if (currentUrl) {
      urlText.textContent = currentUrl;
    }
  };

  const goHome = () => {
    setLoadState("navigating", appConfig.homeUrl);
    browserMask.classList.remove("is-hidden");
    siteView.loadURL(appConfig.homeUrl);
  };

  pulseButton.addEventListener("click", () => {
    visualEngine.pulse();
  });

  gridButton.addEventListener("click", () => {
    const nextState = !visualEngine.getStatus().grid;
    visualEngine.setGrid(nextState);
    refreshStatus();
  });

  clearButton.addEventListener("click", () => {
    visualEngine.clear();
    refreshStatus();
  });

  reloadButton.addEventListener("click", () => {
    setLoadState("reloading", siteView.getURL() || appConfig.homeUrl);
    browserMask.classList.remove("is-hidden");
    siteView.reload();
  });

  homeButton.addEventListener("click", goHome);

  externalLink.addEventListener("click", async (event) => {
    event.preventDefault();
    await window.neoApp.openExternal(appConfig.homeUrl);
  });

  speedSlider.addEventListener("input", (event) => {
    visualEngine.setSpeed(event.currentTarget.value);
    refreshStatus();
  });

  densitySlider.addEventListener("input", (event) => {
    visualEngine.setDensity(event.currentTarget.value);
    refreshStatus();
  });

  siteView.addEventListener("did-start-loading", () => {
    setLoadState("loading", siteView.getURL() || appConfig.homeUrl);
    browserMask.classList.remove("is-hidden");
  });

  siteView.addEventListener("did-stop-loading", () => {
    setLoadState("live", siteView.getURL() || appConfig.homeUrl);
    browserMask.classList.add("is-hidden");
    visualEngine.pulse();
  });

  siteView.addEventListener("did-navigate", (event) => {
    setLoadState("live", event.url);
  });

  siteView.addEventListener("did-navigate-in-page", (event) => {
    setLoadState("live", event.url);
  });

  siteView.addEventListener("did-fail-load", (event) => {
    if (event.errorCode === -3) {
      return;
    }

    setLoadState("load failed", event.validatedURL || appConfig.homeUrl);
    browserMask.classList.remove("is-hidden");
  });

  window.addEventListener("resize", updateBrowserScale);

  visualEngine.start();
  updateBrowserScale();
  refreshStatus();

  window.addEventListener("beforeunload", () => {
    visualEngine.stop();
  });
});
