(function registerVisualEngine() {
  class VisualEngine {
    constructor(options) {
      this.canvas = options.canvas;
      this.focusElement = options.focusElement;
      this.ctx = this.canvas.getContext("2d");
      this.boxes = [];
      this.pulses = [];
      this.gridEnabled = false;
      this.speed = 1;
      this.density = 36;
      this.animationFrame = null;
      this.lastFrameTime = 0;

      this.loop = this.loop.bind(this);
      this.resize = this.resize.bind(this);
    }

    start() {
      this.resize();
      this.rebuildBoxes();
      window.addEventListener("resize", this.resize);
      this.animationFrame = window.requestAnimationFrame(this.loop);
    }

    stop() {
      window.removeEventListener("resize", this.resize);
      if (this.animationFrame) {
        window.cancelAnimationFrame(this.animationFrame);
        this.animationFrame = null;
      }
    }

    resize() {
      const dpr = window.devicePixelRatio || 1;
      const width = window.innerWidth;
      const height = window.innerHeight;

      this.canvas.width = Math.floor(width * dpr);
      this.canvas.height = Math.floor(height * dpr);
      this.canvas.style.width = `${width}px`;
      this.canvas.style.height = `${height}px`;

      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.rebuildBoxes();
    }

    rebuildBoxes() {
      const nextBoxes = [];
      for (let index = 0; index < this.density; index += 1) {
        nextBoxes.push(this.createBox(index, true));
      }
      this.boxes = nextBoxes;
    }

    createBox(index, randomizePosition) {
      const width = 22 + Math.random() * 92;
      const height = 12 + Math.random() * 34;

      return {
        id: index,
        x: randomizePosition
          ? Math.random() * window.innerWidth
          : -width - Math.random() * 320,
        y: 40 + Math.random() * Math.max(80, window.innerHeight - 120),
        width,
        height,
        baseWidth: width,
        baseHeight: height,
        velocity: 40 + Math.random() * 120,
        opacity: 0.15 + Math.random() * 0.25,
        influence: 0
      };
    }

    getFocusZone() {
      const rect = this.focusElement.getBoundingClientRect();
      return {
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
        centerX: rect.left + rect.width / 2,
        centerY: rect.top + rect.height / 2
      };
    }

    pulse() {
      const zone = this.getFocusZone();
      this.pulses.push({
        x: zone.centerX,
        y: zone.centerY,
        radius: 0,
        alpha: 0.85
      });
    }

    setGrid(enabled) {
      this.gridEnabled = Boolean(enabled);
    }

    setSpeed(value) {
      this.speed = Math.max(0.2, Math.min(6, Number(value) || 1));
    }

    setDensity(value) {
      this.density = Math.max(6, Math.min(140, Math.round(Number(value) || 0)));
      this.rebuildBoxes();
    }

    clear() {
      this.pulses = [];
      this.rebuildBoxes();
    }

    getStatus() {
      return {
        grid: this.gridEnabled,
        speed: this.speed,
        density: this.density,
        boxes: this.boxes.length
      };
    }

    loop(timestamp) {
      if (!this.lastFrameTime) {
        this.lastFrameTime = timestamp;
      }

      const deltaSeconds = Math.min((timestamp - this.lastFrameTime) / 1000, 0.033);
      this.lastFrameTime = timestamp;

      this.update(deltaSeconds);
      this.draw();

      this.animationFrame = window.requestAnimationFrame(this.loop);
    }

    update(deltaSeconds) {
      const zone = this.getFocusZone();

      this.boxes.forEach((box, index) => {
        box.x += box.velocity * this.speed * deltaSeconds;

        if (box.x - box.baseWidth > window.innerWidth + 140) {
          this.boxes[index] = this.createBox(box.id, false);
        }

        const pulseBoost = this.pulses.reduce((total, pulse) => {
          const dx = box.x - pulse.x;
          const dy = box.y - pulse.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          return total + Math.max(0, 1 - distance / Math.max(1, pulse.radius));
        }, 0);

        box.influence = this.computeFocusInfluence(box, zone) + pulseBoost * 0.75;
      });

      this.pulses = this.pulses
        .map((pulse) => ({
          ...pulse,
          radius: pulse.radius + 280 * deltaSeconds,
          alpha: pulse.alpha - 0.5 * deltaSeconds
        }))
        .filter((pulse) => pulse.alpha > 0);
    }

    computeFocusInfluence(box, zone) {
      const dx = Math.abs(box.x - zone.centerX);
      const dy = Math.abs(box.y - zone.centerY);
      const reachX = Math.max(240, zone.width * 0.58);
      const reachY = Math.max(180, zone.height * 0.58);
      const influenceX = Math.max(0, 1 - dx / reachX);
      const influenceY = Math.max(0, 1 - dy / reachY);
      return influenceX * influenceY;
    }

    draw() {
      const ctx = this.ctx;
      const width = window.innerWidth;
      const height = window.innerHeight;
      const zone = this.getFocusZone();

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, width, height);

      this.drawAmbientGlow(ctx, zone);

      if (this.gridEnabled) {
        this.drawGrid(ctx, width, height);
      }

      this.drawPulses(ctx);
      this.drawBoxes(ctx);
    }

    drawAmbientGlow(ctx, zone) {
      const gradient = ctx.createRadialGradient(
        zone.centerX,
        zone.centerY,
        30,
        zone.centerX,
        zone.centerY,
        Math.max(zone.width, zone.height) * 0.9
      );

      gradient.addColorStop(0, "rgba(78, 255, 116, 0.12)");
      gradient.addColorStop(0.55, "rgba(78, 255, 116, 0.05)");
      gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
    }

    drawGrid(ctx, width, height) {
      ctx.save();
      ctx.strokeStyle = "rgba(78, 255, 116, 0.1)";
      ctx.lineWidth = 1;

      for (let x = 0; x < width; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      for (let y = 0; y < height; y += 48) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      ctx.restore();
    }

    drawPulses(ctx) {
      ctx.save();

      this.pulses.forEach((pulse) => {
        ctx.beginPath();
        ctx.arc(pulse.x, pulse.y, pulse.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(78, 255, 116, ${pulse.alpha})`;
        ctx.lineWidth = 2;
        ctx.shadowBlur = 18;
        ctx.shadowColor = "rgba(78, 255, 116, 0.8)";
        ctx.stroke();
      });

      ctx.restore();
    }

    drawBoxes(ctx) {
      ctx.save();

      this.boxes.forEach((box) => {
        const intensity = Math.min(1.35, 0.35 + box.influence);
        const width = box.baseWidth * (1 + box.influence * 0.75);
        const height = box.baseHeight * (1 + box.influence * 1.15);

        ctx.globalAlpha = Math.min(0.95, box.opacity + box.influence * 0.35);
        ctx.fillStyle = `rgba(78, 255, 116, ${0.35 + intensity * 0.28})`;
        ctx.shadowBlur = 8 + box.influence * 28;
        ctx.shadowColor = "rgba(78, 255, 116, 0.8)";
        ctx.fillRect(box.x, box.y, width, height);

        ctx.strokeStyle = `rgba(144, 255, 144, ${0.25 + box.influence * 0.5})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(box.x, box.y, width, height);
      });

      ctx.restore();
    }
  }

  window.VisualEngine = VisualEngine;
})();
