const PADORU_COMMANDS = new Set([
  "/padoru",
  "/padorus",
  "/rollpadoru",
  "/rollpadorus",
]);
const PADORU_NAME_PATTERN = /padoru/i;
const INSTALL_FLAG = "__padoruRollInstalled";

function getPadoruEmoteNames() {
  const emotes =
    typeof CHANNEL !== "undefined" && CHANNEL && Array.isArray(CHANNEL.emotes)
      ? CHANNEL.emotes
      : [];

  return emotes
    .map((emote) => (emote && typeof emote.name === "string" ? emote.name : ""))
    .filter((name) => PADORU_NAME_PATTERN.test(name));
}

function handlePadoruKeydown(event) {
  if (event.key !== "Enter" || event.shiftKey || event.isComposing) {
    return;
  }

  const chatInput = event.target;
  if (!(chatInput instanceof HTMLInputElement) || chatInput.id !== "chatline") {
    return;
  }

  const command = chatInput.value.trim().toLowerCase();
  if (!PADORU_COMMANDS.has(command)) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation();

  const padoruNames = getPadoruEmoteNames();
  if (!padoruNames.length) {
    return;
  }

  const pick = padoruNames[Math.floor(Math.random() * padoruNames.length)];
  const newValue = `${pick} `;
  chatInput.value = newValue;
  chatInput.focus();
  chatInput.setSelectionRange(newValue.length, newValue.length);
}

if (!window[INSTALL_FLAG]) {
  window[INSTALL_FLAG] = true;
  document.addEventListener("keydown", handlePadoruKeydown, true);
}
