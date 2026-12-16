(function injectNinoModeStyles() {
  const styleId = "ninomode-style";

  if (document.getElementById(styleId)) {
    return;
  }

  const cssNinoMode = `
    #ninomode-panel {
      margin: 6px 0 0;
      border: 0 !important;
      background: rgba(0, 0, 0, 0.48);
      box-shadow: 0 0 5px 3px rgba(0, 0, 0, 0.22);
    }

    #ninomode-panel .panel-heading {
      display: flex;
      align-items: center;
      gap: 8px;
      border: 0;
      color: white;
      padding: 6px 10px;
      background: rgba(0, 0, 0, 0.62);
    }

    #ninomode-title {
      flex: 1;
    }

    #ninomode-status.label {
      font-size: 11px;
    }

    #ninomode-collapse {
      width: 22px;
      height: 22px;
      padding: 0;
      border: 0;
      border-radius: 3px;
      color: white;
      line-height: 20px;
      background: rgba(255, 255, 255, 0.14);
    }

    #ninomode-collapse:hover {
      background: rgba(255, 255, 255, 0.28);
    }

    #ninomode-panel .panel-body {
      padding: 0;
      background: rgba(0, 0, 0, 0.16);
    }

    #ninomode-panel [hidden] {
      display: none !important;
    }

    #ninomode-empty-state {
      padding: 7px 10px;
      color: rgba(255, 255, 255, 0.74);
      font-size: 13px;
    }

    #ninomode-buffer {
      max-height: 160px;
      overflow-y: auto;
      overflow-x: hidden;
      padding: 2px 0;
      background: rgba(0, 0, 0, 0.12);
    }

    #ninomode-buffer img,
    #ninomode-buffer video {
      width: auto !important;
      height: auto !important;
      max-width: 100% !important;
      max-height: 64px !important;
    }

    #ninomode-buffer > div {
      font-size: 14px;
      color: white;
      display: block;
      padding-left: 3px;
      padding-bottom: 1px;
    }

    #ninomode-buffer > div:hover > .timestamp {
      opacity: 1;
    }

    #ninomode-buffer a {
      color: #80d8dd;
    }
  `;

  const styleElement = document.createElement("style");
  styleElement.id = styleId;
  styleElement.textContent = cssNinoMode;
  document.head.appendChild(styleElement);
})();
