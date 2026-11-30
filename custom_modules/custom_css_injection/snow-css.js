const PADORU_CHANCE = 0.005;
const PADORU_COOLDOWN_MS = 2 * 60 * 1000;
let nextPadoruAt = 0;
let pendingPadoru = null;

function setSnowflakeSpeed(flake, speed) {
  // Change playback speed without jumping to a different point in the fall.
  for (const animation of flake.getAnimations?.() || []) {
    if (animation.animationName === "holopeek-snow-fall") {
      animation.updatePlaybackRate?.(speed);
    }
  }
}

function randomizeSnowflake(flake) {
  if (flake.classList.contains("holopeek-snow-padoru")) {
    setSnowflakeSpeed(flake, 1);
  }
  if (pendingPadoru?.parentNode === flake) {
    pendingPadoru = null;
  }
  flake.replaceChildren();
  flake.classList.remove("holopeek-snow-padoru");
  if (pendingPadoru || performance.now() < nextPadoruAt) return;
  if (Math.random() >= PADORU_CHANCE) return;

  const emotes = window.CHANNEL?.emotes;
  if (!Array.isArray(emotes)) return;
  const padorus = emotes.filter(
    (emote) =>
      emote &&
      /padoru/i.test(emote.name) &&
      typeof emote.image === "string" &&
      emote.image.trim(),
  );
  if (!padorus.length) return;

  const image = document.createElement("img");
  image.alt = "";
  image.draggable = false;
  image.decoding = "async";
  image.onload = () => {
    if (pendingPadoru !== image) return;
    pendingPadoru = null;
    if (image.parentNode === flake && flake.isConnected) {
      nextPadoruAt = performance.now() + PADORU_COOLDOWN_MS;
      flake.classList.add("holopeek-snow-padoru");
      setSnowflakeSpeed(flake, 1.25);
    }
  };
  image.onerror = () => {
    if (pendingPadoru === image) pendingPadoru = null;
    image.remove();
  };
  pendingPadoru = image;
  image.src = padorus[Math.floor(Math.random() * padorus.length)].image;
  flake.appendChild(image);
}

export function enableSnow(self) {
  if (!document.body || document.getElementById("holopeek-snow")) return;

  const snow = document.createElement("div");
  snow.id = "holopeek-snow";
  snow.setAttribute("aria-hidden", "true");
  const flakes = document.createDocumentFragment();

  for (let i = 0; i < 40; i++) {
    const flake = document.createElement("span");
    const duration = 12 + Math.random() * 18;
    flake.style.cssText = `--x:${Math.random() * 100}vw;--drift:${(Math.random() - 0.5) * 16}vw;--size:${3 + Math.random() * 4}px;--duration:${duration}s;--delay:${-Math.random() * duration}s`;
    randomizeSnowflake(flake);
    flakes.appendChild(flake);
  }

  snow.addEventListener("animationiteration", (event) => {
    if (
      event.animationName === "holopeek-snow-fall" &&
      event.target.parentNode === snow
    ) {
      randomizeSnowflake(event.target);
    }
  });
  snow.appendChild(flakes);
  document.body.appendChild(snow);
  self.cssData = `
    #holopeek-snow {
      position: fixed;
      inset: 0;
      z-index: 1031;
      overflow: hidden;
      pointer-events: none;
    }
    #holopeek-snow > span {
      position: absolute;
      top: 0;
      left: 0;
      width: calc(var(--size) + 6px);
      height: calc(var(--size) + 6px);
      opacity: 0.85;
      animation: holopeek-snow-fall var(--duration) var(--delay) linear infinite;
    }
    #holopeek-snow > span::before {
      content: "\\2744\\FE0E";
      display: block;
      color: white;
      font-family: "Segoe UI Symbol", "Apple Symbols", sans-serif;
      font-size: calc(var(--size) + 6px);
      line-height: 1;
      text-align: center;
    }
    #holopeek-snow > span.holopeek-snow-padoru {
      width: 80px;
      height: 80px;
      opacity: 1;
    }
    #holopeek-snow > span.holopeek-snow-padoru::before {
      content: none;
    }
    #holopeek-snow > span > img {
      display: none;
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    #holopeek-snow > span.holopeek-snow-padoru > img {
      display: block;
    }
    @keyframes holopeek-snow-fall {
      from { transform: translate3d(var(--x), -48px, 0); }
      to { transform: translate3d(calc(var(--x) + var(--drift)), 100vh, 0); }
    }`;
}

export function disableSnow() {
  pendingPadoru = null;
  document.getElementById("holopeek-snow")?.remove();
}
