const MESSAGE_BUFFER_SELECTOR = "#messagebuffer";
const VIDEOWRAP_SELECTOR = "#videowrap";
const MAIN_TAB_CONTAINER_SELECTOR = "#MainTabContainer";
const USERLIST_SELECTOR = "#userlist";
const USERLIST_ITEM_SELECTOR = `${USERLIST_SELECTOR} .userlist_item`;
const NINOMODE_MODULE_ID = "ninoMode";
const NINOMODE_COLLAPSED_STORAGE_KEY = "ninoModePanelCollapsed";
const NINOMODE_DEFAULT_MAX_ROWS = 100;
const NINOMODE_SCROLL_TOLERANCE_PX = 20;
const NINOMODE_MAX_DURATION_MS = 24 * 60 * 60 * 1000;
const NINOMODE_DURATION_UNITS = {
  s: { ms: 1000, label: "second" },
  m: { ms: 60 * 1000, label: "minute" },
  h: { ms: 60 * 60 * 1000, label: "hour" },
};
const NINOMODE_COMMAND_ALLOWED_USERS = [];
const NINOMODE_COMMAND_MIN_RANK =
  typeof Rank !== "undefined" && Rank && Rank.Moderator != null
    ? Rank.Moderator
    : 2;
const NINOMODE_DEFAULT_TARGET_USERNAMES = ["Ninovalt"];
const ChatModuleUtils = window.CHAT_MODULE_UTILS;
const fesFun = window.fesFun;

if (!ChatModuleUtils) {
  throw new Error("[NinoMode] CHAT_MODULE_UTILS is not available");
}

if (!fesFun) {
  throw new Error("[NinoMode] fesFun controller is not available");
}

const {
  findUserlistRowByUsername,
  getMessageAuthor,
  getMessageContentRootElement,
  getMessageRow,
  isAuthorAllowed,
  isServerMessageRow,
  normalizeUsername,
  postStatusSystemMessage,
} = ChatModuleUtils;

const NINOMODE_COMMAND_ALLOWED_USER_SET = new Set(
  NINOMODE_COMMAND_ALLOWED_USERS.map(normalizeUsername).filter(Boolean),
);

let isNinoModuleEnabled = true;
let isNinoModeEnabled = false;
let isContaining = false;
let hasHandledCommand = false;
let hasInitialized = false;
let panelElements = null;
let isPanelPinnedToBottom = true;
let userlistObserver = null;
let videoWrapObserver = null;
let releaseTimeout = null;
let targetsByKey = createTargetMap(NINOMODE_DEFAULT_TARGET_USERNAMES);
const extractedRows = [];

// --- Targets and commands ---

// releaseAt is a timestamp, or 0 for no time limit.
function createTargetMap(usernames, releaseAt = 0) {
  const targetMap = new Map();

  for (const username of usernames || []) {
    const displayName = String(username || "").trim();
    const userKey = normalizeUsername(displayName);
    if (userKey && !targetMap.has(userKey)) {
      targetMap.set(userKey, { displayName, releaseAt });
    }
  }

  return targetMap;
}

function getDisplayNames(targetMap = targetsByKey) {
  return Array.from(targetMap.values(), (target) => target.displayName);
}

function getUnexpiredTargets(targetMap, now = Date.now()) {
  return new Map(
    Array.from(targetMap).filter(
      ([, target]) => !target.releaseAt || target.releaseAt > now,
    ),
  );
}

function getMissingNames(fromTargets, inTargets) {
  return Array.from(fromTargets)
    .filter(([userKey]) => !inTargets.has(userKey))
    .map(([, target]) => target.displayName);
}

function getConnectedTargetUsernames() {
  return getDisplayNames().filter((username) =>
    findUserlistRowByUsername(username, {
      userlistSelector: USERLIST_ITEM_SELECTOR,
    }),
  );
}

// Cytube usernames are 1-20 letters, digits, underscores or hyphens.
function parseUsernames(words) {
  return getDisplayNames(
    createTargetMap(words.filter((word) => /^[\w-]{1,20}$/.test(word))),
  );
}

function parseDuration(text) {
  const match = /^(\d{1,5})([smh])$/i.exec(text || "");
  return match
    ? Number(match[1]) * NINOMODE_DURATION_UNITS[match[2].toLowerCase()].ms
    : null;
}

