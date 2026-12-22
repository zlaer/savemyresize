# Save My Resize

Spicetify extension that prevents Spotify from resetting your left (Your Library) and right (Queue / Now Playing) sidebar widths when resizing the window or restarting the app.

## Why

When Spotify's window shrinks (e.g. un-maximizing from fullscreen to windowed mode), its internal layout effect automatically shrinks the sidebars and overwrites their persisted sizes in `LocalStorageAPI`:

- `panel-width` (right sidebar)
- `left-sidebar-default-state-width` / `left-sidebar-default-state-width:<W>x<H>`
- `left-sidebar-expanded-state-width` / `left-sidebar-expanded-state-width:<W>x<H>`

## How it works

1. Patches `Spicetify.Platform.LocalStorageAPI.setItem`.
2. Tracks intentional user resizes (dragging or double-clicking `.LayoutResizer__resize-bar`, or `ArrowLeft`/`ArrowRight` shortcuts) and saves them to `localStorage["savemyresize:widths"]`.
3. Blocks automatic overwrites triggered by window resizing or startup.
4. Restores saved widths on launch (or seeds them from your current sizes on first run).

## Installation

1. Copy `saveMyResize.js` to your Spicetify `Extensions` folder:
   - **Windows:** `%appdata%\spicetify\Extensions\`
   - **Linux/macOS:** `~/.config/spicetify/Extensions/`
2. Enable and apply:
   ```sh
   spicetify config extensions saveMyResize.js
   spicetify apply
   ```

## License

MIT
