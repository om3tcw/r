let mutedUsers = new Set();
let unclickable = false;
let activeProcessor = null;
let scannedHistory = false;
let reportedError = false;

export function setMutedUserLinks(value, processor) {
  const lines = String(value ?? "").split(/\r?\n/).map((line) => line.trim().toLowerCase());
  unclickable = lines[0] === "unclickable";
  if (unclickable) lines.shift();
  mutedUsers = new Set(lines.filter(Boolean));

  if (!mutedUsers.size) {
    if (activeProcessor) {
      activeProcessor.unsubscribe(muteUserLinks);
      activeProcessor = null;
    }
    return;
  }

  if (activeProcessor) return;

  processor.prependTap(muteUserLinks);
  activeProcessor = processor;

  if (!scannedHistory) {
    scannedHistory = true;
    processor.runTapForExistingMessages(muteUserLinks);
  }
}

function muteUserLinks($messageElement) {
  try {
    const utils = window.CHAT_MODULE_UTILS;
    const $row = utils.getMessageRow($messageElement);
    if (!$row || utils.isServerMessageRow($row)) return;
    if (!mutedUsers.has(utils.normalizeUsername(utils.getMessageAuthor($row)))) return;

    const root = utils.getMessageContentRootElement($messageElement, { $row });
    if (!root) return;

    for (const link of root.querySelectorAll("a[href]")) {
      const text = unclickable
        ? link.textContent || link.getAttribute("href")
        : "[link]";
      link.replaceWith(document.createTextNode(text));
    }
  } catch (error) {
    if (!reportedError) {
      reportedError = true;
      console.error("[Mute User Links] Failed to filter message:", error);
    }
  }
}