function isCommandAttempt(messageText) {
  return /^(?:!|\/|\.\/)ninomode(?:\s|$)/i.test(messageText);
}

function parseNinoModeCommand(messageText) {
  const trimmedMessage = String(messageText || "").trim();
  if (!isCommandAttempt(trimmedMessage)) {
    return null;
  }

  const words = trimmedMessage.split(/[\s,]+/).slice(1).filter(Boolean);
  if (!words.length) {
    return { action: "toggle" };
  }

  const keyword = words[0].toLowerCase();
  if (words.length === 1 && /^(?:off|disable)$/.test(keyword)) {
    return { action: "off" };
  }

  if (keyword === "release") {
    const usernames = parseUsernames(words.slice(1));
    return usernames.length ? { action: "release", usernames } : null;
  }

  // A lone "10m" is a username, not a duration.
  let durationMs = 0;
  const parsedDuration =
    words.length > 1 ? parseDuration(words[words.length - 1]) : null;
  if (parsedDuration !== null) {
    if (!parsedDuration || parsedDuration > NINOMODE_MAX_DURATION_MS) {
      return null;
    }
    durationMs = parsedDuration;
    words.pop();
  }

  if (words.length === 1 && /^(?:on|enable)$/.test(keyword)) {
    return { action: "on", durationMs };
  }

  const isAdd = keyword === "add";
  const usernames = parseUsernames(isAdd ? words.slice(1) : words);
  return usernames.length
    ? { action: isAdd ? "add" : "set", usernames, durationMs }
    : null;
}

function isCommandAllowedForAuthor(authorUsername) {
  return isAuthorAllowed(authorUsername, {
    allowedUsers: NINOMODE_COMMAND_ALLOWED_USER_SET,
    minRank: NINOMODE_COMMAND_MIN_RANK,
  });
}

function formatDuration(durationMs) {
  const { h, m, s } = NINOMODE_DURATION_UNITS;
  const unit = [h, m].find(({ ms }) => durationMs % ms === 0) || s;
  const amount = durationMs / unit.ms;
  return `${amount} ${unit.label}${amount === 1 ? "" : "s"}`;
}

function formatNotice(usernames, verb, durationMs) {
  const names =
    usernames.length > 1
      ? `${usernames.slice(0, -1).join(", ")} and ${usernames[usernames.length - 1]}`
      : usernames[0];
  const suffix = durationMs ? ` for ${formatDuration(durationMs)}` : "";
  return `${names} ${usernames.length > 1 ? "have" : "has"} been ${verb}${suffix}`;
}

function postNotice(usernames, verb, durationMs = 0) {
  if (!usernames.length) {
    return;
  }

  postStatusSystemMessage(formatNotice(usernames, verb, durationMs), {
    messageBufferSelector: MESSAGE_BUFFER_SELECTOR,
    rowClass: "ninomode-system-message",
  });
}

// Cytube hides the name on consecutive messages. After rows move or a notice
// is posted, the next message needs its name again.
function forceNameOnNextMessage() {
  if (window.LASTCHAT) {
    window.LASTCHAT.name = "";
  }
}

// --- Panel ---

function readCollapsedPreference() {
  try {
    return localStorage.getItem(NINOMODE_COLLAPSED_STORAGE_KEY) === "1";
  } catch (error) {
    return false;
  }
}

function saveCollapsedPreference(isCollapsed) {
  try {
    if (isCollapsed) {
      localStorage.setItem(NINOMODE_COLLAPSED_STORAGE_KEY, "1");
    } else {
      localStorage.removeItem(NINOMODE_COLLAPSED_STORAGE_KEY);
    }
  } catch (error) {
    console.error("[NinoMode] Failed to save panel state:", error);
  }
}

// HoloPeek's chat-over-video and vertical layouts position the video
// absolutely, which leaves the panel covered or off screen.
function canShowPanel() {
  const videoWrap = document.querySelector(VIDEOWRAP_SELECTOR);
  return Boolean(
    videoWrap &&
      videoWrap.getClientRects().length &&
      window.getComputedStyle(videoWrap).position !== "absolute",
  );
}

function scrollPanelToBottom() {
  if (panelElements && isPanelPinnedToBottom) {
    panelElements.buffer.scrollTop = panelElements.buffer.scrollHeight;
  }
}

