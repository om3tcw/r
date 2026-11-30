import { formatTimeZoneOptionLabel } from "../utils/timeZoneLabel.js";

function chatToVideoRatio(self) {
  self.cssData = `#videowrap { width: ${100 - self.value}%}
        #videowrap-header { display: none; }
        #chatwrap { width: ${self.value}%}}`;
}

function chatTransparency(self) {
  const alpha = (100 - self.value) / 100;
  const bgColor = `rgba(0, 0, 0, ${alpha})`;
  self.cssData = `#userlist, #messagebuffer { background-color: ${bgColor} !important; }
        .linewrap { background-color: ${bgColor}; }`;
}

//test this with localstorage
//nuke it asap
function chatVideoOnly(self) {
  self.lunaButton = $("<button>", { id: "lunaButton" });

  $("body").append(self.lunaButton);
  self.lunaButton.css({
    width: "46px",
    height: "100px",
    background: `url('${CURRENT_CDN}/custom_modules/holopeek/lunapeek.png')`,
    position: "absolute",
    right: "0",
    top: "0",
    padding: "0",
    "z-index": "2147483647",
    border: "none",
    outline: "none",
    opacity: "0",
    transition: ".25s",
  });
  self.lunaButton.hover(
    function mouseEnter() {
      $(this).css("opacity", 1);
    },
    function mouseLeave() {
      $(this).css("opacity", 0);
    },
  );

  const $chatwrap = $(chatwrap);
  self.cssData = `
        #mainpage { padding-top: 0 !important; background: #000 !important; }
        ::-webkit-scrollbar { width: 0 !important; } *{ scrollbar-width: none !important; }
        #chatheader, #userlist, #videowrap-header, #vidchatcontrols, #pollwrap, #MainTabContainer, .timestamp, nav.navbar { display: none !important; }
        #chatwrap { position: fixed; width: 100%; }
        #videowrap {
            width: 100vw;
            height: 56.25vw;
            max-height: 100vh;
            max-width: 177.78vh;
            position: absolute;
            margin: 0 0 0 auto !important;
            padding: 0 !important;
            top: 0;
            bottom: 0;
            left: 0;
            right: 0;
        }
        form input#chatline { padding: 8px; background: none; }
        #emotebtndiv + form { background: none; image-rendering: pixelated; }
        #chatinputrow { flex-direction: row; }
        #messagebuffer div.nick-hover .username { color: #84f !important; }
        #messagebuffer div.nick-highlight .username { color: #f8f !important; }
        #messagebuffer div.nick-highlight.nick-hover .username { color: #fff !important; }
        #messagebuffer div {
        background-color: #0000 !important;
        box-shadow: none !important;
        }
        .linewrap {
        background-color: #0000 !important;
        box-shadow: none !important;
        text-shadow:
            1px 0 #000, 0 1px #000, -1px 0 #000, 0 -1px #000,
            2px 0 2px #000, 0 2px 2px #000, -2px 0 2px #000, 0 -2px 2px #000,
            1px 1px #000, 1px -1px #000, -1px 1px #000, -1px -1px #000 !important;
        }
        .username {
            text-shadow:
                1px 0 #000, 0 1px #000, -1px 0 #000, 0 -1px #000,
                2px 0 2px #000, 0 2px 2px #000, -2px 0 2px #000, 0 -2px 2px #000,
                1px 1px #000, 1px -1px #000, -1px 1px #000, -1px -1px #000 !important;
        }
        form { background: none !important; }
        #chatline {
            box-shadow: none !important;
            height: 20px;
            background-size: 44px !important;
            background-position: 0 -8px !important;
        }
        input.form-control[type=text] {
            color: #fff;
            height: 20px;
            text-shadow:
                1px 0 #000, 0 1px #000, -1px 0 #000, 0 -1px #000,
                2px 0 2px #000, 0 2px 2px #000, -2px 0 2px #000, 0 -2px 2px #000,
                1px 1px #000, 1px -1px #000, -1px 1px #000, -1px -1px #000 !important;
        }
        #main { height: 100% !important; }
        input.form-control[type=text]::placeholder { color: #ccc !important; }
        :focus::-webkit-input-placeholder { color: #ccc !important; }
        .embed-responsive { max-height: 100% !important; }
        #lunaButton { display: block; !important; }`;
  self.lunaButton.on("click", () => {
    const isToggled = $chatwrap.css("pointer-events") !== "none";

    $chatwrap.css({
      "pointer-events": isToggled ? "none" : "all",
      opacity: isToggled ? 0.25 : 1,
    });
  });
}

