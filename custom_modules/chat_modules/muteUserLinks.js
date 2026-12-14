let mutedUsers = new Set();
let unclickable = false;

export function setMutedUserLinks(value) {
  const lines = String(value ?? "").split(/\r?\n/).map((line) => line.trim().toLowerCase());
  unclickable = lines[0] === "unclickable";
  if (unclickable) lines.shift();
  mutedUsers = new Set(lines.filter(Boolean));
}

export function hasMutedUserLinks() {
  return mutedUsers.size > 0;
}

export function muteUserLinks($messageElement) {
  if (!mutedUsers.size) return;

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
}

setMutedUserLinks(localStorage.getItem("muteUserLinks"));