function setPanelCollapsed(isCollapsed) {
  const { body, collapseButton } = panelElements;
  body.hidden = isCollapsed;
  collapseButton.textContent = isCollapsed ? "+" : "–";
  collapseButton.title = isCollapsed ? "Expand" : "Collapse";
  collapseButton.setAttribute(
    "aria-label",
    `${collapseButton.title} Nino Containment`,
  );
  collapseButton.setAttribute("aria-expanded", String(!isCollapsed));

  if (!isCollapsed) {
    isPanelPinnedToBottom = true;
    scrollPanelToBottom();
  }
}

function createPanelElements() {
  const panel = document.createElement("div");
  panel.id = "ninomode-panel";
  panel.className = "panel panel-default";

  const heading = document.createElement("div");
  heading.className = "panel-heading";

  const title = document.createElement("span");
  title.id = "ninomode-title";
  title.textContent = "Nino Containment";

  const statusLabel = document.createElement("span");
  statusLabel.id = "ninomode-status";

  const body = document.createElement("div");
  body.className = "panel-body";

  const collapseButton = document.createElement("button");
  collapseButton.id = "ninomode-collapse";
  collapseButton.type = "button";
  collapseButton.addEventListener("click", () => {
    const isCollapsed = !body.hidden;
    setPanelCollapsed(isCollapsed);
    saveCollapsedPreference(isCollapsed);
  });
  heading.append(title, statusLabel, collapseButton);

  const emptyState = document.createElement("div");
  emptyState.id = "ninomode-empty-state";

  const buffer = document.createElement("div");
  buffer.id = "ninomode-buffer";
  buffer.className = "linewrap";
  buffer.addEventListener("scroll", () => {
    isPanelPinnedToBottom =
      buffer.scrollHeight - buffer.scrollTop - buffer.clientHeight <
      NINOMODE_SCROLL_TOLERANCE_PX;
  });
  // Emotes load after the row is added and make it taller.
  buffer.addEventListener("load", scrollPanelToBottom, true);

  body.append(emptyState, buffer);
  panel.append(heading, body);
  return { panel, statusLabel, collapseButton, body, emptyState, buffer };
}

function createPanel() {
  const videoWrap = document.querySelector(VIDEOWRAP_SELECTOR);
  const tabContainer = videoWrap.querySelector(MAIN_TAB_CONTAINER_SELECTOR);
  panelElements = createPanelElements();
  if (tabContainer) {
    tabContainer.before(panelElements.panel);
  } else {
    videoWrap.append(panelElements.panel);
  }
  setPanelCollapsed(readCollapsedPreference());
}

function removePanel() {
  if (panelElements) {
    panelElements.panel.remove();
    panelElements = null;
  }
}

function updatePanelState() {
  if (!panelElements) {
    return;
  }

  const { statusLabel, emptyState } = panelElements;
  const targetUsernames = getDisplayNames();
  const onlineCount = getConnectedTargetUsernames().length;
  const names = targetUsernames.join(", ");
  statusLabel.textContent = `${onlineCount}/${targetUsernames.length} Online`;
  statusLabel.className = `label ${onlineCount ? "label-success" : "label-default"}`;
  statusLabel.title = names;

  emptyState.hidden = extractedRows.length > 0;
  emptyState.textContent = onlineCount
    ? `Waiting for ${names} to say something.`
    : `${names} ${targetUsernames.length === 1 ? "is" : "are"} offline.`;
}

// --- Moving rows ---

function isTargetRow(rowElement) {
  const $row = $(rowElement);
  return (
    rowElement.parentNode === document.querySelector(MESSAGE_BUFFER_SELECTOR) &&
    !isServerMessageRow($row) &&
    targetsByKey.has(normalizeUsername(getMessageAuthor($row)))
  );
}

function addMissingName(rowElement) {
  if (rowElement.querySelector("strong.username")) {
    return null;
  }

  const username = getMessageAuthor($(rowElement));
  const messageElement = rowElement.lastElementChild;
  // "/me" messages already start with the name.
  if (!messageElement || messageElement.textContent.startsWith(`${username} `)) {
    return null;
  }

  const nameElement = document.createElement("span");
  const strongElement = document.createElement("strong");
  strongElement.className = "username";
  strongElement.textContent = `${username}: `;
  nameElement.append(strongElement);
  messageElement.before(nameElement);
  return nameElement;
}

