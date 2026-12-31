/* Cytube /newyears module: fireworks, falling dance emotes and a banner. */
(function () {
  "use strict";

  const MODULE_ID = "newYears";
  const COMMAND_REGEX = /^\s*\/newyears\s*$/i;
  const MESSAGE_BUFFER_SELECTOR = "#messagebuffer";
  const OVERLAY_ID = "new-years-overlay";
  const STYLE_ID = "new-years-style";
  const IMAGE_URL = makeLiveCDNLink("other/newyears2027.png");
  const SHOW_DURATION_MS = 16000;
  const LAUNCH_STOP_MS = 13500; // lets the last bursts fade out
  const LAUNCH_INTERVAL_MS = 380;
  const SPARKS_PER_BURST = 70;
  const GRAVITY = 160; // px/s^2
  const DANCE_EMOTES = [
    ":kafdance:",
    ":iddance:",
    ":meldance:",
    ":mamahyperdance:",
    ":deadbeatdance:",
    ":suidance:",
    ":oliviadance:",
    ":radendance:",
    ":dorodance:",
    ":rratdance:",
    ":dorobreakdance:",
    ":ayamedance:",
  ];
  const DANCE_WAVES = 3; // each emote falls once per wave
  const DANCE_FALL_MIN_MS = 5000;
  const DANCE_FALL_MAX_MS = 7000;

  const ChatModuleUtils = window.CHAT_MODULE_UTILS;
  const fesFun = window.fesFun;

  if (!ChatModuleUtils) {
    throw new Error("[NewYears] CHAT_MODULE_UTILS is not available");
  }
  if (!fesFun) {
    throw new Error("[NewYears] fesFun controller is not available");
  }

  const {
    getMessageAuthor,
    getMessageContentRootElement,
    getMessageRow,
    isAuthorAllowed,
    isServerMessageRow,
  } = ChatModuleUtils;

  const MIN_RANK =
    typeof Rank !== "undefined" && Rank && Rank.Moderator != null
      ? Rank.Moderator
      : 2;

  let enabled = true;
  let stopActiveShow = null;

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    // The white glow keeps the black "2027" readable on the dark page.
    style.textContent = `
      #${OVERLAY_ID} {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 2147483000;
        animation: new-years-fade ${SHOW_DURATION_MS}ms linear both;
      }
      #${OVERLAY_ID} canvas {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
      }
      #${OVERLAY_ID} .new-years-dancer {
        position: absolute;
        bottom: 100%;
        height: 90px;
        width: auto;
        max-width: 160px;
        object-fit: contain;
        transform: translateX(-50%);
        animation: new-years-fall linear both;
      }
      #${OVERLAY_ID} .new-years-banner {
        position: absolute;
        inset: 0;
        margin: auto;
        width: min(538px, 80vw);
        max-height: 80vh;
        object-fit: contain;
        filter: drop-shadow(0 0 2px #fff) drop-shadow(0 0 5px #fff);
        animation: new-years-pop 700ms cubic-bezier(0.2, 1.5, 0.4, 1) both;
      }
      @keyframes new-years-fade {
        0%, 93% { opacity: 1; }
        100% { opacity: 0; }
      }
      @keyframes new-years-fall {
        to { transform: translate(-50%, calc(100vh + 100%)); }
      }
      @keyframes new-years-pop {
        from { transform: scale(0); }
        to { transform: scale(1); }
      }
    `;
    document.head.appendChild(style);
  }

  function startFireworks(canvas) {
    const context = canvas.getContext("2d");
    if (!context) return () => {};

    const startedAt = performance.now();
    let rockets = [];
    let sparks = [];
    let lastFrameAt = startedAt;
    let nextLaunchAt = startedAt;
    let frameId = 0;

    function launchRocket() {
      const flightSeconds = 0.7 + Math.random() * 0.4;
      const targetY = canvas.height * (0.1 + Math.random() * 0.45);
      rockets.push({
        x: canvas.width * (0.05 + Math.random() * 0.9),
        y: canvas.height,
        vx: (Math.random() - 0.5) * 80,
        vy: (targetY - canvas.height) / flightSeconds,
        life: flightSeconds,
        hue: Math.random() * 360,
      });
    }

    function burst(rocket) {
      const power = 180 + Math.random() * 160;
      for (let i = 0; i < SPARKS_PER_BURST; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = power * Math.sqrt(Math.random());
        const maxLife = 1 + Math.random() * 0.8;
        sparks.push({
          x: rocket.x,
          y: rocket.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: maxLife,
          maxLife,
          hue: rocket.hue + (Math.random() - 0.5) * 50,
        });
      }
    }

    function drawTrail(particle, seconds, width, alpha) {
      context.strokeStyle = `hsla(${particle.hue}, 100%, 65%, ${alpha})`;
      context.lineWidth = width;
      context.beginPath();
      context.moveTo(particle.x, particle.y);
      context.lineTo(
        particle.x - particle.vx * seconds,
        particle.y - particle.vy * seconds,
      );
      context.stroke();
    }

    function frame(now) {
      // Cap the step so a tab returning from the background doesn't jump.
      const dt = Math.min((now - lastFrameAt) / 1000, 0.05);
      lastFrameAt = now;

      if (
        canvas.width !== window.innerWidth ||
        canvas.height !== window.innerHeight
      ) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.lineCap = "round";

      if (now >= nextLaunchAt && now - startedAt < LAUNCH_STOP_MS) {
        launchRocket();
        nextLaunchAt = now + LAUNCH_INTERVAL_MS * (0.5 + Math.random());
      }

      rockets = rockets.filter((rocket) => {
        rocket.x += rocket.vx * dt;
        rocket.y += rocket.vy * dt;
        rocket.life -= dt;
        if (rocket.life <= 0) {
          burst(rocket);
          return false;
        }
        drawTrail(rocket, 0.05, 3, 0.9);
        return true;
      });

      const drag = Math.exp(-1.2 * dt);
      sparks = sparks.filter((spark) => {
        spark.vx *= drag;
        spark.vy = spark.vy * drag + GRAVITY * dt;
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        spark.life -= dt;
        if (spark.life <= 0) return false;
        drawTrail(spark, 0.06, 2.5, spark.life / spark.maxLife);
        return true;
      });

      frameId = requestAnimationFrame(frame);
    }

    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }

  function shuffle(items) {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function createDancers() {
    const channelEmotes =
      typeof CHANNEL !== "undefined" && CHANNEL && Array.isArray(CHANNEL.emotes)
        ? CHANNEL.emotes
        : [];
    // Emotes missing from the channel are skipped.
    const imageUrls = DANCE_EMOTES.map((name) =>
      channelEmotes.find((emote) => emote && emote.name === name),
    )
      .filter((emote) => emote && emote.image)
      .map((emote) => emote.image);

    const dancers = [];
    const waveGapMs = (SHOW_DURATION_MS - DANCE_FALL_MAX_MS) / DANCE_WAVES;
    for (let wave = 0; wave < DANCE_WAVES; wave += 1) {
      // One column per emote spreads each wave across the whole page.
      shuffle(imageUrls).forEach((url, column) => {
        const dancer = document.createElement("img");
        const left = ((column + 0.2 + Math.random() * 0.6) / imageUrls.length) * 100;
        const fallMs =
          DANCE_FALL_MIN_MS +
          Math.random() * (DANCE_FALL_MAX_MS - DANCE_FALL_MIN_MS);
        dancer.className = "new-years-dancer";
        dancer.src = url;
        dancer.alt = "";
        dancer.style.left = `${left}%`;
        dancer.style.animationDuration = `${fallMs}ms`;
        dancer.style.animationDelay = `${(wave + Math.random()) * waveGapMs}ms`;
        dancers.push(dancer);
      });
    }
    return dancers;
  }

  function stopShow() {
    if (stopActiveShow) stopActiveShow();
  }

  function startShow() {
    // A repeat while the show is running is ignored.
    if (!enabled || stopActiveShow) return false;

    injectStyles();
    const overlay = document.createElement("div");
    overlay.id = OVERLAY_ID;
    const canvas = document.createElement("canvas");
    const banner = document.createElement("img");
    banner.className = "new-years-banner";
    banner.src = IMAGE_URL;
    banner.alt = "Happy New Year 2027";
    overlay.append(canvas, ...createDancers(), banner);
    document.body.appendChild(overlay);

    const stopFireworks = startFireworks(canvas);
    const endTimer = setTimeout(stopShow, SHOW_DURATION_MS);

    stopActiveShow = () => {
      stopActiveShow = null;
      clearTimeout(endTimer);
      stopFireworks();
      overlay.remove();
    };
    return true;
  }

  function handleMessage($messageElement) {
    if (!enabled) return;

    const $row = getMessageRow($messageElement);
    if (!$row || isServerMessageRow($row)) return;

    const root = getMessageContentRootElement($messageElement, {
      $row,
      messageBufferSelector: MESSAGE_BUFFER_SELECTOR,
    });
    if (!root || !COMMAND_REGEX.test(root.textContent || "")) return;

    // Read the author before detaching the row from the message buffer.
    const author = getMessageAuthor($row);
    $row.remove();

    if (isAuthorAllowed(author, { minRank: MIN_RANK })) startShow();
  }

  function getState() {
    return { enabled, minRank: MIN_RANK, active: Boolean(stopActiveShow) };
  }

  function setEnabled(nextEnabled) {
    enabled = Boolean(nextEnabled);
    if (!enabled) stopShow();
    return enabled;
  }

  window.newYears = { getState, start: startShow, stop: stopShow };

  fesFun.registerModule({ id: MODULE_ID, setEnabled, getState });

  (async function initializeNewYears() {
    await window.waitForFunc("MESSAGE_PROCESSOR");
    fesFun.registerLiveMessageHandler(handleMessage);
  })();
})();
