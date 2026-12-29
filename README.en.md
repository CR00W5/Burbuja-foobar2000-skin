# 🫧 Burbuja

[Español](README.esp.md) · **English**

A glossy white-and-blue foobar2000 skin inspired by 2000s consoles.

![Burbuja](https://github.com/CR00W5/Burbuja-foobar2000-skin/blob/main/1.png?raw=true)
![Burbuja](https://github.com/CR00W5/Burbuja-foobar2000-skin/blob/main/2.png?raw=true)
![Burbuja](https://github.com/CR00W5/Burbuja-foobar2000-skin/blob/main/3.png?raw=true)

## Features
- **Disc view:** your albums as spinning discs.
- **Album grid:** sort, search and rearrange them.
- **Large cover view:** with an old CRT TV effect.
- **Playlist:** tabs, cover art and sort buttons.
- **Up Next:** what is playing and what comes after.
- **Menu and playback bar** in the same style.

## Download
1. Go to [Releases](https://github.com/CR00W5/Burbuja-foobar2000-skin/releases) and download the ZIP file.
2. Extract it before installing.

The ZIP contains:
```
es/        Spanish scripts
en/        English scripts
layout/    Columns UI configurations (.fcl)
```

## Requirements

| Program or component | What it does | Download |
|---|---|---|
| foobar2000 (32 or 64-bit) | The player | [foobar2000.org](https://www.foobar2000.org/download) |
| Columns UI | User interface and panel layout | [yuo.be/columns-ui](https://yuo.be/columns-ui) |
| JSplitter | Runs the skin's scripts | [GitHub releases](https://github.com/dima-lur/jsplitter/releases) |

**Tested with 32-bit foobar2000.** It has not been tested on 64-bit yet.

Current versions of Columns UI require Windows 10 or newer.

## Installation

### 1. Install the components
1. Download Columns UI and JSplitter.
2. In foobar2000, open **File → Preferences → Components**.
3. Click **Install...** and pick each downloaded file.
4. Click **Apply** and let foobar2000 restart.

### 2. Switch to Columns UI
Under **Preferences → Display**, choose **Columns UI** as the user interface and restart if asked.

### 3. Import the layout (quick option)
1. Open **Preferences → Display → Columns UI**.
2. Click **Import configuration** and pick `layout/burbuja_en.fcl`.

This replaces your Columns UI setup. Export it first if you want to keep it.

If a panel shows up empty or with an error, load its script as described below.

## Setting up each panel by hand

**Important:** turn on editing mode **before** adding any panel.

1. In the foobar2000 menu, turn on **View → Live editing**.
2. Right-click where you want the panel and add a **JSplitter** panel.
3. Open the panel menu and go to its configuration or script editor.
4. Delete what is there, paste the whole `.js` file from the `en` folder and apply.
5. Start with `menu.js`, then repeat for the other panels.
6. **When everything is done**, click **Editing** on the skin's menu to turn editing mode off.

If right-clicking does not show the panel menu, try **Shift + Windows + right-click**.

| File | What it is | Where to put it |
|---|---|---|
| `menu.js` | Menu: File, Edit, View, Library, Help and Editing | Left side (as a column) |
| `canal_discos.js` | Discs, album grid and large cover view | Center |
| `lista_wii.js` | Playlists and tracks | Center, for example in another tab |
| `proximas.js` | Current song and what is up next | Right side |
| `barra_wii.js` | Playback controls, seek bar and volume | Bottom |

## Recommended settings

- **Main playlist:** the album grid reads the playlist called `Default Playlist`. If yours has another name, change **Main playlist name** in the panel properties.
- **Keyboard:** turn on **Grab focus** for the disc and playlist panels.
- **Two-row playback bar:** make it at least 56 px tall.
- **Font:** if the optional font the scripts look for is not installed, Segoe UI is used.

## How to use it

- **Discs:** mouse wheel or arrow keys to browse; click the center disc to play it.
- **Albums:** click to play; in "My order" you can drag them around.
- **Playlist:** double-click to play; right-click for options.
- **Up Next:** double-click to jump to a song.

## Troubleshooting

- **Error loading `docs/Flags.js` or `docs/Helpers.js`:** check that JSplitter is installed correctly and that the panel is a JSplitter panel.
- **Missing cover art:** make sure your files have embedded art or an image in their folder.
- **Text gets cut off:** make the panel wider.

## Credits

The playback bar is based on Volbar by T.P Wang.

Unofficial project, not affiliated with Nintendo.