function getMaxExtractedRows() {
  const maxRows = Math.floor(Number(window.CHATMAXSIZE));
  return maxRows > 0 ? maxRows : NINOMODE_DEFAULT_MAX_ROWS;
}

function extractRow(rowElement) {
  const placeholderNode = document.createComment("ninomode-placeholder");
  rowElement.replaceWith(placeholderNode);
  const addedNameElement = addMissingName(rowElement);
  panelElements.buffer.append(rowElement);
  extractedRows.push({ addedNameElement, placeholderNode, rowElement });

  while (extractedRows.length > getMaxExtractedRows()) {
    const oldestEntry = extractedRows.shift();
    oldestEntry.placeholderNode.remove();
    oldestEntry.rowElement.remove();
  }
}

function extractExistingRows() {
  const messageBuffer = document.querySelector(MESSAGE_BUFFER_SELECTOR);
  if (messageBuffer) {
    Array.from(messageBuffer.children).filter(isTargetRow).forEach(extractRow);
  }
  updatePanelState();
  scrollPanelToBottom();
}

function restoreExtractedRows() {
  if (!extractedRows.length) {
    return;
  }

  const messageBuffer = document.querySelector(MESSAGE_BUFFER_SELECTOR);
  const rowsWithoutPlaceholder = [];

  for (const entry of extractedRows.splice(0)) {
    if (entry.addedNameElement) {
      entry.addedNameElement.remove();
    }

    if (entry.placeholderNode.parentNode) {
      entry.placeholderNode.replaceWith(entry.rowElement);
    } else {
      rowsWithoutPlaceholder.push(entry.rowElement);
    }
  }

  // Chat trims its oldest nodes first, so these belong at the top.
  if (messageBuffer && rowsWithoutPlaceholder.length) {
    messageBuffer.prepend(...rowsWithoutPlaceholder);
  }

  if (window.SCROLLCHAT && typeof window.scrollChat === "function") {
    window.scrollChat();
  }
}

// Contains rows while the panel can be seen, and returns them to chat when it
// can't. Returns whether rows are being contained.
function syncContainment() {
  const shouldContain = isNinoModeEnabled && canShowPanel();
  const isPanelReady = Boolean(panelElements && panelElements.panel.isConnected);
  if (shouldContain === isContaining && (!shouldContain || isPanelReady)) {
    return isContaining;
  }

  restoreExtractedRows();
  forceNameOnNextMessage();
  removePanel();
  isContaining = shouldContain;
  if (isContaining) {
    createPanel();
    extractExistingRows();
  }
  return isContaining;
}

// --- Mode state ---

function attachObservers() {
  const userlist = document.querySelector(USERLIST_SELECTOR);
  if (userlist && !userlistObserver) {
    userlistObserver = new MutationObserver(updatePanelState);
    userlistObserver.observe(userlist, { childList: true });
  }

  const videoWrap = document.querySelector(VIDEOWRAP_SELECTOR);
  if (videoWrap && !videoWrapObserver && typeof ResizeObserver === "function") {
    videoWrapObserver = new ResizeObserver(syncContainment);
    videoWrapObserver.observe(videoWrap);
  }
}

function detachObservers() {
  if (userlistObserver) {
    userlistObserver.disconnect();
    userlistObserver = null;
  }
  if (videoWrapObserver) {
    videoWrapObserver.disconnect();
    videoWrapObserver = null;
  }
}

function scheduleNextRelease() {
  clearTimeout(releaseTimeout);
  releaseTimeout = null;

  const releaseTimes = Array.from(
    targetsByKey.values(),
    (target) => target.releaseAt,
  ).filter(Boolean);
  if (isNinoModeEnabled && releaseTimes.length) {
    releaseTimeout = setTimeout(
      releaseExpiredTargets,
      Math.max(0, Math.min(...releaseTimes) - Date.now()),
    );
  }
}

function releaseExpiredTargets() {
  const remainingTargets = getUnexpiredTargets(targetsByKey);
  applyMode(remainingTargets.size > 0, remainingTargets, { announce: true });
}

