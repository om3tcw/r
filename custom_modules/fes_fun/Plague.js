/* Cytube /plague module */
(function () {
  "use strict";

  const MODULE_ID = "plague";
  const COMMAND_WITH_ARGS_REGEX = /^\/plague\s+"([^"]+)"\s+x(\d+)\s*$/i;
  const MESSAGE_BUFFER_SELECTOR = "#messagebuffer";
  const SPRITE_URL =
    "https://raw.githubusercontent.com/om3tcw/r/refs/heads/emotes/other/fly-sprite.png";
  const BUG_LIBRARY_PATH = "custom_modules/fes_fun/bugLibrary.js";
  const BASE_MIN_BUGS = 2;
  const BASE_MAX_BUGS = 20;

  const ChatModuleUtils = window.CHAT_MODULE_UTILS;
  const fesFun = window.fesFun;

  if (!ChatModuleUtils) {
    throw new Error("[Plague] CHAT_MODULE_UTILS is not available");
  }
  if (!fesFun) {
    throw new Error("[Plague] fesFun controller is not available");
  }

  const {
    getMessageContentRootElement,
    getMessageAuthor,
    getMessageRow,
    getTextWithEmoteTitles,
    isAuthorAllowed,
    isServerMessageRow,
    normalizeUsername,
  } = ChatModuleUtils;

  const ADMIN_RANK =
    typeof Rank !== "undefined" && Rank && Rank.Admin != null
      ? Rank.Admin
      : 3;

  let enabled = true;
  let handlerAttached = false;
  let activeController = null;
  let startRequestId = 0;

  function getWelcomeUsername() {
    const welcome = document.querySelector("#welcome");
    if (!welcome) return "";
    const match = String(welcome.textContent || "").trim().match(/^Welcome,\s*(.+?)\s*$/i);
    return match ? normalizeUsername(match[1]) : "";
  }

  function canonicalUsername(value) {
    return String(normalizeUsername(value) || "").trim().toLowerCase();
  }

  function parseCommand(root) {
    // Cheap check first: this runs for every chat message.
    if (!/^\s*\/plague(?:clear)?(?:\s|$)/i.test(root.textContent || "")) {
      return null;
    }

    const value = getTextWithEmoteTitles(root).trim();
    if (/^\/plagueclear$/i.test(value)) {
      return { type: "clear" };
    }
    if (!/^\/plague(?:\s|$)/i.test(value)) return null;

    const match = value.match(COMMAND_WITH_ARGS_REGEX);
    if (!match) return { type: "plague", malformed: true };

    const username = canonicalUsername(match[1]);
    const multiplier = Number(match[2]);
    if (!username || !Number.isSafeInteger(multiplier) || multiplier < 1) {
      return { type: "plague", malformed: true };
    }

    return { type: "plague", username, multiplier };
  }

  function stopPlague() {
    // Also cancels a start that is still waiting for the library.
    startRequestId += 1;
    if (activeController) {
      activeController.end();
      activeController = null;
    }
  }

  async function startPlague(multiplier) {
    stopPlague();
    const requestId = startRequestId;

    let BugController;
    try {
      ({ BugController } = await import(makeLiveCDNLink(BUG_LIBRARY_PATH)));
    } catch (error) {
      console.error("[Plague] Failed to load bug library:", error);
      return;
    }
    if (requestId !== startRequestId) return;

    activeController = new BugController({
      imageSprite: SPRITE_URL,
      bugWidth: 13,
      bugHeight: 14,
      num_frames: 5,
      minBugs: BASE_MIN_BUGS * multiplier,
      maxBugs: BASE_MAX_BUGS * multiplier,
      minDelay: 500,
      maxDelay: 10000,
      minSpeed: 5,
      maxSpeed: 10,
      canFly: true,
      canDie: true,
      mouseOver: "random",
      zoom: 10,
    });
  }

  function handlePlagueMessage($messageElement) {
    if (!enabled || !$messageElement || !$messageElement.length) return;

    const $row = getMessageRow($messageElement);
    if (!$row || isServerMessageRow($row)) return;

    const root = getMessageContentRootElement($messageElement, {
      $row,
      messageBufferSelector: MESSAGE_BUFFER_SELECTOR,
    });
    if (!root) return;

    const parsed = parseCommand(root);
    if (!parsed) return;

    // Read the author before detaching the row from the message buffer.
    const author = getMessageAuthor($row);

    // Hide every recognized /plague or /plagueclear command from module users.
    $row.remove();

    if (parsed.malformed) return;
    if (!isAuthorAllowed(author, { allowedUsers: new Set(), minRank: ADMIN_RANK })) {
      return;
    }

    if (parsed.type === "clear") {
      stopPlague();
      return;
    }

    // Compare case-insensitively against this browser's Cytube welcome username.
    if (canonicalUsername(getWelcomeUsername()) !== parsed.username) return;
    startPlague(parsed.multiplier);
  }

  function getState() {
    return {
      enabled,
      adminRank: ADMIN_RANK,
      active: Boolean(activeController),
    };
  }

  function setEnabled(nextEnabled) {
    enabled = Boolean(nextEnabled);
    if (!enabled) stopPlague();
    return enabled;
  }

  window.plague = {
    getState,
    stop: stopPlague,
  };

  fesFun.registerModule({
    id: MODULE_ID,
    setEnabled,
    getState,
  });

  (async function initializePlague() {
    await window.waitForFunc("MESSAGE_PROCESSOR");
    if (handlerAttached) return;
    fesFun.registerLiveMessageHandler(handlePlagueMessage);
    handlerAttached = true;
  })();
})();
