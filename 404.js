(() => {
  const game = document.getElementById("game");
  const world = document.getElementById("world");
  const sprite = document.getElementById("playerSprite");
  const status = document.getElementById("status");

  const SEGMENT = 1200;
  const MOVE_SPEED = 310;
  const JUMP_SPEED = 760;
  const GRAVITY = -1900;
  const sources = {
    idle: "/assets/404/paladin-idle.webp",
    run: "/assets/stickers/paladin-run.webp",
    jump: "/assets/404/paladin-jump.webp",
    fall: "/assets/404/paladin-fall.webp",
  };
  const spriteHeights = {
    idle: 116,
    run: 116,
    jump: 94,
    fall: 116,
  };

  Object.values(sources).forEach((src) => {
    const img = new Image();
    img.src = src;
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
  let groundY = 0;
  let cameraX = 0;
  let lastTime = 0;
  let won = false;
  const segments = new Map();

  const obstacleTypes = ["rock", "stump", "bramble"];

  function createElement(object) {
    if (object.type === "home") {
      const link = document.createElement("a");
      link.className = "nf-home";
      link.href = "/index.html";
      link.textContent = "Home";
      link.setAttribute("aria-label", "Home");
      object.el = link;
    } else {
      const el = document.createElement("div");
      el.className = object.type === "platform"
        ? "nf-platform"
        : `nf-obstacle nf-obstacle--${object.kind}`;
      object.el = el;
    }
    object.el.style.width = `${object.w}px`;
    object.el.style.height = `${object.h}px`;
    world.appendChild(object.el);
  }

  function addObject(list, object) {
    createElement(object);
    list.push(object);
  }

  function buildSegment(segment) {
    const base = segment * SEGMENT;
    const list = [];

    addObject(list, {
      type: "obstacle",
      kind: obstacleTypes[Math.abs(segment) % obstacleTypes.length],
      x: base + 270,
      y: 0,
      w: 62,
      h: 46,
    });
    addObject(list, {
      type: "obstacle",
      kind: obstacleTypes[Math.abs(segment + 1) % obstacleTypes.length],
      x: base + 710,
      y: 0,
      w: 50,
      h: 58,
    });

    addObject(list, { type: "platform", x: base + 430, y: 62, w: 170, h: 18 });
    addObject(list, { type: "platform", x: base + 620, y: 132, w: 170, h: 18 });
    addObject(list, { type: "platform", x: base + 810, y: 202, w: 190, h: 18 });

    if (segment % 2 === 0) {
      addObject(list, { type: "home", x: base + 872, y: 220, w: 96, h: 52 });
    }

    if (segment % 3 === 1) {
      addObject(list, {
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

  function removeSegment(segment) {
    const list = segments.get(segment);
    if (!list) return;
    list.forEach((object) => object.el.remove());
    segments.delete(segment);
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
      if (segment < first - 1 || segment > last + 1) removeSegment(segment);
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
    groundY = height - 76;
    ensureSegments();
    render();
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

  function render() {
    document.querySelectorAll("[data-parallax]").forEach((layer) => {
      const speed = Number(layer.dataset.parallax);
      layer.style.backgroundPositionX = `${-cameraX * speed}px`;
    });

    eachObject((object) => {
      const x = object.x - cameraX;
      const y = groundY - object.y - object.h;
      object.el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    });

    const moving = Math.abs(player.vx) > 32 && (keys.left || keys.right);
    const state = !player.grounded
      ? (player.vy > 0 ? "jump" : "fall")
      : moving
        ? "run"
        : "idle";
    if (state !== player.state) {
      player.state = state;
      sprite.src = sources[state];
      sprite.style.height = `${spriteHeights[state]}px`;
    }

    const spriteHeight = spriteHeights[player.state] || 116;
    const spriteWidth = sprite.clientWidth || 100;
    const x = player.x - cameraX - (spriteWidth - player.w) / 2;
    const y = groundY - player.y - spriteHeight;
    sprite.style.transform = `translate3d(${x}px, ${y}px, 0) scaleX(${player.face})`;
  }

  function reachHome() {
    if (won) return;
    won = true;
    status.textContent = "Home reached — heading back…";
    game.classList.add("nf-game--won");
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

  game.addEventListener("pointerdown", () => game.focus({ preventScroll: true }));
  window.addEventListener("resize", resize);

  resize();
  window.requestAnimationFrame(frame);
})();
