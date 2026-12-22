const ChatModuleUtils = window.CHAT_MODULE_UTILS;
const fesFun = window.fesFun;

if (!ChatModuleUtils) {
  throw new Error("[UserWordReplacement] CHAT_MODULE_UTILS is not available");
}
if (!fesFun) {
  throw new Error("[UserWordReplacement] fesFun controller is not available");
}

const SPACED_WORD_CHARACTER =
  "[\\p{sc=Latin}\\p{sc=Cyrillic}\\p{sc=Greek}\\p{N}_]";

let everyoneSwaps = null;
let chosenUserSwaps = null;
let chosenUsernames = new Set();
let loadedWords = "";

function createSwaps(entries) {
  const entriesByWord = new Map();
  for (const { from, to } of entries) {
    const key = from.toLowerCase();
    if (!entriesByWord.has(key)) {
      entriesByWord.set(key, { from, to });
    }
  }
  if (!entriesByWord.size) {
    return null;
  }

  const startsSpaced = new RegExp(`^${SPACED_WORD_CHARACTER}`, "u");
  const endsSpaced = new RegExp(`${SPACED_WORD_CHARACTER}$`, "u");
  const pattern = Array.from(entriesByWord.values())
    .sort((a, b) => b.from.length - a.from.length)
    .map(
      ({ from }) =>
        (startsSpaced.test(from) ? `(?<!${SPACED_WORD_CHARACTER})` : "") +
        ChatModuleUtils.escapeRegExp(from) +
        (endsSpaced.test(from) ? `(?!${SPACED_WORD_CHARACTER})` : ""),
    )
    .join("|");
  return { entriesByWord, regex: new RegExp(pattern, "giu") };
}

function getSwap(swaps, text) {
  const entry = swaps.entriesByWord.get(text.toLowerCase());
  return entry ? entry.to : null;
}

function getChannelEmote(name) {
  const emoteMap = (window.CHANNEL && CHANNEL.emoteMap) || {};
  const escapedName = name
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
  const key = [name, escapedName].find((candidate) =>
    Object.hasOwn(emoteMap, candidate),
  );
  return key ? emoteMap[key] : null;
}

function createReplacementNode(to, originalText) {
  const emote = getChannelEmote(to);
  const isImageLink = /^https:\/\/\S+$/i.test(to);
  if (!emote && !isImageLink) {
    return document.createTextNode(to);
  }

  const title = emote ? to : originalText;
  if (window.USEROPTS && USEROPTS.no_emotes) {
    return document.createTextNode(title);
  }
  const image = document.createElement("img");
  image.className = "channel-emote";
  image.src = emote ? emote.image : to;
  image.title = title;
  image.alt = title;
  return image;
}

function getTextNodes(rootElement) {
  const walker = document.createTreeWalker(rootElement, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) {
    if (!walker.currentNode.parentElement.closest("script, style")) {
      textNodes.push(walker.currentNode);
    }
  }
  return textNodes;
}

function swapText(textNode, swaps) {
  const text = textNode.nodeValue;
  const nodes = [];
  let position = 0;
  for (const match of text.matchAll(swaps.regex)) {
    const to = getSwap(swaps, match[0]);
    if (to == null) {
      continue;
    }
    nodes.push(
      text.slice(position, match.index),
      createReplacementNode(to, match[0]),
    );
    position = match.index + match[0].length;
  }
  if (nodes.length) {
    textNode.replaceWith(...nodes, text.slice(position));
  }
}

function swapWordsInMessage(rootElement, swaps) {
  const textNodes = getTextNodes(rootElement);
  const emoteNodes = ChatModuleUtils.getEmoteNodesFromRoot(rootElement);
  textNodes.forEach((textNode) => swapText(textNode, swaps));
  emoteNodes.forEach((emoteNode) => {
    const title = String(emoteNode.getAttribute("title") || "").trim();
    const to = getSwap(swaps, title);
    if (to != null) {
      emoteNode.replaceWith(createReplacementNode(to, title));
    }
  });
}

function handleMessage($messageElement) {
  if (!everyoneSwaps && !chosenUserSwaps) {
    return;
  }
  const $row = ChatModuleUtils.getMessageRow($messageElement);
  if (!$row || ChatModuleUtils.isServerMessageRow($row)) {
    return;
  }
  const rootElement = ChatModuleUtils.getMessageContentRootElement(
    $messageElement,
    { $row },
  );
  if (!rootElement || /^\s*(?:!|\/|\.\/)\w/.test(rootElement.textContent)) {
    return;
  }

  const author = ChatModuleUtils.normalizeUsername(
    ChatModuleUtils.getMessageAuthor($row),
  );
  const swaps = chosenUsernames.has(author) ? chosenUserSwaps : everyoneSwaps;
  if (swaps) {
    swapWordsInMessage(rootElement, swaps);
  }
}

function updateWords(state) {
  const words = state.words || { everyone: [], usernames: [], userWords: [] };
  const nextWords = JSON.stringify(words);
  if (nextWords === loadedWords) {
    return;
  }
  everyoneSwaps = createSwaps(words.everyone);
  chosenUserSwaps = createSwaps([...words.userWords, ...words.everyone]);
  chosenUsernames = new Set(
    words.usernames.map(ChatModuleUtils.normalizeUsername),
  );
  loadedWords = nextWords;
}

(async function startUserWordReplacement() {
  if (!window.CHANNEL_STATE) {
    return;
  }
  await window.waitForFunc("MESSAGE_PROCESSOR");
  fesFun.registerLiveMessageHandler(handleMessage);
  window.CHANNEL_STATE.watchState(updateWords);
})();