function applyMode(nextEnabled, nextTargets, options = {}) {
  const previousTargets = isNinoModeEnabled ? targetsByKey : new Map();
  const activeTargets = nextEnabled ? nextTargets : new Map();
  const containedNames = getMissingNames(activeTargets, previousTargets);
  const releasedNames = getMissingNames(previousTargets, activeTargets);

  if (containedNames.length || releasedNames.length) {
    restoreExtractedRows();
  }

  isNinoModeEnabled = nextEnabled;
  targetsByKey = nextTargets.size
    ? nextTargets
    : createTargetMap(NINOMODE_DEFAULT_TARGET_USERNAMES);
  if (!isNinoModeEnabled) {
    // Time limits only apply while the mode is on.
    targetsByKey = createTargetMap(getDisplayNames());
  }

  if (syncContainment()) {
    extractExistingRows();
  }
  if (isNinoModeEnabled) {
    attachObservers();
  } else {
    detachObservers();
  }
  scheduleNextRelease();

  if (options.announce) {
    postNotice(releasedNames, "released");
    postNotice(containedNames, "contained", options.durationMs);
  }
  forceNameOnNextMessage();
  return isNinoModeEnabled;
}

function runCommand(command, options = {}) {
  const durationMs = command.durationMs || 0;
  const releaseAt = durationMs ? (options.sentAt || Date.now()) + durationMs : 0;
  const applyOptions = { announce: Boolean(options.announce), durationMs };
  let nextTargets = new Map(isNinoModeEnabled ? targetsByKey : []);

  switch (command.action) {
    case "toggle":
      return applyMode(!isNinoModeEnabled, targetsByKey, applyOptions);
    case "off":
      return applyMode(false, targetsByKey, applyOptions);
    case "on":
      nextTargets = createTargetMap(getDisplayNames(), releaseAt);
      break;
    case "set":
      nextTargets = createTargetMap(command.usernames, releaseAt);
      break;
    case "add":
      for (const [userKey, target] of createTargetMap(
        command.usernames,
        releaseAt,
      )) {
        nextTargets.set(userKey, target);
      }
      break;
    case "release":
      if (!isNinoModeEnabled) {
        return false;
      }
      for (const username of command.usernames) {
        nextTargets.delete(normalizeUsername(username));
      }
      break;
    default:
      return isNinoModeEnabled;
  }

  // A replayed command may already have run out.
  nextTargets = getUnexpiredTargets(nextTargets);
  return applyMode(nextTargets.size > 0, nextTargets, applyOptions);
}

// --- Module enable state ---

// The HoloPeek checkbox shares the module id. Before HoloPeek has loaded, fall
// back to the value it saved.
function isDisabledInHoloPeek() {
  const checkbox = document.getElementById(NINOMODE_MODULE_ID);
  if (checkbox) {
    return Boolean(checkbox.checked);
  }

  try {
    return localStorage.getItem(NINOMODE_MODULE_ID) !== null;
  } catch (error) {
    return false;
  }
}

function setNinoModuleEnabled(nextEnabled) {
  isNinoModuleEnabled = Boolean(nextEnabled) && !isDisabledInHoloPeek();
  if (!isNinoModuleEnabled && isNinoModeEnabled) {
    applyMode(false, targetsByKey);
  }
  return isNinoModuleEnabled;
}

function getNinoModeState() {
  const targetUsernames = getDisplayNames();
  const connectedTargetUsernames = getConnectedTargetUsernames();
  return {
    moduleEnabled: isNinoModuleEnabled,
    enabled: isNinoModeEnabled,
    containing: isContaining,
    targetUsername: targetUsernames[0] || "",
    targetUsernames,
    connectedTargetUsernames,
    isTargetConnected: connectedTargetUsernames.length > 0,
    extractedCount: extractedRows.length,
    commandMinRank: NINOMODE_COMMAND_MIN_RANK,
    allowedUsers: Array.from(NINOMODE_COMMAND_ALLOWED_USER_SET),
  };
}

// --- Chat messages ---

function getRowText($row, $messageElement) {
  const rootElement = getMessageContentRootElement($messageElement, { $row });
  return String((rootElement && rootElement.textContent) || "").trim();
}

