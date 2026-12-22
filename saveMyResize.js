// @ts-check
// NAME: Save My Resize
// AUTHOR: zlaer
// DESCRIPTION: Prevents Spotify from resetting left and right sidebar widths when resizing the window.

(function saveMyResize() {
  const STORAGE_KEY = "savemyresize:widths";
  const TRACKED_KEY_RE =
    /^(?:panel-width|left-sidebar-(?:default|expanded)-state-width(?::\d+x\d+)?)$/;
  const USER_ACTION_GRACE_MS = 350;

  let isDragging = false;
  let lastUserActionAt = 0;

  const markUserAction = () => {
    lastUserActionAt = Date.now();
  };

  const isUserResizing = () =>
    isDragging || Date.now() - lastUserActionAt < USER_ACTION_GRACE_MS;

  function loadSaved() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveWidths(widths) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(widths));
    } catch {
      // Ignore quota or storage errors.
    }
  }

  function bindUserInteractionListeners() {
    document.addEventListener(
      "pointerdown",
      (e) => {
        if (e.target instanceof Element && e.target.closest(".LayoutResizer__resize-bar")) {
          isDragging = true;
          markUserAction();
        }
      },
      true
    );

    const endDrag = () => {
      if (isDragging) {
        isDragging = false;
        markUserAction();
      }
    };
    window.addEventListener("pointerup", endDrag, true);
    window.addEventListener("pointercancel", endDrag, true);

    document.addEventListener(
      "dblclick",
      (e) => {
        if (e.target instanceof Element && e.target.closest(".LayoutResizer__resize-bar")) {
          markUserAction();
        }
      },
      true
    );

    // Allow keyboard shortcuts that resize sidebars (e.g. Shift+Alt+Arrow).
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          markUserAction();
        }
      },
      true
    );
  }

  function getTrackedKeys(api) {
    const res = `${screen.availWidth}x${screen.availHeight}`;
    const candidates = [
      "panel-width",
      "left-sidebar-default-state-width",
      `left-sidebar-default-state-width:${res}`,
      "left-sidebar-expanded-state-width",
      `left-sidebar-expanded-state-width:${res}`,
    ];
    return candidates.filter((k) => {
      const v = api.getItem(k);
      return typeof v === "number" && Number.isFinite(v) && v > 0;
    });
  }

  function init() {
    const api = Spicetify?.Platform?.LocalStorageAPI;
    if (!api || typeof api.setItem !== "function" || typeof api.getItem !== "function") {
      setTimeout(init, 200);
      return;
    }

    if (api.__saveMyResizePatched) return;
    api.__saveMyResizePatched = true;

    const origSetItem = api.setItem.bind(api);
    const saved = loadSaved();

    // Seed saved widths from Spotify's current values on first run,
    // or restore previously saved widths on subsequent launches.
    let changed = false;
    for (const key of Object.keys(saved)) {
      const val = saved[key];
      if (TRACKED_KEY_RE.test(key) && typeof val === "number" && Number.isFinite(val) && val > 0) {
        if (api.getItem(key) !== val) {
          origSetItem(key, val);
        }
      }
    }
    for (const key of getTrackedKeys(api)) {
      if (typeof saved[key] !== "number") {
        saved[key] = api.getItem(key);
        changed = true;
      }
    }
    if (changed) saveWidths(saved);

    api.setItem = function patchedSetItem(key, value) {
      if (typeof key === "string" && TRACKED_KEY_RE.test(key)) {
        if (isUserResizing()) {
          if (typeof value === "number" && Number.isFinite(value) && value > 0) {
            saved[key] = value;
            saveWidths(saved);
          }
          return origSetItem(key, value);
        }
        // Block automatic sidebar shrinkage/reset triggered by window resize or mount.
        return;
      }
      return origSetItem(key, value);
    };

    bindUserInteractionListeners();
  }

  init();
})();