function changeHoloPeekImage(self) {
  let imageUrl = self.inputElement.val();
  let $holoPeekImg = $("#holopeek_img");
  $holoPeekImg.css("background-image", `url(${imageUrl})`);
  window.setupAnimationForHoloPeekImg($holoPeekImg, imageUrl);
}

//Needs globally visible scope for the tabcontainer
function cleanupVerticalLayout(self) {
  window.$tabContainer.show();
}

//Globally visible scope update
function verticalLayout(self) {
  if ($("#videowrap").length < 1) {
    window.restoreVideo();
  }
  self.tabs = window.$tabContainer.hide();
  self.cssData = `
        #main.flex > #chatwrap {
            position: fixed;
            width: 100%;
            height: auto !important;
            top: min(60vw, calc(100vh - 180px));
            bottom: 0;
        }
        #main.flex > #videowrap {
            width: 100vw;
            height: 56.25vw !important;
            max-height: calc(100vh - 32px);
            max-width: 177.78vh;
            position: absolute;
            margin: 0 0 0 auto !important;
            padding: 0 !important;
            top: 32px;
            bottom: auto;
            left: 0;
            right: 0;
        }
        #main.flex { height: 100% !important; }
        .linewrap {
            background-color: #0000 !important;
            box-shadow: none !important;
        }
        #main.flex > #videowrap > #videowrap-header { display: none !important; }
        `;
}

