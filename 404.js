(() => {
  const game = document.getElementById("game");
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const status = document.getElementById("status");

  const SEGMENT = 1200;
  const MOVE_SPEED = 310;
  const JUMP_SPEED = 760;
  const GRAVITY = -1900;
  const sprites = {
    idle: {
      src: "/assets/404/paladin-idle.webp",
      height: 116,
      crop: [5, 3, 199, 279],
    },
    run: {
      src: "/assets/stickers/paladin-run.webm?v=2",
      height: 116,
      crop: [4, 4, 282, 326],
      video: true,
    },
    jump: {
      src: "/assets/404/paladin-jump.webm?v=2",
      height: 94,
      crop: [2, 2, 225, 205],
      video: true,
    },
    fall: {
      src: "/assets/404/paladin-fall.webm?v=2",
      height: 116,
      crop: [3, 3, 224, 267],
      video: true,
    },
  };

  const mediaCache = document.createElement("div");
  mediaCache.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none";
  game.appendChild(mediaCache);

  Object.values(sprites).forEach((meta) => {
    if (!meta.video) {
      meta.media = new Image();
      meta.media.src = meta.src;
      return;
    }
    const video = document.createElement("video");
    video.src = meta.src;
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "auto";
    video.disablePictureInPicture = true;
    mediaCache.appendChild(video);
    meta.media = video;
  });

  const keys = { left: false, right: false, jump: false };
  const player = {
    x: 90,
    y: 0,
    w: 52,
    h: 92,
    vx: 0,
    vy: 0,
    face: 1,
    grounded: true,
    state: "idle",
  };

  let width = 0;
  let height = 0;
  let roadHeight = 78;
  let groundY = 0;
  let cameraX = 0;
  let lastTime = 0;
  let won = false;
  const segments = new Map();
  const obstacleTypes = ["rock", "stump", "bramble"];

  function clamp(min, value, max) {
    return Math.max(min, Math.min(value, max));
  }

  function positiveModulo(value, divisor) {
    return ((value % divisor) + divisor) % divisor;
  }

  function buildSegment(segment) {
    const base = segment * SEGMENT;
    const list = [];

    list.push({
      type: "obstacle",
      kind: obstacleTypes[Math.abs(segment) % obstacleTypes.length],
      x: base + 270,
      y: 0,
      w: 62,
      h: 46,
    });
    list.push({
      type: "obstacle",
      kind: obstacleTypes[Math.abs(segment + 1) % obstacleTypes.length],
      x: base + 710,
      y: 0,
      w: 50,
      h: 58,
    });
    list.push({ type: "platform", x: base + 430, y: 62, w: 170, h: 18 });
    list.push({ type: "platform", x: base + 620, y: 132, w: 170, h: 18 });
    list.push({ type: "platform", x: base + 810, y: 202, w: 190, h: 18 });

    if (segment % 2 === 0) {
      list.push({ type: "home", x: base + 872, y: 220, w: 96, h: 52 });
    }

    if (segment % 3 === 1) {
      list.push({
        type: "obstacle",
        kind: "rock",
        x: base + 1060,
        y: 0,
        w: 58,
        h: 43,
      });
    }

    segments.set(segment, list);
  }

  function eachObject(callback) {
    segments.forEach((list) => list.forEach(callback));
  }

  function ensureSegments() {
    const first = Math.floor((cameraX - 700) / SEGMENT);
    const last = Math.floor((cameraX + width + 1200) / SEGMENT);
    for (let segment = first; segment <= last; segment += 1) {
      if (!segments.has(segment)) buildSegment(segment);
    }
    [...segments.keys()].forEach((segment) => {
      if (segment < first - 1 || segment > last + 1) segments.delete(segment);
    });
  }

  function overlap(a, b) {
    return a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y;
  }

  function horizontalOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x;
  }

  function resize() {
    width = game.clientWidth;
    height = game.clientHeight;
    roadHeight = clamp(70, height * 0.12, 104);
    groundY = height - roadHeight;

    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ensureSegments();
  }

  function jump() {
    if (!player.grounded || won) return;
    player.vy = JUMP_SPEED;
    player.grounded = false;
  }

  function update(dt) {
    if (won) return;

    const direction = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (direction !== 0) player.face = direction;
    const targetVx = direction * MOVE_SPEED;
    player.vx += (targetVx - player.vx) * Math.min(1, dt * 12);
    if (direction === 0 && Math.abs(player.vx) < 8) player.vx = 0;

    if (keys.jump) jump();

    player.x += player.vx * dt;
    player.x = Math.max(12, player.x);

    eachObject((object) => {
      if (object.type !== "obstacle" || !overlap(player, object)) return;
      const objectTop = object.y + object.h;
      if (player.y >= objectTop - 3) return;
      if (player.vx > 0) player.x = object.x - player.w;
      if (player.vx < 0) player.x = object.x + object.w;
      player.vx = 0;
    });

    const previousY = player.y;
    player.vy = Math.max(-1050, player.vy + GRAVITY * dt);
    player.y += player.vy * dt;
    player.grounded = false;

    if (player.y <= 0) {
      player.y = 0;
      player.vy = 0;
      player.grounded = true;
    }

    eachObject((object) => {
      if (object.type !== "platform" && object.type !== "obstacle") return;
      if (!horizontalOverlap(player, object)) return;
      const surface = object.y + object.h;
      const crossedSurface = previousY >= surface - 0.5 && player.y <= surface;
      if (player.vy <= 0 && crossedSurface) {
        player.y = surface;
        player.vy = 0;
        player.grounded = true;
      }
    });

    eachObject((object) => {
      if (object.type === "home" && overlap(player, object)) reachHome();
    });

    const desiredCamera = Math.max(0, player.x - width * 0.34);
    cameraX += (desiredCamera - cameraX) * Math.min(1, dt * 5);
    ensureSegments();
  }

  function tile(tileWidth, parallax, drawTile) {
    const offset = cameraX * parallax;
    const start = -positiveModulo(offset, tileWidth);
    for (let x = start - tileWidth; x < width + tileWidth; x += tileWidth) {
      drawTile(Math.round(x));
    }
  }

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawMessage() {
    const size = clamp(20, width / 28, 46);
    const lines = width < 720
      ? ["YOU ARE OUT OF", "THE PLACE? GO HOME", "YOU MIGHT HAVE ENTERED", "A PIXELATED WORLD."]
      : ["YOU ARE OUT OF THE PLACE? GO HOME", "YOU MIGHT HAVE ENTERED A PIXELATED WORLD."];
    ctx.save();
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = "#535353";
    ctx.font = `700 ${size}px "Spline Sans Mono", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const top = clamp(116, height * 0.2, 210);
    lines.forEach((line, index) => {
      ctx.fillText(line, width / 2, top + index * size * 1.22);
    });
    ctx.restore();
  }

  function drawClouds() {
    tile(360, 0.12, (x) => {
      const y = clamp(70, height * 0.12, 120);
      rect(x + 68, y + 20, 56, 16, "#d7d7d7");
      rect(x + 84, y + 4, 48, 16, "#d7d7d7");
      rect(x + 116, y + 20, 48, 16, "#d7d7d7");
      rect(x + 264, y + 58, 44, 12, "#d7d7d7");
      rect(x + 280, y + 46, 36, 12, "#d7d7d7");
      rect(x + 308, y + 58, 32, 12, "#d7d7d7");
    });
  }

  function drawMountains() {
    tile(560, 0.25, (x) => {
      const base = groundY + 4;
      rect(x, base - 24, 28, 24, "rgba(201,201,201,0.74)");
      rect(x + 28, base - 44, 24, 44, "rgba(201,201,201,0.74)");
      rect(x + 52, base - 64, 24, 64, "rgba(201,201,201,0.74)");
      rect(x + 76, base - 84, 24, 84, "rgba(201,201,201,0.74)");
      rect(x + 100, base - 64, 24, 64, "rgba(201,201,201,0.74)");
      rect(x + 124, base - 44, 24, 44, "rgba(201,201,201,0.74)");
      rect(x + 148, base - 24, 28, 24, "rgba(201,201,201,0.74)");
      rect(x + 72, base - 86, 32, 12, "#f8f8f8");

      rect(x + 190, base - 32, 32, 32, "rgba(171,171,171,0.58)");
      rect(x + 222, base - 56, 28, 56, "rgba(171,171,171,0.58)");
      rect(x + 250, base - 80, 28, 80, "rgba(171,171,171,0.58)");
      rect(x + 278, base - 104, 28, 104, "rgba(171,171,171,0.58)");
      rect(x + 306, base - 80, 28, 80, "rgba(171,171,171,0.58)");
      rect(x + 334, base - 56, 28, 56, "rgba(171,171,171,0.58)");
      rect(x + 362, base - 32, 32, 32, "rgba(171,171,171,0.58)");
      rect(x + 278, base - 106, 34, 12, "#f8f8f8");
    });
  }

  function drawTrees() {
    tile(360, 0.45, (x) => {
      const base = groundY + 4;
      const color = "rgba(102,108,104,0.48)";
      [[58, 78], [236, 62]].forEach(([tx, th]) => {
        rect(x + tx, base - th, 10, th, color);
        rect(x + tx - 16, base - th + 18, 16, 8, color);
        rect(x + tx - 22, base - th + 6, 8, 20, color);
        rect(x + tx + 10, base - th + 28, 18, 8, color);
        rect(x + tx + 22, base - th + 14, 8, 22, color);
      });
    });
  }

  function drawRoad() {
    rect(0, groundY, width, roadHeight, "#e3e3e3");
    rect(0, groundY, width, 4, "#535353");
    rect(0, groundY + 4, width, 10, "#f4f4f4");
    tile(120, 1, (x) => {
      rect(x + 8, groundY + 32, 28, 6, "rgba(83,83,83,0.42)");
      rect(x + 68, groundY + 44, 20, 5, "rgba(83,83,83,0.42)");
      rect(x + 98, groundY + 24, 12, 5, "rgba(83,83,83,0.42)");
      rect(x + 30, groundY + 58, 14, 5, "rgba(83,83,83,0.42)");
    });
  }

  function drawPlatform(x, y, w, h) {
    rect(x + 5, y + 6, w, h, "rgba(0,0,0,0.16)");
    rect(x, y, w, h, "#969696");
    for (let block = 0; block < w; block += 24) {
      rect(x + block, y, Math.min(12, w - block), h, "#a8a8a8");
    }
    rect(x, y, w, 4, "#c7c7c7");
    rect(x, y + h - 4, w, 4, "#5f5f5f");
    for (let dash = x + 12; dash < x + w - 12; dash += 14) {
      rect(dash, y + 7, 7, 3, "rgba(83,83,83,0.56)");
    }
  }

  function drawObstacle(object, x, y) {
    const w = object.w;
    const h = object.h;
    rect(x + 5, y + 6, w, h, "rgba(0,0,0,0.16)");
    if (object.kind === "stump") {
      rect(x, y + 5, w, h - 5, "#6f5138");
      for (let stripe = 0; stripe < w; stripe += 20) {
        rect(x + stripe, y + 5, Math.min(10, w - stripe), h - 5, "#8a6a4d");
      }
      rect(x + 4, y, w - 8, 8, "#b18a62");
      rect(x + w - 8, y + 8, 8, h - 8, "rgba(0,0,0,0.18)");
      return;
    }
    if (object.kind === "bramble") {
      rect(x, y + Math.floor(h * 0.42), w, Math.ceil(h * 0.58), "#3e5544");
      rect(x + 8, y + Math.floor(h * 0.24), w - 16, Math.floor(h * 0.34), "#3e5544");
      rect(x + 18, y, Math.max(12, w - 36), Math.floor(h * 0.34), "#3e5544");
      for (let stripe = 0; stripe < w; stripe += 20) {
        rect(x + stripe, y + Math.floor(h * 0.42), Math.min(10, w - stripe), Math.ceil(h * 0.58), "#526b58");
      }
      rect(x + 8, y + 10, 8, 8, "rgba(255,255,255,0.14)");
      return;
    }
    rect(x, y + 14, w, h - 14, "#777777");
    rect(x + 8, y + 6, w - 16, h - 6, "#777777");
    rect(x + 18, y, w - 36, h, "#777777");
    rect(x + 8, y + 8, 12, 10, "#999999");
    rect(x + w - 14, y + h - 16, 8, 8, "#555555");
  }

  function drawHome(object, x, y) {
    const pulse = 1 + Math.sin(performance.now() / 180) * 0.04;
    rect(x + 7, y + 8, object.w, object.h, "rgba(0,0,0,0.22)");
    rect(x - 3, y - 3, object.w + 6, object.h + 6, "#ffffff");
    rect(x, y, object.w, object.h, "#090909");
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.78)";
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    ctx.globalAlpha = 0.65 + Math.sin(performance.now() / 180) * 0.2;
    ctx.strokeRect(
      x - 9 * pulse,
      y - 9 * pulse,
      object.w + 18 * pulse,
      object.h + 18 * pulse,
    );
    ctx.restore();
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 12px \"Spline Sans Mono\", monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("HOME", x + object.w / 2, y + object.h / 2 + 1);
  }

  function drawObjects() {
    eachObject((object) => {
      const x = object.x - cameraX;
      const y = groundY - object.y - object.h;
      if (x + object.w < -40 || x > width + 40) return;
      if (object.type === "platform") drawPlatform(x, y, object.w, object.h);
      if (object.type === "obstacle") drawObstacle(object, x, y);
      if (object.type === "home") drawHome(object, x, y);
    });
  }

  function updateSpriteState() {
    const moving = Math.abs(player.vx) > 32 && (keys.left || keys.right);
    const state = !player.grounded
      ? (player.vy > 0 ? "jump" : "fall")
      : moving
        ? "run"
        : "idle";
    if (state === player.state) return;

    const previous = sprites[player.state];
    if (previous.video) previous.media.pause();
    player.state = state;

    const active = sprites[player.state];
    if (!active.video) return;
    active.media.currentTime = 0;
    active.media.play().catch(() => {});
  }

  function drawPlayer() {
    updateSpriteState();
    const meta = sprites[player.state];
    const media = meta.media;
    const ready = meta.video
      ? media.readyState >= 2
      : media.complete && media.naturalWidth;
    if (!ready) return;

    if (player.state === "run") {
      media.playbackRate = clamp(0.55, Math.abs(player.vx) / MOVE_SPEED * 1.6, 1.6);
    }

    const [sx, sy, sw, sh] = meta.crop;
    const scale = clamp(0.82, height / 560, 1);
    const displayHeight = meta.height * scale;
    const displayWidth = displayHeight * (sw / sh);
    const bottom = groundY - player.y;
    const centerX = player.x - cameraX + player.w / 2;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.translate(centerX, bottom);
    ctx.scale(player.face, 1);
    ctx.drawImage(
      media,
      sx,
      sy,
      sw,
      sh,
      -displayWidth / 2,
      -displayHeight,
      displayWidth,
      displayHeight,
    );
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, width, height);
    rect(0, 0, width, height, "#eeeeee");
    drawMessage();
    drawClouds();
    drawMountains();
    drawTrees();
    drawRoad();
    drawObjects();
    drawPlayer();
  }

  function reachHome() {
    if (won) return;
    won = true;
    status.textContent = "Home reached — heading back…";
    window.setTimeout(() => {
      window.location.href = "/index.html";
    }, 520);
  }

  function frame(time) {
    const dt = Math.min(0.033, (time - lastTime) / 1000 || 0);
    lastTime = time;
    update(dt);
    render();
    window.requestAnimationFrame(frame);
  }

  function setKey(key, value) {
    if (key === "a" || key === "arrowleft") keys.left = value;
    if (key === "d" || key === "arrowright") keys.right = value;
    if (key === " " || key === "w" || key === "arrowup") keys.jump = value;
  }

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (!["a", "d", "w", " ", "arrowleft", "arrowright", "arrowup"].includes(key)) return;

    if (document.activeElement !== game) {
      const bodyHasFocus = document.activeElement === document.body || document.activeElement === null;
      if (!bodyHasFocus || !["a", "d", "w"].includes(key)) return;
      game.focus({ preventScroll: true });
    }

    event.preventDefault();
    setKey(key, true);
  });

  window.addEventListener("keyup", (event) => {
    setKey(event.key.toLowerCase(), false);
  });

  document.querySelectorAll("[data-key]").forEach((button) => {
    const key = button.dataset.key;
    const press = (value) => {
      keys[key] = value;
      game.focus({ preventScroll: true });
    };
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      press(true);
    });
    button.addEventListener("pointerup", () => press(false));
    button.addEventListener("pointercancel", () => press(false));
  });

  game.addEventListener("click", (event) => {
    const clickX = event.clientX;
    const clickY = event.clientY;
    let hitHome = false;
    eachObject((object) => {
      if (object.type !== "home") return;
      const x = object.x - cameraX;
      const y = groundY - object.y - object.h;
      if (clickX >= x && clickX <= x + object.w && clickY >= y && clickY <= y + object.h) {
        hitHome = true;
      }
    });
    if (hitHome) window.location.href = "/index.html";
  });

  game.addEventListener("pointerdown", () => game.focus({ preventScroll: true }));
  window.addEventListener("resize", resize);

  resize();
  game.focus({ preventScroll: true });
  window.requestAnimationFrame(frame);
})();
