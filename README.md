# 🫧 Burbuja

Skin blanco y celeste para foobar2000, inspirado en las consolas de los 2000. /
A glossy white-and-blue foobar2000 skin inspired by 2000s consoles.

**[Español](#español)** · **[English](#english)**

![Burbuja](https://github.com/CR00W5/Burbuja-foobar2000-skin/blob/main/1.png?raw=true)
![Burbuja](https://github.com/CR00W5/Burbuja-foobar2000-skin/blob/main/2.png?raw=true)
![Burbuja](https://github.com/CR00W5/Burbuja-foobar2000-skin/blob/main/3.png?raw=true)

---

## Español

### Qué incluye
- **Canal de discos:** tus álbumes como discos que giran.
- **Cuadrícula de álbumes:** ordénalos, búscalos y acomódalos a tu gusto.
- **Portada grande:** con efecto de televisor antiguo.
- **Lista de reproducción:** pestañas, portadas y botones para ordenar.
- **A continuación:** lo que suena y lo que sigue.
- **Menú y barra de reproducción** con el mismo estilo.

### Descarga
1. Entra a [Releases](https://github.com/CR00W5/Burbuja-foobar2000-skin/releases) y descarga el archivo ZIP.
2. Descomprímelo antes de instalar.

El ZIP incluye:
```
es/        scripts en español
en/        scripts en inglés
layout/    configuraciones de Columns UI (.fcl)
```

### Qué necesitas

| Programa o componente | Para qué sirve | Descarga |
|---|---|---|
| foobar2000 (32 o 64 bits) | El reproductor | [foobar2000.org](https://www.foobar2000.org/download) |
| Columns UI | La interfaz y el acomodo de los paneles | [yuo.be/columns-ui](https://yuo.be/columns-ui) |
| JSplitter | Ejecuta los scripts del skin | [Versiones en GitHub](https://github.com/dima-lur/jsplitter/releases) |

**Probado con foobar2000 de 32 bits.** En 64 bits todavía no se ha probado.

Columns UI requiere Windows 10 o superior en sus versiones actuales.

### Instalación

#### 1. Instala los componentes
1. Descarga Columns UI y JSplitter.
2. En foobar2000, abre **File → Preferences → Components**.
3. Pulsa **Install...** y elige cada archivo descargado.
4. Pulsa **Apply** y deja que foobar2000 se reinicie.

#### 2. Activa Columns UI
En **Preferences → Display**, elige **Columns UI** como interfaz y reinicia si te lo pide.

#### 3. Importa el acomodo (opción rápida)
1. Abre **Preferences → Display → Columns UI**.
2. Pulsa **Import configuration** y elige `layout/burbuja_es.fcl`.

Esto reemplaza tu configuración de Columns UI. Expórtala antes si quieres conservarla.

Si algún panel aparece vacío o con error, carga su script como se explica abajo.

### Cómo poner cada panel a mano

**Importante:** activa el modo de edición **antes** de poner cualquier panel.

1. En el menú de foobar2000, activa **View → Live editing**.
2. Haz clic derecho donde quieras el panel y añade un panel **JSplitter**.
3. Abre el menú del panel y entra a su configuración o editor de script.
4. Borra lo que haya, pega el contenido completo del archivo `.js` de la carpeta `es` y aplica.
5. Empieza por `menu.js` y repite con los demás paneles.
6. **Cuando termines todo**, pulsa **Diseño** en el menú del skin para desactivar el modo de edición.

Si el clic derecho no muestra el menú del panel, prueba con **Shift + Windows + clic derecho**.

| Archivo | Qué es | Dónde ponerlo |
|---|---|---|
| `menu.js` | Menú: Archivo, Editar, Ver, Biblioteca, Ayuda y Diseño | A la izquierda (en columna) |
| `canal_discos.js` | Discos, cuadrícula de álbumes y portada grande | Al centro |
| `lista_wii.js` | Listas de reproducción y canciones | Al centro, por ejemplo en otra pestaña |
| `proximas.js` | Canción actual y las siguientes | A la derecha |
| `barra_wii.js` | Controles, avance y volumen | Abajo |

### Ajustes recomendados

- **Lista principal:** la cuadrícula de álbumes lee la lista `Default Playlist`. Si la tuya se llama distinto, cambia **Nombre de la lista principal** en las propiedades del panel.
- **Teclado:** activa **Grab focus** en los paneles de discos y de listas.
- **Barra en dos filas:** dale al menos 56 px de alto.
- **Fuente:** si no está instalada la fuente opcional que buscan los scripts, se usa Segoe UI.

### Cómo usarlo

- **Discos:** rueda o flechas para cambiar de disco; clic en el disco central para reproducirlo.
- **Álbumes:** clic para reproducir; en el orden "Mi orden" puedes arrastrarlos.
- **Lista:** doble clic para reproducir; clic derecho para ver las opciones.
- **A continuación:** doble clic para saltar a una canción.

### Problemas comunes

- **Error al cargar `docs/Flags.js` o `docs/Helpers.js`:** revisa que JSplitter esté bien instalado y que el panel sea JSplitter.
- **No aparece una portada:** comprueba que tus archivos tengan portada o una imagen en su carpeta.
- **Los textos se cortan:** haz el panel más ancho.

### Créditos

La barra está basada en Volbar, de T.P Wang.

Proyecto no oficial, sin relación con Nintendo.

---

## English

### Features
- **Disc view:** your albums as spinning discs.
- **Album grid:** sort, search and rearrange them.
- **Large cover view:** with an old CRT TV effect.
- **Playlist:** tabs, cover art and sort buttons.
- **Up Next:** what is playing and what comes after.
- **Menu and playback bar** in the same style.

### Download
1. Go to [Releases](https://github.com/CR00W5/Burbuja-foobar2000-skin/releases) and download the ZIP file.
2. Extract it before installing.

The ZIP contains:
```
es/        Spanish scripts
en/        English scripts
layout/    Columns UI configurations (.fcl)
```

### Requirements

| Program or component | What it does | Download |
|---|---|---|
| foobar2000 (32 or 64-bit) | The player | [foobar2000.org](https://www.foobar2000.org/download) |
| Columns UI | User interface and panel layout | [yuo.be/columns-ui](https://yuo.be/columns-ui) |
| JSplitter | Runs the skin's scripts | [GitHub releases](https://github.com/dima-lur/jsplitter/releases) |

**Tested with 32-bit foobar2000.** It has not been tested on 64-bit yet.

Current versions of Columns UI require Windows 10 or newer.

### Installation

#### 1. Install the components
1. Download Columns UI and JSplitter.
2. In foobar2000, open **File → Preferences → Components**.
3. Click **Install...** and pick each downloaded file.
4. Click **Apply** and let foobar2000 restart.

#### 2. Switch to Columns UI
Under **Preferences → Display**, choose **Columns UI** as the user interface and restart if asked.

#### 3. Import the layout (quick option)
1. Open **Preferences → Display → Columns UI**.
2. Click **Import configuration** and pick `layout/burbuja_en.fcl`.

This replaces your Columns UI setup. Export it first if you want to keep it.

If a panel shows up empty or with an error, load its script as described below.

### Setting up each panel by hand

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

### Recommended settings

- **Main playlist:** the album grid reads the playlist called `Default Playlist`. If yours has another name, change **Main playlist name** in the panel properties.
- **Keyboard:** turn on **Grab focus** for the disc and playlist panels.
- **Two-row playback bar:** make it at least 56 px tall.
- **Font:** if the optional font the scripts look for is not installed, Segoe UI is used.

### How to use it

- **Discs:** mouse wheel or arrow keys to browse; click the center disc to play it.
- **Albums:** click to play; in "My order" you can drag them around.
- **Playlist:** double-click to play; right-click for options.
- **Up Next:** double-click to jump to a song.

### Troubleshooting

- **Error loading `docs/Flags.js` or `docs/Helpers.js`:** check that JSplitter is installed correctly and that the panel is a JSplitter panel.
- **Missing cover art:** make sure your files have embedded art or an image in their folder.
- **Text gets cut off:** make the panel wider.

### Credits

The playback bar is based on Volbar by T.P Wang.

Unofficial project, not affiliated with Nintendo.