function handleNinoModeMessage($messageElement) {
  if (!isNinoModuleEnabled) {
    return;
  }

  const $row = getMessageRow($messageElement, {
    messageBufferSelector: MESSAGE_BUFFER_SELECTOR,
  });
  if (!$row || isServerMessageRow($row)) {
    return;
  }

  const messageText = getRowText($row, $messageElement);
  if (isCommandAttempt(messageText)) {
    const isAllowed = isCommandAllowedForAuthor(getMessageAuthor($row));
    const command = parseNinoModeCommand(messageText);
    $row.remove();
    forceNameOnNextMessage();
    if (isAllowed && command) {
      hasHandledCommand = true;
      runCommand(command, { announce: true });
    }
    return;
  }

  if (!isNinoModeEnabled) {
    return;
  }

  // Wait until every other chat listener has seen the row in chat.
  const rowElement = $row[0];
  queueMicrotask(() => {
    if (syncContainment() && isTargetRow(rowElement)) {
      extractRow(rowElement);
      updatePanelState();
      scrollPanelToBottom();
    }
  });
}

// Reads "[HH:MM:SS]" from a chat row. Returns now if timestamps are hidden.
function getSentTime(timestampText, now = Date.now()) {
  const match = /(\d{1,2}):(\d{2}):(\d{2})/.exec(timestampText || "");
  if (!match) {
    return now;
  }

  const sentDate = new Date(now);
  sentDate.setHours(Number(match[1]), Number(match[2]), Number(match[3]), 0);
  // Allow for small clock differences before assuming it was yesterday.
  if (sentDate.getTime() > now + 60 * 1000) {
    sentDate.setDate(sentDate.getDate() - 1);
  }
  return sentDate.getTime();
}

// Lets people who join late pick up commands still in the chat backlog.
function replayBacklogCommands() {
  const messageBuffer = document.querySelector(MESSAGE_BUFFER_SELECTOR);
  if (!isNinoModuleEnabled || hasHandledCommand || !messageBuffer) {
    return;
  }

  let isStateKnown = false;
  for (const rowElement of Array.from(messageBuffer.children)) {
    const $row = $(rowElement);
    const messageText = getRowText($row, $row.children().last());
    if (isServerMessageRow($row) || !isCommandAttempt(messageText)) {
      continue;
    }

    const isAllowed = isCommandAllowedForAuthor(getMessageAuthor($row));
    const command = parseNinoModeCommand(messageText);
    const sentAt = getSentTime($row.children(".timestamp").text());
    $row.remove();

    // A toggle means nothing without knowing the state before it.
    if (!isAllowed || !command || (command.action === "toggle" && !isStateKnown)) {
      continue;
    }

    isStateKnown = isStateKnown || command.action !== "release";
    runCommand(command, { sentAt });
  }
}

function handleChatCleared() {
  for (const { rowElement } of extractedRows.splice(0)) {
    rowElement.remove();
  }
  updatePanelState();
}

const ninoModeApi = {
  getState: getNinoModeState,
  setModuleEnabled: setNinoModuleEnabled,
  setTargets(targetUsernames) {
    const usernames = Array.isArray(targetUsernames)
      ? targetUsernames.map(String)
      : String(targetUsernames || "").split(/[\s,]+/);
    const nextTargets = createTargetMap(parseUsernames(usernames));
    if (nextTargets.size) {
      applyMode(isNinoModeEnabled, nextTargets);
    }
    return getDisplayNames();
  },
  toggle(on) {
    const shouldEnable = Boolean(on);
    if (shouldEnable && (!fesFun.isEnabled() || !isNinoModuleEnabled)) {
      return false;
    }
    return applyMode(shouldEnable, targetsByKey);
  },
};

function initializeNinoMode() {
  if (hasInitialized) {
    return;
  }

  hasInitialized = true;
  window.ninoMode = ninoModeApi;
  fesFun.registerModule({
    id: NINOMODE_MODULE_ID,
    setEnabled: setNinoModuleEnabled,
    getState: getNinoModeState,
  });
  fesFun.registerLiveMessageHandler(handleNinoModeMessage);
  window.socket.on("clearchat", handleChatCleared);

  // Checking a command's author needs the userlist.
  if (document.querySelector(USERLIST_ITEM_SELECTOR)) {
    replayBacklogCommands();
  } else {
    window.socket.once("userlist", () => setTimeout(replayBacklogCommands, 0));
  }
}

(async function startNinoMode() {
  await window.waitForFunc("MESSAGE_PROCESSOR");
  initializeNinoMode();
})();