function enableSnow(self) {
  if (!document.body || document.getElementById("holopeek-snow")) return;

  const snow = document.createElement("div");
  snow.id = "holopeek-snow";
  snow.setAttribute("aria-hidden", "true");
  const flakes = document.createDocumentFragment();

  for (let i = 0; i < 40; i++) {
    const flake = document.createElement("span");
    const duration = 12 + Math.random() * 18;
    flake.style.cssText = `--x:${Math.random() * 100}vw;--drift:${(Math.random() - 0.5) * 16}vw;--size:${3 + Math.random() * 4}px;--duration:${duration}s;--delay:${-Math.random() * duration}s`;
    flakes.appendChild(flake);
  }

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
      opacity: 1;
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
    @keyframes holopeek-snow-fall {
      from { transform: translate3d(var(--x), -16px, 0); }
      to { transform: translate3d(calc(var(--x) + var(--drift)), 100vh, 0); }
    }`;
}

function disableSnow() {
  document.getElementById("holopeek-snow")?.remove();
}

let blackBg = makeLiveCDNLink("custom_modules/holopeek/black.png");
let polkaPeek = makeLiveCDNLink("custom_modules/holopeek/polkapeek.png");

const NND_MODE_ID = "nndMode";
const NND_EMOTES_ONLY_ID = "nndEmotesOnly";
const NND_PLAYER_ONLY_ID = "nndPlayerOnly";
const TIME_TOKEN_FORMAT_PREFERENCE_ID = "timeTokenFormatPreference";
const MOTD_TIME_ZONE_PREFERENCE_ID = "motdTimeZone";

function getMotdTimeZoneOptions() {
  let detectedTimeZone = "UTC";
  try {
    detectedTimeZone =
      Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch (error) {}

  let supportedTimeZones = [];
  try {
    supportedTimeZones = Intl.supportedValuesOf("timeZone");
  } catch (error) {
    supportedTimeZones = [
      "UTC",
      "Europe/London",
      "America/New_York",
      "America/Los_Angeles",
      "Asia/Tokyo",
      "Australia/Sydney",
    ];
  }

  const selectableTimeZones = [
    "UTC",
    ...supportedTimeZones.filter((timeZone) => timeZone !== "UTC"),
  ];

  return [
    {
      value: "auto",
      label: `Automatic (${formatTimeZoneOptionLabel(detectedTimeZone)})`,
    },
    ...selectableTimeZones.map((timeZone) => ({
      value: timeZone,
      label: formatTimeZoneOptionLabel(timeZone),
    })),
  ];
}

function applyMotdTimeZonePreference(self) {
  window.MOTD_TIME_ZONE = self.value === "auto" ? "" : self.value;
  window.dispatchEvent(
    new CustomEvent("motdTimeZoneChange", {
      detail: { value: window.MOTD_TIME_ZONE },
    }),
  );
}

function applyTimeTokenFormatPreference(self) {
  window.TIME_TOKEN_FORMAT_PREFERENCE = self.value;
  window.dispatchEvent(
    new CustomEvent("timeTokenPreferenceChange", {
      detail: { value: self.value },
    }),
  );
}

async function setFesFunHoloPeekModuleEnabled(moduleId, nextEnabled) {
  await window.waitForFunc("fesFun");

  if (!window.fesFun || typeof window.fesFun.setModuleEnabled !== "function") {
    return false;
  }

  const didSetModuleState = window.fesFun.setModuleEnabled(
    moduleId,
    nextEnabled,
  );
  return didSetModuleState != null ? didSetModuleState : false;
}

function disableHoloPeekOption(optionId) {
  const $checkbox = $(`#${optionId}`);
  if ($checkbox.length && $checkbox.prop("checked")) {
    $checkbox.prop("checked", false);
    $checkbox.triggerHandler("click");
  }
}

