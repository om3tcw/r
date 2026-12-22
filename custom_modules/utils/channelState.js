const STATE_URL = `https://state.mikobotecdn.win/${encodeURIComponent(String(CHANNEL.name).toLowerCase())}`;
const REQUEST_TIMEOUT_MS = 3000;
const UPDATE_INTERVAL_MS = 30 * 1000;

async function loadState() {
  try {
    const response = await fetch(STATE_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      return null;
    }
    const state = await response.json();
    const clockOffset = Date.now() - state.now;
    return {
      ...state,
      gold: state.gold.map((entry) => ({
        name: entry.name,
        endsAt: entry.endsAt + clockOffset,
      })),
    };
  } catch {
    return null;
  }
}

const ready = loadState();

async function watchState(callback) {
  let state = await ready;
  while (true) {
    if (state) {
      try {
        callback(state);
      } catch (error) {
        console.error("[ChannelState] Update failed:", error);
      }
    }
    const delay = UPDATE_INTERVAL_MS * (0.85 + Math.random() * 0.3);
    await new Promise((resolve) => setTimeout(resolve, delay));
    state = await loadState();
  }
}

window.CHANNEL_STATE = { ready, watchState };
