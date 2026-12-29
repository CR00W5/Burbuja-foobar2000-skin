# 🫧 Burbuja

**Español** · [English](README.en.md)

Skin blanco y celeste para foobar2000, inspirado en las consolas de los 2000.

![Burbuja](https://github.com/CR00W5/Burbuja-foobar2000-skin/blob/main/1.png?raw=true)
![Burbuja](https://github.com/CR00W5/Burbuja-foobar2000-skin/blob/main/2.png?raw=true)
![Burbuja](https://github.com/CR00W5/Burbuja-foobar2000-skin/blob/main/3.png?raw=true)

## Qué incluye
- **Canal de discos:** tus álbumes como discos que giran.
- **Cuadrícula de álbumes:** ordénalos, búscalos y acomódalos a tu gusto.
- **Portada grande:** con efecto de televisor antiguo.
- **Lista de reproducción:** pestañas, portadas y botones para ordenar.
- **A continuación:** lo que suena y lo que sigue.
- **Menú y barra de reproducción** con el mismo estilo.

## Descarga
1. Entra a [Releases](https://github.com/CR00W5/Burbuja-foobar2000-skin/releases) y descarga el archivo ZIP.
2. Descomprímelo antes de instalar.

El ZIP incluye:
```
es/        scripts en español
en/        scripts en inglés
layout/    configuraciones de Columns UI (.fcl)
```

## Qué necesitas

| Programa o componente | Para qué sirve | Descarga |
|---|---|---|
| foobar2000 (32 o 64 bits) | El reproductor | [foobar2000.org](https://www.foobar2000.org/download) |
| Columns UI | La interfaz y el acomodo de los paneles | [yuo.be/columns-ui](https://yuo.be/columns-ui) |
| JSplitter | Ejecuta los scripts del skin | [Versiones en GitHub](https://github.com/dima-lur/jsplitter/releases) |

**Probado con foobar2000 de 32 bits.** En 64 bits todavía no se ha probado.

Columns UI requiere Windows 10 o superior en sus versiones actuales.

## Instalación

### 1. Instala los componentes
1. Descarga Columns UI y JSplitter.
2. En foobar2000, abre **File → Preferences → Components**.
3. Pulsa **Install...** y elige cada archivo descargado.
4. Pulsa **Apply** y deja que foobar2000 se reinicie.

### 2. Activa Columns UI
En **Preferences → Display**, elige **Columns UI** como interfaz y reinicia si te lo pide.

### 3. Importa el acomodo (opción rápida)
1. Abre **Preferences → Display → Columns UI**.
2. Pulsa **Import configuration** y elige `layout/burbuja_es.fcl`.

Esto reemplaza tu configuración de Columns UI. Expórtala antes si quieres conservarla.

Si algún panel aparece vacío o con error, carga su script como se explica abajo.

## Cómo poner cada panel a mano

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

## Ajustes recomendados

- **Lista principal:** la cuadrícula de álbumes lee la lista `Default Playlist`. Si la tuya se llama distinto, cambia **Nombre de la lista principal** en las propiedades del panel.
- **Teclado:** activa **Grab focus** en los paneles de discos y de listas.
- **Barra en dos filas:** dale al menos 56 px de alto.
- **Fuente:** si no está instalada la fuente opcional que buscan los scripts, se usa Segoe UI.

## Cómo usarlo

- **Discos:** rueda o flechas para cambiar de disco; clic en el disco central para reproducirlo.
- **Álbumes:** clic para reproducir; en el orden "Mi orden" puedes arrastrarlos.
- **Lista:** doble clic para reproducir; clic derecho para ver las opciones.
- **A continuación:** doble clic para saltar a una canción.

## Problemas comunes

- **Error al cargar `docs/Flags.js` o `docs/Helpers.js`:** revisa que JSplitter esté bien instalado y que el panel sea JSplitter.
- **No aparece una portada:** comprueba que tus archivos tengan portada o una imagen en su carpeta.
- **Los textos se cortan:** haz el panel más ancho.

## Créditos

La barra está basada en Volbar, de T.P Wang.

Proyecto no oficial, sin relación con Nintendo.