export const holoPeekObjects = [
  {
    optionName: MOTD_TIME_ZONE_PREFERENCE_ID,
    optionDescription: "MOTD Timezone",
    group: "Chat",
    type: "dropdown",
    alwaysEnabled: true,
    defaultValue: "auto",
    options: getMotdTimeZoneOptions(),
    optionFunc: applyMotdTimeZonePreference,
  },
  {
    optionName: TIME_TOKEN_FORMAT_PREFERENCE_ID,
    optionDescription: "@time Format",
    group: "Chat",
    type: "dropdown",
    alwaysEnabled: true,
    defaultValue: "dmy24",
    options: [
      { value: "dmy24", label: "DD/MM/YY 24-hour" },
      { value: "dmy12", label: "DD/MM/YY 12-hour" },
      { value: "mdy24", label: "MM/DD/YY 24-hour" },
      { value: "mdy12", label: "MM/DD/YY 12-hour" },
    ],
    optionFunc: applyTimeTokenFormatPreference,
  },
  {
    optionName: NND_MODE_ID,
    optionDescription: "NND Mode",
    group: "Fun Modules",
    optionFunc: (self) => {
      const enabled = self.checkbox.prop("checked");
      if (enabled) {
        disableHoloPeekOption(NND_EMOTES_ONLY_ID);
      }
      localStorage.setItem("holopeek_nndMode", enabled);
      (async () => {
        await window.waitForFunc("toggleNNDMode");
        await window.waitForFunc("setNNDEmotesOnlyMode");
        window.setNNDEmotesOnlyMode(false);
        window.toggleNNDMode(enabled);
      })();
    },
    cleanupFunc: () => {
      localStorage.removeItem("holopeek_nndMode");
      (async () => {
        await window.waitForFunc("toggleNNDMode");
        window.toggleNNDMode(false);
      })();
    },
  },
  {
    optionName: NND_EMOTES_ONLY_ID,
    optionDescription: "NND Emotes Only",
    group: "Fun Modules",
    optionFunc: (self) => {
      const enabled = self.checkbox.prop("checked");
      if (enabled) {
        disableHoloPeekOption(NND_MODE_ID);
      }
      (async () => {
        await window.waitForFunc("toggleNNDMode");
        await window.waitForFunc("setNNDEmotesOnlyMode");
        window.setNNDEmotesOnlyMode(enabled);
        window.toggleNNDMode(enabled);
      })();
    },
    cleanupFunc: () => {
      (async () => {
        await window.waitForFunc("toggleNNDMode");
        await window.waitForFunc("setNNDEmotesOnlyMode");
        window.setNNDEmotesOnlyMode(false);
        window.toggleNNDMode(false);
      })();
    },
  },
  {
    optionName: NND_PLAYER_ONLY_ID,
    optionDescription: "NND Player Only",
    group: "Fun Modules",
    optionFunc: (self) => {
      const enabled = self.checkbox.prop("checked");
      localStorage.setItem(NND_PLAYER_ONLY_ID, enabled);
      (async () => {
        await window.waitForFunc("setNNDPlayerOnlyMode");
        window.setNNDPlayerOnlyMode(enabled);
      })();
    },
    cleanupFunc: () => {
      localStorage.removeItem(NND_PLAYER_ONLY_ID);
      (async () => {
        await window.waitForFunc("setNNDPlayerOnlyMode");
        window.setNNDPlayerOnlyMode(false);
      })();
    },
  },
  {
    optionName: "snow",
    optionDescription: "Snow",
    optionFunc: enableSnow,
    cleanupFunc: disableSnow,
  },
  {
    optionName: "verticalLayout",
    optionDescription: "Vertical Layout",
    optionFunc: verticalLayout,
    cleanupFunc: cleanupVerticalLayout,
  },
  {
    optionName: "removeVideo",
    optionDescription: "Remove Video",
    optionFunc: () => {
      (async () => {
        await window.waitForFunc("removeVideo");
        window.removeVideo(true);
      })();
    },
    cleanupFunc: () => {
      (async () => {
        await window.waitForFunc("restoreVideo");
        window.restoreVideo(false);
      })();
    },
  },
  {
    optionName: "changeBackground",
    optionDescription: "Custom Background",
    optionFunc: (self) =>
      (self.cssData = `body { background-image: url(${self.inputElement.val()}); }`),
    type: "text",
    defaultValue: blackBg,
  },
  {
    optionName: "changeHoloPeekImage",
    optionDescription: "Change HoloPeek Image",
    optionFunc: changeHoloPeekImage,
    type: "text",
    defaultValue: polkaPeek,
  },
  {
    optionName: "imageHover",
    optionDescription: "Image hover will never be real",
  },
  {
    optionName: "revealSpoilers",
    optionDescription: "Reveal Spoilers",
    optionFunc: (self) => (self.cssData = `.spoiler { color: #ff8; }`),
  },
  {
    optionName: "chatToVideoRatio",
    optionDescription: "Chat:Video Ratio",
    optionFunc: chatToVideoRatio,
    type: "range",
    defaultValue: 50,
  },
  {
    optionName: "chatTransparency",
    optionDescription: "Chat Transparency",
    optionFunc: chatTransparency,
    type: "range",
    defaultValue: 50,
  },
  {
    optionName: "invertChatPosition",
    optionDescription: "Invert Chat Position",
    optionFunc: (self) =>
      (self.cssData = `#main { flex-direction: row-reverse !important; }`),
  },
  {
    optionName: "hidePlaylist",
    optionDescription: "Hide Playlist",
    optionFunc: (self) =>
      (self.cssData = `#MainTabContainer { display: none; }`),
  },
  {
    optionName: "hideNavBar",
    optionDescription: "Hide Navbar",
    optionFunc: (self) =>
      (self.cssData = `#mainpage { padding-top: 0 !important; }
            nav.navbar { display: none !important; }`),
  },
  {
    optionName: "hideScrollbars",
    optionDescription: "Hide Scrollbars",
    optionFunc: (self) =>
      (self.cssData = `::-webkit-scrollbar { width: 0 !important; }
            * { scrollbar-width: none !important; }`),
  },
  {
    optionName: "chatVideoOnly",
    optionDescription: "Chat & Video only",
    optionFunc: chatVideoOnly,
    cleanupFunc: (self) => self.lunaButton.remove(),
  },
  {
    optionName: "tweetEmbed",
    optionDescription: "Embed tweet links",
    optionFunc: (self) => {
      (async () => {
        await window.waitForFunc("tweetPreview");

        let autoHide = localStorage.getItem("tweetEmbedAutoHide");
        window.tweetPreview.toggleAutoHide(autoHide == "1");

        window.tweetPreview.toggle(true);
        $("#tweetEmbedAutoHide")[0].disabled = false;
      })();
    },
    cleanupFunc: (self) => {
      (async () => {
        await window.waitForFunc("tweetPreview");
        window.tweetPreview.toggle(false);
        $("#tweetEmbedAutoHide")[0].disabled = true;
      })();
    },
  },
  {
    optionName: "tweetEmbedAutoHide",
    optionDescription: "Hide Tweet Embed by default",
    optionFunc: (self) => {
      (async () => {
        await window.waitForFunc("tweetPreview");
        window.tweetPreview.toggleAutoHide(true);
      })();
    },
    cleanupFunc: (self) => {
      (async () => {
        await window.waitForFunc("tweetPreview");
        window.tweetPreview.toggleAutoHide(false);
      })();
    },
  },
  {
    optionName: "previewVideoTitle",
    optionDescription: "Preview video titles",
    optionFunc: (self) => {
      (async () => {
        await window.waitForFunc("previewVideoTitle");
        window.previewVideoTitle.toggle(true);
      })();
    },
    cleanupFunc: (self) => {
      (async () => {
        await window.waitForFunc("previewVideoTitle");
        window.previewVideoTitle.toggle(false);
      })();
    },
  },
  {
    optionName: "mikuMikuBeam",
    optionDescription: "Disable Miku Miku Beam",
    optionFunc: () => {
      (async () => {
        await setFesFunHoloPeekModuleEnabled("mikuMikuBeam", false);
      })();
    },
    cleanupFunc: () => {
      (async () => {
        await setFesFunHoloPeekModuleEnabled("mikuMikuBeam", true);
      })();
    },
    group: "Fun Modules",
  },
  {
    optionName: "migoboteGold",
    optionDescription: "Disable Migobote Gold",
    optionFunc: () => {
      (async () => {
        await setFesFunHoloPeekModuleEnabled("migoboteGold", false);
      })();
    },
    cleanupFunc: () => {
      (async () => {
        await setFesFunHoloPeekModuleEnabled("migoboteGold", true);
      })();
    },
    group: "Fun Modules",
  },
  {
    optionName: "ninoMode",
    optionDescription: "Disable Nino Mode",
    optionFunc: () => {
      (async () => {
        await setFesFunHoloPeekModuleEnabled("ninoMode", false);
      })();
    },
    cleanupFunc: () => {
      (async () => {
        await setFesFunHoloPeekModuleEnabled("ninoMode", true);
      })();
    },
    group: "Fun Modules",
  },
  {
    optionName: "uohMode",
    optionDescription: "Disable Uoh Mode",
    optionFunc: () => {
      (async () => {
        await setFesFunHoloPeekModuleEnabled("uohMode", false);
      })();
    },
    cleanupFunc: () => {
      (async () => {
        await setFesFunHoloPeekModuleEnabled("uohMode", true);
      })();
    },
    group: "Fun Modules",
  },
  {
    optionName: "customCSS",
    optionDescription: "Custom CSS",
    type: "textarea",
    optionFunc: (self) => (self.cssData = self.value),
  },
];
