// window.DefineScript('Wii: discos y álbumes', {author: 'estilo Wii'});
// CÓMO PERSONALIZARLO
// - Textos: busca ORDENES (menú para ordenar), nombres (botones redondos), 'Canal Disco',
//   'Inserta un disco.' y 'Álbumes' (aparece en dos lugares).
// - 'Todo' es la etiqueta de la casilla y el inicio del nombre de su lista. Si la cambias,
//   actualízala en TODO, mosaico() y yaSuena().
// - Nombres de listas: en las Propiedades del panel.
// - Efectos: DURACION (transiciones), VIAJE (portada), CURVA y LINEAS (televisor),
//   COLOR_BLOQUE, COLOR_PUNTA y BARRAS (visualizador).
include('docs/Flags.js');
include('docs/Helpers.js');

// Fuente de la Wii (instala WiiRodin.ttf); si no está, se usa Segoe UI
const FUENTE = utils.CheckFont('Wii Rodin') ? 'Wii Rodin' : 'Segoe UI';

const AZUL = RGB(52, 188, 238);
let vista = window.GetProperty('Vista', 'discos');   // 'discos' (Canal Disco) o 'menu' (cuadrícula de álbumes)
let ignorarSoltar = false;
let cambio = null;           // transición entre vistas: {antes, despues, t: avance, reloj: temporizador}
const DURACION = 420;        // duración de la transición en milisegundos

// ==================== BOTÓN CON BRILLO ====================
function botonWii(gr, z, activo) {
    const R = z.h / 2, arco = Math.floor(R) - 1;
    const suave = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    const mezcla = (a, b, t) => RGB(Math.round(a[0] + (b[0] - a[0]) * t),
        Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t));
    // franja horizontal recortada a la forma del botón y separada del borde
    const fila = (j, margen, color) => {
        const dy = j + 0.5 - R, r = R - margen;
        if (Math.abs(dy) >= r) return;
        const x = Math.ceil(R - Math.sqrt(r * r - dy * dy));
        gr.FillSolidRect(z.x + x, z.y + j, z.w - x * 2, 1, color);
    };

    gr.SetSmoothingMode(4);
    if (activo) {   // resplandor azul exterior
        for (let c = 6; c >= 2; c -= 2) {
            gr.DrawRoundRect(z.x - c, z.y - c, z.w + c * 2, z.h + c * 2, arco + c, arco + c, 3, RGBA(52, 188, 238, 28));
        }
    }
    gr.FillRoundRect(z.x, z.y + 3, z.w, z.h, arco, arco, RGBA(30, 40, 60, 40));

    gr.SetSmoothingMode(0);
    for (let j = 0; j < z.h; j++) {      // blanco arriba y gris azulado abajo
        const t = j / z.h;
        let color = mezcla(activo ? [252, 253, 254] : [214, 216, 218],
            activo ? [214, 226, 236] : [196, 198, 201], suave((t - 0.4) / 0.25));
        if (t > 0.72) {                  // reflejo de luz en la base
            color = mezcla(activo ? [214, 226, 236] : [196, 198, 201],
                activo ? [244, 250, 253] : [208, 210, 213], suave((t - 0.72) / 0.28));
        }
        fila(j, 0, color);
    }
    // brillo de plástico en la mitad superior
    const alto = Math.floor(z.h * 0.46);
    for (let j = 3; j < alto; j++) {
        fila(j, 5, RGBA(255, 255, 255, Math.round((activo ? 255 : 120) * (1 - 0.6 * j / alto))));
    }
    gr.SetSmoothingMode(4);
    if (activo) {   // halo azul interior
        gr.DrawRoundRect(z.x + 3, z.y + 3, z.w - 6, z.h - 6, arco - 3, arco - 3, 3, RGBA(110, 205, 242, 70));
    }
    gr.DrawRoundRect(z.x, z.y, z.w, z.h, arco, arco, 4, activo ? AZUL : RGB(178, 181, 186));
}

// ==================== VISUALIZADOR ====================
// estilo Wii, compartido por las tres vistas (movimiento simulado: no lee el audio)
const ondas = (() => {
const COLOR_BLOQUE = RGBA(160, 190, 210, 70);    // color de los bloques; el último número es la opacidad (0 a 255)
const COLOR_PUNTA = RGBA(52, 188, 238, 105);     // color del bloque superior
const BARRAS = 40;                               // número de columnas
const niveles = new Array(BARRAS).fill(0);
const metas = new Array(BARRAS).fill(0);
let reloj = null, antes = 0, cambioMetas = 0, ultimoMenu = 0;

function mover(dt, suena) {
    cambioMetas += dt;
    if (suena && cambioMetas > 220) {
        cambioMetas = 0;
        const azar = metas.map(() => 0.2 + 0.8 * Math.random());
        for (let n = 0; n < BARRAS; n++) {
            const izq = azar[Math.max(0, n - 1)], der = azar[Math.min(BARRAS - 1, n + 1)];
            metas[n] = (izq + 2 * azar[n] + der) / 4;
        }
    }
    let quedan = false;
    for (let n = 0; n < BARRAS; n++) {
        const meta = suena ? metas[n] : 0;
        const paso = 1 - Math.exp(-dt / (meta > niveles[n] ? 120 : 260));
        niveles[n] += (meta - niveles[n]) * paso;
        if (!suena && niveles[n] < 0.01) niveles[n] = 0;
        if (niveles[n] > 0) quedan = true;
    }
    return quedan;
}

// base: borde inferior; alto: altura máxima; h: altura de cada bloque
function dibujar(gr, base, alto, h) {
    const columna = window.Width / BARRAS;
    const w = Math.max(4, Math.floor(columna * 0.68));
    const paso = h + Math.max(2, Math.floor(h * 0.4));
    const arco = Math.max(1, Math.floor(Math.min(w, h) * 0.4));
    gr.SetSmoothingMode(4);
    for (let n = 0; n < BARRAS; n++) {
        const bloques = Math.round(niveles[n] * alto / paso);
        const x = Math.round(n * columna + (columna - w) / 2);
        for (let k = 0; k < bloques; k++) {
            gr.FillRoundRect(x, base - 4 - h - k * paso, w, h, arco, arco,
                k === bloques - 1 ? COLOR_PUNTA : COLOR_BLOQUE);
        }
    }
}

// se detiene solo cuando para la música y las barras ya bajaron
function animar() {
    if (reloj) return;
    antes = Date.now();
    reloj = window.SetInterval(() => {
        const ahora = Date.now();
        const dt = Math.max(0, Math.min(100, ahora - antes));
        antes = ahora;
        const suena = fb.IsPlaying && !fb.IsPaused;
        const quedan = mover(dt, suena);
        if (!suena && !quedan) {
            window.ClearInterval(reloj);
            reloj = null;
            window.Repaint();
            return;
        }
        if (cambio) return;
        const w = window.Width, h = window.Height, corte = Math.floor(h * 0.78);
        if (vista === 'discos') window.RepaintRect(0, 0, w, corte);
        else if (vista === 'menu' && ahora - ultimoMenu >= 50) {     // la cuadrícula de álbumes se redibuja con menos frecuencia
            ultimoMenu = ahora;
            window.Repaint();
        }
    }, 33);
}

return { dibujar, animar };
})();

// ==================== CUADRÍCULA DE ÁLBUMES ====================
const menu = (() => {

const TEXTO = RGB(85, 90, 98);
const LISTA_DEFAULT = window.GetProperty('Nombre de la lista principal', 'Default Playlist');
const LISTA_SALIDA = window.GetProperty('Lista donde se reproduce', 'Menu Wii');
const ORDENES = { manual: 'Mi orden', artista: 'Artista', album: 'Álbum', anio: 'Año',
                  reciente: 'Modificados recientemente', azar: 'Aleatorio' };
const tf = fb.TitleFormat('%album artist%^^%album%^^[%date%]^^[%last_modified%]');
const tfPistas = fb.TitleFormat('%discnumber%|%tracknumber%|%title%');

const fuente = 'default';
const TODO = { todo: true, album: 'Todo', artista: 'Toda tu biblioteca' };
let modo = window.GetProperty('Orden', 'manual');
let items = null;
let todos = [], lista = [];      // todos: todos los álbumes; lista: los que se muestran
let filtro = '';
let ww = 0, wh = 0, cols = 4, filas = 3, tw = 0, th = 0, gx = 0, gy = 0, x0 = 0, y0 = 0;
let pagina = 0, sel = null, hover = -1;
let mouseX = -1, mouseY = -1;
let arrastre = null;             // álbum que se está arrastrando
let ultimoGiro = 0;
let desliz = 0;                  // animación de cambio de página; vuelve poco a poco a 0
let zoom = 0;                    // ampliación de la casilla señalada, de 0 a 1
let animador = null, antes = 0;
let cache = new Map(), cola = [], timer = null, mascara = null;
let botones = [];
let fTexto, fNegrita, fFecha, fChico;

let barraH = 12, pieH = 90;

// ajustes de los álbumes atenuados de los lados
const DIFUMINADO_LADO = 4;                        // más alto = más borroso
const TINTE_LADO = RGBA(52, 190, 237, 110);       // el último número es la intensidad del tinte azul
const porPagina = () => cols * filas;
const paginas = () => Math.max(1, Math.ceil(lista.length / porPagina()));

// ---------- Álbumes ----------
function leerOrden() {
    try { return JSON.parse(window.GetProperty('MiOrden_' + fuente, '[]')); } catch (e) { return []; }
}
function guardarOrden() {
    window.SetProperty('MiOrden_' + fuente, JSON.stringify(todos.map(a => a.clave)));
}

function listaPrincipal() {
    let p = plman.FindPlaylist(LISTA_DEFAULT);
    if (p < 0) p = plman.FindPlaylist('Default');
    return p < 0 ? 0 : p;
}

function cargar() {
    items = plman.PlaylistCount ? plman.GetPlaylistItems(listaPrincipal()) : null;
    const mapa = new Map();
    if (items && items.Count) {
        tf.EvalWithMetadbs(items).forEach((linea, i) => {
            const d = linea.split('^^');
            const clave = d[0] + '^^' + d[1];
            let a = mapa.get(clave);
            if (!a) {
                a = { clave: clave, artista: d[0], album: d[1], anio: d[2], fecha: d[3], pistas: [] };
                mapa.set(clave, a);
            }
            a.pistas.push(i);
        });
    }
    todos = Array.from(mapa.values());
    ordenar();
}

function ordenar() {
    const txt = (a, b) => a.localeCompare(b);
    if (modo === 'artista') todos.sort((a, b) => txt(a.artista, b.artista) || txt(a.anio, b.anio) || txt(a.album, b.album));
    else if (modo === 'album') todos.sort((a, b) => txt(a.album, b.album));
    else if (modo === 'anio') todos.sort((a, b) => txt(b.anio, a.anio) || txt(a.artista, b.artista));
    else if (modo === 'reciente') todos.sort((a, b) => txt(b.fecha, a.fecha));
    else if (modo === 'azar') {
        for (let i = todos.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [todos[i], todos[j]] = [todos[j], todos[i]];
        }
    } else {                                   // 'Mi orden' (tu orden manual)
        const pos = new Map(leerOrden().map((k, i) => [k, i]));
        const lugar = a => pos.has(a.clave) ? pos.get(a.clave) : 1e9;
        todos.sort((a, b) => lugar(a) - lugar(b));
    }
    filtrar();
}

function filtrar() {
    const f = filtro.toLowerCase();
    lista = f ? todos.filter(a => (a.artista + ' ' + a.album).toLowerCase().includes(f)) : [TODO].concat(todos);
    pagina = Math.max(0, Math.min(pagina, paginas() - 1));
    hover = -1;
    cola = [];
}

function pistasDe(a) {
    if (a.todo) {
        const t = fb.GetLibraryItems();
        t.OrderByFormat(fb.TitleFormat('%album artist%|%date%|%album%|%discnumber%|%tracknumber%'), 1);
        return t;
    }
    const h = new FbMetadbHandleList();
    a.pistas.forEach(i => h.Add(items[i]));
    h.OrderByFormat(tfPistas, 1);
    return h;
}

// La lista de reproducción toma el nombre del álbum que suena.
// Se guardan su nombre y número de canciones para no vaciar nunca una lista tuya.
function listaDeSalida(nombreNuevo) {
    const anterior = window.GetProperty('UltimaLista', LISTA_SALIDA);
    const cuantas = window.GetProperty('UltimaListaCanciones', -1);
    let p = plman.FindPlaylist(anterior);
    if (p >= 0 && cuantas >= 0 && plman.PlaylistItemCount(p) !== cuantas) p = -1;

    // si ya tienes otra lista con ese nombre, se añade ' (menú)' al de la nueva
    let nombre = nombreNuevo, n = 1;
    let otra = plman.FindPlaylist(nombre);
    while (otra >= 0 && otra !== p) {
        nombre = nombreNuevo + (n === 1 ? ' (menú)' : ' (menú ' + n + ')');
        n++;
        otra = plman.FindPlaylist(nombre);
    }

    if (p < 0) p = plman.CreatePlaylist(plman.PlaylistCount, nombre);
    else plman.RenamePlaylist(p, nombre);
    window.SetProperty('UltimaLista', nombre);
    return p;
}

function reproducir(a) {
    reproducirPistas(a.album, pistasDe(a), true);
}

// ¿este álbum ya está sonando o en pausa?
function yaSuena(a) {
    if (!fb.IsPlaying) return false;
    if (a.todo) {
        const p = plman.PlayingPlaylist;
        return p >= 0 && plman.GetPlaylistName(p) === window.GetProperty('UltimaLista', LISTA_SALIDA) &&
            plman.GetPlaylistName(p).indexOf('Todo') === 0;
    }
    const pista = fb.GetNowPlaying();
    if (!pista) return false;
    const d = tf.EvalWithMetadb(pista).split('^^');
    return d[0] + '^^' + d[1] === a.clave;
}

function reproducirPistas(nombre, h, ordenado) {
    if (!ordenado) h.OrderByFormat(tfPistas, 1);
    const p = listaDeSalida(nombre || 'Sin álbum');
    plman.UndoBackup(p);
    plman.ClearPlaylist(p);
    plman.InsertPlaylistItems(p, 0, h);
    window.SetProperty('UltimaListaCanciones', plman.PlaylistItemCount(p));
    plman.ActivePlaylist = p;
    plman.ExecutePlaylistDefaultAction(p, 0);
}

// ---------- Portadas (se cargan una a una para evitar tirones) ----------
function redondeado(g, x, y, w, h, r, color) { g.FillRoundRect(x, y, w, h, r, r, color); }

function miniatura(a) {
    if (cache.has(a.clave)) return cache.get(a.clave);
    if (!cola.includes(a)) cola.push(a);
    if (!timer) timer = window.SetInterval(cargarUna, 15);
    return null;
}

function cargarUna() {
    const a = cola.shift();
    if (!a) {
        window.ClearInterval(timer);
        timer = null;
        return;
    }
    const portada = utils.GetAlbumArtV2(items[a.pistas[0]], 0);
    const img = gdi.CreateImage(tw, th);
    let g = img.GetGraphics();
    g.SetInterpolationMode(7);
    g.FillSolidRect(0, 0, tw, th, RGB(236, 238, 241));
    if (portada) {      // llena la casilla y recorta lo que sobra
        const escala = Math.max(tw / portada.Width, th / portada.Height);
        const sw = tw / escala, sh = th / escala;
        g.DrawImage(portada, 0, 0, tw, th, (portada.Width - sw) / 2, (portada.Height - sh) / 2, sw, sh);
    }
    img.ReleaseGraphics(g);
    img.ApplyMask(mascara);
    const suave = img.Clone(0, 0, tw, th);       // copia difuminada para los lados
    g = suave.GetGraphics();
    g.SetSmoothingMode(4);
    redondeado(g, 1, 1, tw - 3, th - 3, Math.max(2, Math.floor(Math.min(tw, th) * 0.14)), TINTE_LADO);
    suave.ReleaseGraphics(g);
    suave.StackBlur(DIFUMINADO_LADO);
    if (cache.size > 150) cache.clear();
    cache.set(a.clave, { img: img, suave: suave, hay: !!portada });
    window.Repaint();
}

// ---------- Tamaño ----------
function on_size() {
    ww = window.Width;
    wh = window.Height;
    if (ww <= 0 || wh <= 0) return;
    fTexto = gdi.Font(FUENTE, 13, 0);
    fNegrita = gdi.Font(FUENTE, 14, 0);

    // cuadrícula como la del Menú de Wii: 3 filas y las páginas vecinas asomadas
    pieH = Math.max(70, Math.floor(wh * 0.275));
    const margen = Math.max(36, Math.floor(ww * 0.088)), alto = Math.max(40, wh - barraH - pieH);
    cols = 4;
    filas = 3;
    gx = Math.max(6, Math.round(ww * 0.02));
    gy = Math.max(4, Math.round(wh * 0.022));
    const PROPORCION = 1.36;          // proporción ancho / alto de cada casilla
    th = Math.max(16, Math.floor(Math.min((alto - gy * 2) / 3,
        (ww - margen * 2 - gx * (cols - 1)) / cols / PROPORCION)));
    tw = Math.floor(th * PROPORCION);
    x0 = Math.floor((ww - cols * tw - (cols - 1) * gx) / 2);
    y0 = barraH + Math.max(0, Math.floor((alto - filas * th - (filas - 1) * gy) / 2));

    mascara = gdi.CreateImage(tw, th);
    const g = mascara.GetGraphics();
    g.FillSolidRect(0, 0, tw, th, RGB(255, 255, 255));
    g.SetSmoothingMode(4);
    const r = Math.max(2, Math.floor(Math.min(tw, th) * 0.14));
    redondeado(g, 1, 1, tw - 3, th - 3, r, RGB(0, 0, 0));
    mascara.ReleaseGraphics(g);

    cache.clear();
    cola = [];
    pagina = Math.max(0, Math.min(pagina, paginas() - 1));

    // botones redondos de la repisa inferior
    const d = Math.floor(Math.min(pieH * 0.66, ww * 0.12));
    const by = wh - d - Math.floor(pieH * 0.08);
    botones = [['discos', 12], ['tele', 24 + d], ['orden', ww - 20 - d * 2], ['buscar', ww - 12 - d]]
        .map(b => ({ id: b[0], x: Math.floor(b[1]), y: by, w: d, h: d }));
    fFecha = gdi.Font(FUENTE, Math.floor(pieH * 0.18), 1);
    fChico = gdi.Font(FUENTE, Math.max(9, Math.floor(d * 0.2)), 1);
}

// ---------- Dibujo ----------
function texto(gr, t, f, color, x, y, w, h) {
    if (w > 4) gr.GdiDrawText(t, f, color, x, y, w, h,
        DT_CENTER | DT_VCENTER | DT_SINGLELINE | DT_END_ELLIPSIS | DT_NOPREFIX);
}

function posicion(n) {
    return { x: x0 + (n % cols) * (tw + gx), y: y0 + Math.floor(n / cols) * (th + gy) };
}

// lado: 0 = en la página actual, 1 = fuera (azulado y difuminado)
function mosaico(gr, a, x, y, resaltado, extra, lado) {
    const l = lado || 0;
    const e = extra || 0;
    const w = tw + Math.round(tw * e), h = th + Math.round(th * e);
    x -= (w - tw) / 2;
    y -= (h - th) / 2;
    const r = Math.max(2, Math.floor(Math.min(w, h) * 0.14));
    redondeado(gr, x + 2, y + 3, w - 2, h - 2, r, RGBA(0, 0, 0, 35));
    if (!a) {                                     // casilla vacía
        redondeado(gr, x, y, w - 2, h - 2, r, RGB(220, 222, 226));
        for (let k = 6; k < h - 6; k += 5) gr.FillSolidRect(x + 4, y + k, w - 10, 2, RGB(227, 229, 232));
        texto(gr, 'Wii', fNegrita, RGB(196, 200, 206), x, y, w, h);
    } else if (a.todo) {                          // casilla Todo: toda tu biblioteca
        redondeado(gr, x, y, w - 2, h - 2, r, RGB(52, 188, 238));
        redondeado(gr, x + 3, y + 3, w - 8, h * 0.45, r, RGBA(255, 255, 255, 70));
        const d = h * 0.34, cx = x + w / 2, cy = y + h * 0.38;
        gr.FillEllipse(cx - d / 2, cy - d / 2, d, d, RGB(255, 255, 255));
        gr.FillPolygon(AZUL, 0, [cx - d * 0.14, cy - d * 0.22, cx + d * 0.24, cy, cx - d * 0.14, cy + d * 0.22]);
        texto(gr, 'Todo', fNegrita, RGB(255, 255, 255), x, y + h * 0.6, w, h * 0.3);
    } else {
        const m = miniatura(a);
        if (m) {
            if (l < 1) gr.DrawImage(m.img, x, y, w, h, 0, 0, tw, th);
            if (l > 0) gr.DrawImage(m.suave, x, y, w, h, 0, 0, tw, th, 0, Math.round(255 * l));
        }
        else redondeado(gr, x, y, w - 2, h - 2, r, RGB(236, 238, 241));
        if (!m || !m.hay) texto(gr, a.album, fTexto, TEXTO, x + 6, y, w - 12, h);
        // brillo de pantalla
        gr.FillEllipse(x + w * 0.08, y + 2, w * 0.84, h * 0.28, RGBA(255, 255, 255, 30));
    }
    if (l > 0) {      // velo claro con un toque de azul
        redondeado(gr, x, y, w - 2, h - 2, r, RGBA(190, 228, 248, Math.round(90 * l)));
    }
    gr.DrawRoundRect(x, y, w - 2, h - 2, r, r, resaltado ? 4 : 2, resaltado ? AZUL : RGB(Math.round(168 - 38 * l), Math.round(174 + 24 * l), Math.round(182 + 44 * l)));
}

function flecha(gr, x, dir) {
    const y = y0 + (filas * (th + gy) - gy) / 2;
    const p = [x + 11 * dir, y, x - 9 * dir, y - 18, x - 9 * dir, y + 18];
    gr.FillPolygon(RGBA(0, 40, 70, 45), 0, [p[0], p[1] + 3, p[2], p[3] + 3, p[4], p[5] + 3]);
    gr.FillPolygon(AZUL, 0, p);
    gr.DrawPolygon(RGB(255, 255, 255), 2, p);
}

function on_paint(gr) {
    if (ww <= 0 || wh <= 0) return;
    gr.FillSolidRect(0, 0, ww, wh, RGB(232, 233, 235));
    for (let y = 0; y < wh; y += 5) gr.FillSolidRect(0, y, ww, 2, RGB(244, 245, 246));
    ondas.dibujar(gr, wh - pieH + Math.floor(pieH * 0.34), wh * 0.3, Math.max(4, Math.floor(wh * 0.024)));
    gr.SetSmoothingMode(4);

    const inicio = pagina * porPagina();
    const moviendo = arrastre && arrastre.activo ? arrastre.album : null;
    // las columnas van de orilla a orilla: las que quedan fuera de la página
    // contienen los álbumes anteriores y siguientes
    const paso = tw + gx, corr = desliz * cols;      // desplazamiento horizontal, en columnas
    const primera = Math.floor(-x0 / paso - corr) - 1;
    const ultima = Math.ceil((ww - x0) / paso - corr);
    const columnas = [];
    for (let c = primera; c <= ultima; c++) columnas.push(c);
    // del centro hacia fuera, para que la página visible cargue primero
    columnas.sort((a, b) => Math.abs(a - (cols - 1) / 2) - Math.abs(b - (cols - 1) / 2));
    columnas.forEach(c => {
        const salto = Math.floor(c / cols), col = c - salto * cols;
        const num = pagina + salto;
        const donde = c + corr;
        const lado = Math.min(1, Math.max(0, -donde, donde - (cols - 1)));
        for (let f = 0; f < filas; f++) {
            const n = f * cols + col;
            if (n === hover && !desliz && !salto) continue;   // se dibuja al final, por encima del resto
            // huecos antes del primer álbum y después del último
            const a = num < 0 ? undefined : lista[num * porPagina() + n];
            mosaico(gr, a === moviendo ? null : a, x0 + Math.round(donde * paso), y0 + f * (th + gy),
                a && a === sel, 0, lado);
        }
    });
    if (hover >= 0 && !desliz) {
        const a = lista[inicio + hover];
        const p = posicion(hover);
        mosaico(gr, a === moviendo ? null : a, p.x, p.y, true, a ? 0.08 * zoom : 0);
    }

    repisa(gr);
    if (pagina > 0) flecha(gr, 17, -1);
    if (pagina < paginas() - 1) flecha(gr, ww - 17, 1);

    // globo con el nombre del álbum, como en el Menú de Wii
    const a = hover >= 0 ? lista[inicio + hover] : null;
    if (a && !moviendo && !desliz) {
        const p = posicion(hover);
        const t = a.todo ? 'Reproducir toda tu biblioteca' : a.album + '  /  ' + a.artista;
        const w = Math.min(ww - 12, gr.CalcTextWidth(t, fNegrita) + 26);
        const x = Math.max(6, Math.min(ww - w - 6, p.x + tw / 2 - w / 2));
        const y = p.y + th - 14;
        redondeado(gr, x + 1, y + 3, w, 28, 13, RGBA(0, 0, 0, 40));
        redondeado(gr, x, y, w, 28, 13, RGB(255, 255, 255));
        gr.DrawRoundRect(x, y, w, 28, 13, 13, 2, AZUL);
        texto(gr, t, fNegrita, TEXTO, x + 8, y, w - 16, 28);
    }
    if (moviendo) mosaico(gr, moviendo, arrastre.x - tw / 2, arrastre.y - th / 2, true);

}

// repisa gris con curva azul, botones redondos y contador de álbumes
function repisa(gr) {
    const arriba = wh - pieH, abajo = arriba + Math.floor(pieH * 0.34);
    const suave = t => t * t * (3 - 2 * t);
    const borde = [];
    for (let n = 0; n <= 60; n++) {
        const u = n / 60, v = Math.min(u, 1 - u);
        const t = Math.max(0, Math.min(1, (v - 0.14) / 0.12));
        borde.push([u * ww, arriba + (abajo - arriba) * suave(t)]);
    }
    const poli = [0, wh];
    borde.forEach(p => poli.push(p[0], p[1]));
    poli.push(ww, wh);
    gr.FillPolygon(RGB(218, 222, 228), 0, poli);
    for (let n = 1; n < borde.length; n++) {
        const a = borde[n - 1], b = borde[n];
        gr.DrawLine(a[0], a[1] + 4, b[0], b[1] + 4, 2, RGB(246, 247, 249));
        gr.DrawLine(a[0], a[1], b[0], b[1], 3, AZUL);
    }

    const nombres = { discos: 'Discos', tele: 'Sonando', orden: 'Ordenar', buscar: filtro ? 'Quitar' : 'Buscar' };
    botones.forEach(b => {
        const d = b.w;
        gr.FillEllipse(b.x, b.y + 3, d, d, RGBA(0, 30, 60, 45));
        gr.FillEllipse(b.x, b.y, d, d, RGB(190, 196, 204));
        gr.DrawEllipse(b.x, b.y, d, d, 3, AZUL);
        gr.FillEllipse(b.x + d * 0.09, b.y + d * 0.09, d * 0.82, d * 0.82, RGB(226, 229, 234));
        gr.FillEllipse(b.x + d * 0.18, b.y + d * 0.11, d * 0.64, d * 0.36, RGBA(255, 255, 255, 170));
        texto(gr, nombres[b.id], fChico, TEXTO, b.x + 3, b.y, d - 6, d);
    });

    // contador: álbum señalado (o el último de la página) / total
    const fijos = filtro ? 0 : 1;                     // la casilla Todo no cuenta
    const total = lista.length - fijos;
    const i = pagina * porPagina() + (hover >= 0 ? hover : porPagina() - 1);
    const n = Math.max(total ? 1 : 0, Math.min(total, i + 1 - fijos));
    texto(gr, n + ' / ' + total, fFecha, TEXTO, 0, wh - pieH * 0.48, ww, pieH * 0.34);
}

// ---------- Animación ----------
function animarMenu() {
    if (animador) return;
    antes = Date.now();
    animador = window.SetInterval(() => {
        const ahora = Date.now();
        const dt = Math.max(0, Math.min(100, ahora - antes));
        antes = ahora;
        desliz *= Math.pow(0.72, dt / 30);
        if (Math.abs(desliz) < 0.004) desliz = 0;
        zoom = hover >= 0 ? Math.min(1, zoom + dt / 120) : 0;
        if (!desliz && (hover < 0 || zoom === 1)) {
            window.ClearInterval(animador);
            animador = null;
        }
        if (vista === 'menu') window.Repaint();
    }, 15);
}

// ---------- Interacción ----------
function indiceEn(x, y) {
    for (let n = 0; n < porPagina(); n++) {
        const p = posicion(n);
        if (x >= p.x && x < p.x + tw && y >= p.y && y < p.y + th) return n;
    }
    return -1;
}

function cambiarPagina(d) {
    const n = Math.max(0, Math.min(paginas() - 1, pagina + d));
    if (n === pagina) return;
    desliz = n > pagina ? 1 : -1;
    pagina = n;
    animarMenu();
    hover = indiceEn(mouseX, mouseY);
    cola = [];
    window.Repaint();
}

function menuOrden(x, y) {
    const m = window.CreatePopupMenu();
    const claves = Object.keys(ORDENES);
    claves.forEach((k, i) => m.AppendMenuItem(0, i + 1, ORDENES[k]));
    m.CheckMenuRadioItem(1, claves.length, claves.indexOf(modo) + 1);
    m.AppendMenuSeparator();
    m.AppendMenuItem(0, 20, 'Guardar la vista actual como "Mi orden"');
    const id = m.TrackPopupMenu(x, y);
    if (id >= 1 && id <= claves.length) {
        modo = claves[id - 1];
        window.SetProperty('Orden', modo);
        pagina = 0;
        ordenar();
    } else if (id === 20) {
        guardarOrden();
        modo = 'manual';
        window.SetProperty('Orden', modo);
    }
    window.Repaint();
}

function pulsar(id, x, y) {
    if (id === 'discos') return cambiarVista('discos');
    if (id === 'orden') return menuOrden(x, y);
    if (id === 'tele') {     // abre la vista grande sin cambiar lo que suena
        const a = api.albumSonando() || sel || todos[0];
        if (!a) return;
        canal.abrir(a);
        return cambiarVista('canal', 'abrir', botones.find(b => b.id === 'tele'));
    }
    if (id === 'buscar') {
        if (filtro) filtro = '';
        else {
            try { filtro = utils.InputBox(window.ID, 'Artista o álbum:', 'Buscar', '', true).trim(); }
            catch (e) { return; }
        }
        pagina = 0;
        filtrar();
    }
    window.Repaint();
}

function on_mouse_lbtn_down(x, y) {
    const b = botones.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (b) return pulsar(b.id, x, y);
    if (x < 30 && y > barraH) return cambiarPagina(-1);
    if (x > ww - 30 && y > barraH) return cambiarPagina(1);
    const a = lista[pagina * porPagina() + indiceEn(x, y)];
    if (a) {
        sel = a;
        arrastre = { album: a, x: x, y: y, ox: x, oy: y, activo: false };
    }
    window.Repaint();
}

function on_mouse_move(x, y) {
    mouseX = x;
    mouseY = y;
    if (arrastre) {
        arrastre.x = x;
        arrastre.y = y;
        // solo se puede arrastrar en 'Mi orden' y sin búsqueda activa
        if (modo === 'manual' && !filtro && !arrastre.album.todo && Math.abs(x - arrastre.ox) + Math.abs(y - arrastre.oy) > 8) {
            arrastre.activo = true;
        }
        if (arrastre.activo) {
            // al arrastrar cerca de una orilla se cambia de página
            if ((x < 30 || x > ww - 30) && Date.now() - ultimoGiro > 700) {
                ultimoGiro = Date.now();
                cambiarPagina(x < 30 ? -1 : 1);
            }
            window.Repaint();
            return;
        }
    }
    const n = indiceEn(x, y);
    if (n !== hover) { hover = n; zoom = 0; animarMenu(); window.Repaint(); }
}

function on_mouse_lbtn_up(x, y) {
    if (arrastre && arrastre.activo) {
        const n = indiceEn(x, y);
        if (n >= 0) {
            const de = todos.indexOf(arrastre.album);
            const a = Math.max(0, Math.min(todos.length - 1, pagina * porPagina() + n - 1));   // el -1 compensa la casilla Todo
            if (de >= 0 && de !== a) {
                todos.splice(a, 0, todos.splice(de, 1)[0]);
                guardarOrden();
                filtrar();
            }
        }
    }
    const tocado = arrastre && !arrastre.activo && lista[pagina * porPagina() + indiceEn(x, y)] === arrastre.album
        ? arrastre.album : null;
    const rect = tocado ? Object.assign(posicion(indiceEn(x, y)), { w: tw, h: th }) : null;
    arrastre = null;
    if (tocado) {
        if (!yaSuena(tocado)) reproducir(tocado);
        canal.abrir(tocado);
        return cambiarVista('canal', 'abrir', rect);
    }
    window.Repaint();
}

function on_mouse_lbtn_dblclk(x, y) { on_mouse_lbtn_down(x, y); }

function on_mouse_rbtn_up(x, y) {
    const a = lista[pagina * porPagina() + indiceEn(x, y)];
    if (a) {
        const menu = window.CreatePopupMenu();
        const contexto = fb.CreateContextMenuManager();
        contexto.InitContext(pistasDe(a));
        contexto.BuildMenu(menu, 1, -1);
        const id = menu.TrackPopupMenu(x, y);
        if (id > 0) contexto.ExecuteByID(id - 1);
    }
    return true;
}

function on_mouse_wheel(delta) { cambiarPagina(-delta); }
function on_mouse_leave() { hover = -1; mouseX = mouseY = -1; window.Repaint(); }

// ---------- Eventos ----------
function recargar() { arrastre = null; sel = null; cargar(); window.Repaint(); }
function cambioDeCanciones(p) { if (p === listaPrincipal()) recargar(); }
function esSalida(p) {
    return p >= 0 && p !== listaPrincipal() &&
        plman.GetPlaylistName(p) === window.GetProperty('UltimaLista', LISTA_SALIDA);
}

cargar();

const api = {
    on_size, on_paint, on_mouse_lbtn_down, on_mouse_move, on_mouse_lbtn_up,
    on_mouse_lbtn_dblclk, on_mouse_rbtn_up, on_mouse_wheel, on_mouse_leave,
    cambioDeCanciones, esSalida, listaPrincipal, reproducirPistas, reproducir, yaSuena,
    albumes: () => todos,
    // álbum de la canción actual, sin importar de qué lista venga
    albumSonando: () => {
        const pista = fb.IsPlaying ? fb.GetNowPlaying() : null;
        if (!pista) return null;
        const d = tf.EvalWithMetadb(pista).split('^^');
        const clave = d[0] + '^^' + d[1];
        return todos.find(a => a.clave === clave) ||
            { clave: clave, artista: d[0], album: d[1], pistas: [], pista: pista, externo: true };
    },
    portada: a => {
        if (a.pista) return utils.GetAlbumArtV2(a.pista, 0);
        return a.todo || !items ? null : utils.GetAlbumArtV2(items[a.pistas[0]], 0);
    }
};
return api;
})();

// ==================== CANAL DISCO ====================
const discos = (() => {

let ww = 0, wh = 0, D = 0;
let albumes = [];      // un elemento por álbum de la lista activa
let sel = 0;           // disco central
let desliz = 0;        // animación de deslizamiento; vuelve poco a poco a 0
let angulo = 0;
let timer = null;
let antes = 0;          // hora del fotograma anterior
let cache = new Map(); // índice de la primera canción -> {disco, reflejo}
let cola = [], carga = null;   // discos pendientes de preparar
let pistas = null;             // canciones de la lista mostrada
let firma = '';                // detecta cambios en los álbumes o en el orden
let zonas = {};
let fTitulo, fCabecera, fBoton;

// ajustes de los discos de los lados
const DIFUMINADO = 2;                        // más alto = más borroso
const TINTE_WII = RGBA(52, 190, 237, 50);    // el último número es la intensidad del tinte azul

const tfClave = fb.TitleFormat('%album%');
const tfOrden = fb.TitleFormat('$num(%discnumber%,3)$num(%tracknumber%,4)');
let porAlbum = new Map();   // nombre del álbum -> número de disco
let listaVista = null;      // nombre de la lista que muestran los discos

// colores de las rayas inferiores (iguales a los de la vista grande)
const RAYA_OSCURA = RGB(232, 233, 235);
const RAYA_CLARA = RGB(244, 245, 246);

// ---------- Álbumes de la lista activa ----------
function cargarAlbumes() {
    const elegido = albumes[sel] ? albumes[sel].artista : null;
    albumes = [];
    porAlbum = new Map();
    cache.clear();
    cola = [];
    pistas = null;
    firma = '';
    const pl = listaDeDiscos();
    if (pl < 0) { sel = 0; return; }
    pistas = plman.GetPlaylistItems(pl);
    const claves = tfClave.EvalWithMetadbs(pistas);
    const orden = tfOrden.EvalWithMetadbs(pistas);
    firma = claves.join('\n') + '\n' + orden.join('\n');

    // un disco por álbum, aunque sus canciones estén separadas en la lista
    const porNombre = new Map();
    claves.forEach((c, i) => {
        let d = porNombre.get(c);
        if (!d) {
            const p = c.split('^^');
            d = { inicio: i, orden: orden[i], artista: p[0], titulo: p[1] || '', pistas: [] };
            porNombre.set(c, d);
        } else if (orden[i] < d.orden) {   // la reproducción empieza en la pista 1
            d.inicio = i;
            d.orden = orden[i];
        }
        d.pistas.push(i);
    });

    // orden alfabético por álbum; los que no tienen nombre van al final
    albumes = Array.from(porNombre.values()).sort((x, y) =>
        (x.artista === '?') - (y.artista === '?') ||
        x.artista.localeCompare(y.artista, undefined, { numeric: true, sensitivity: 'base' }));
    albumes.forEach((d, n) => porAlbum.set(d.artista, n));

    // conserva el mismo disco si la lista cambia
    const mismo = albumes.findIndex(d => d.artista === elegido);
    sel = mismo >= 0 ? mismo : Math.max(0, Math.min(sel, albumes.length - 1));
}

// disco del álbum que está sonando (-1 si no está)
function albumSonando() {
    if (!fb.IsPlaying) return -1;
    const pista = fb.GetNowPlaying();
    if (!pista) return -1;
    const n = porAlbum.get(tfClave.EvalWithMetadb(pista));
    return n === undefined ? -1 : n;
}

// los discos muestran la lista activa; si es la que la cuadrícula
// crea para reproducir, siguen mostrando la anterior
function listaDeDiscos() {
    const activa = plman.ActivePlaylist;
    if (activa >= 0 && !menu.esSalida(activa)) listaVista = plman.GetPlaylistName(activa);
    const p = listaVista === null ? -1 : plman.FindPlaylist(listaVista);
    return p >= 0 ? p : menu.listaPrincipal();
}

// ---------- Creación del disco a partir de la portada ----------
// devuelve el disco si está listo; si no, lo añade a la cola
function obtenerDisco(i) {
    const a = albumes[i];
    const r = cache.get(a.inicio);
    if (r) {                       // lo usado recientemente pasa al final
        cache.delete(a.inicio);
        cache.set(a.inicio, r);
        return r;
    }
    if (!cola.includes(a)) cola.push(a);
    if (!carga) carga = window.SetInterval(cargarUno, 15);
    return null;
}

function pararCarga() {
    if (carga) window.ClearInterval(carga);
    carga = null;
    cola = [];
}

// uno por ciclo, empezando por el más cercano al centro
function cargarUno() {
    if (vista !== 'discos' || !cola.length) return pararCarga();
    const lejos = a => Math.abs(albumes.indexOf(a) - sel);
    cola.sort((x, y) => lejos(x) - lejos(y));
    const a = cola.shift();
    if (!cache.has(a.inicio)) crearDisco(a);
    window.Repaint();
}

function crearDisco(a) {
    const portada = utils.GetAlbumArtV2(pistas[a.inicio], 0);
    const img = gdi.CreateImage(D, D);
    let g = img.GetGraphics();
    g.SetSmoothingMode(4);
    g.SetInterpolationMode(7);
    g.FillSolidRect(0, 0, D, D, RGB(150, 154, 160));
    if (portada) {
        const l = Math.min(portada.Width, portada.Height);
        g.DrawImage(portada, 0, 0, D, D, (portada.Width - l) / 2, (portada.Height - l) / 2, l, l);
    }
    // centro del disco
    const aro = (t, color) => g.FillEllipse((D - D * t) / 2, (D - D * t) / 2, D * t, D * t, color);
    const linea = (t, grosor, color) => g.DrawEllipse((D - D * t) / 2, (D - D * t) / 2, D * t, D * t, grosor, color);
    aro(0.25, RGBA(245, 247, 249, 235));      // anillo blanco central
    linea(0.25, 2, RGB(178, 184, 192));
    aro(0.13, RGB(236, 238, 241));            // agujero central
    linea(0.13, 2, RGB(170, 176, 185));
    linea(0.975, Math.max(2, D * 0.018), RGBA(255, 255, 255, 190));   // borde
    img.ReleaseGraphics(g);

    const mascara = gdi.CreateImage(D, D);
    g = mascara.GetGraphics();
    g.FillSolidRect(0, 0, D, D, RGB(255, 255, 255));
    g.SetSmoothingMode(4);
    g.FillEllipse(1, 1, D - 3, D - 3, RGB(0, 0, 0));
    mascara.ReleaseGraphics(g);
    img.ApplyMask(mascara);

    const reflejo = img.Clone(0, 0, D, D);
    reflejo.RotateFlip(6);   // volteado vertical

    // copia difuminada y ligeramente azul para los lados
    const suave = img.Clone(0, 0, D, D);
    g = suave.GetGraphics();
    g.SetSmoothingMode(4);
    g.FillEllipse(1, 1, D - 3, D - 3, TINTE_WII);
    suave.ReleaseGraphics(g);
    suave.StackBlur(DIFUMINADO);
    const suaveReflejo = suave.Clone(0, 0, D, D);
    suaveReflejo.RotateFlip(6);

    if (cache.size >= 30) cache.delete(cache.keys().next().value);   // descarta el menos usado
    const r = { disco: img, reflejo: reflejo, suave: suave, suaveReflejo: suaveReflejo };
    cache.set(a.inicio, r);
}

// ---------- Tamaño ----------
function on_size() {
    ww = window.Width;
    wh = window.Height;
    if (ww <= 0 || wh <= 0) return;
    D = Math.floor(Math.max(30, Math.min(wh * 0.52, ww * 0.3)));
    cache.clear();
    cola = [];

    const letra = t => Math.max(10, Math.floor(wh * t));
    fTitulo = gdi.Font(FUENTE, letra(0.066), 0);
    fCabecera = gdi.Font(FUENTE, letra(0.055), 0);
    fBoton = gdi.Font(FUENTE, letra(0.066), 0);

    const bh = Math.floor(wh * 0.148);
    const bw = Math.floor(Math.min(ww * 0.39, bh * 4.2));
    const by = Math.floor(wh * 0.78 + (wh * 0.22 - bh) / 2);
    const fl = Math.floor(Math.min(wh * 0.14, ww * 0.07));
    const fy = Math.floor(wh * 0.37 - fl / 2);
    zonas = {
        izq:    { x: 16, y: fy, w: fl * 0.62, h: fl },
        der:    { x: ww - 16 - fl * 0.62, y: fy, w: fl * 0.62, h: fl },
        actual: { x: Math.floor((ww - bw) / 2), y: by, w: bw, h: bh }
    };
}

// ---------- Dibujo ----------
// degradado azul: claro arriba (t = 0), intenso abajo (t = 1)
function azulEn(t) {
    return RGB(Math.round(135 - 115 * t), Math.round(220 - 65 * t), Math.round(250 - 35 * t));
}
function degradado(gr, x, y, w, h, c1, c2) {
    if (w > 0 && h > 0) gr.FillGradRect(x, y, w, h, 90, c1, c2);
}

function textoCentrado(gr, t, fuente, color, x, y, w, h) {
    gr.GdiDrawText(t, fuente, color, x, y, w, h,
        DT_CENTER | DT_VCENTER | DT_SINGLELINE | DT_END_ELLIPSIS | DT_NOPREFIX);
}

// barra azul superior con pestaña curva, brillo y sombra
function cabecera(gr, cab) {
    const x1 = ww * 0.65, x2 = ww * 0.77;
    const franja = Math.floor(cab * 0.42);
    const alto = cab - franja;

    gr.SetSmoothingMode(0);
    for (let y = 0; y < cab; y++) {
        // inversa de la curva suave 3s² - 2s³
        const s = y < franja ? 0 : 0.5 - Math.sin(Math.asin(1 - 2 * (y - franja) / alto) / 3);
        const inicio = y < franja ? 0 : x1 + (x2 - x1) * s;
        gr.FillSolidRect(inicio, y, ww - inicio, 1, azulEn(y / cab));
        if (y < cab * 0.45) {   // brillo tipo plástico
            gr.FillSolidRect(inicio, y, ww - inicio, 1, RGBA(255, 255, 255, Math.round(85 * (1 - y / (cab * 0.45)))));
        }
    }

    gr.SetSmoothingMode(4);
    const pts = [[0, franja]];
    for (let n = 0; n <= 24; n++) {
        const s = n / 24;
        pts.push([x1 + (x2 - x1) * s, franja + alto * s * s * (3 - 2 * s)]);
    }
    pts.push([ww, cab]);
    const linea = (dy, grosor, color) => {
        for (let n = 1; n < pts.length; n++) {
            gr.DrawLine(pts[n - 1][0], pts[n - 1][1] + dy, pts[n][0], pts[n][1] + dy, grosor, color);
        }
    };
    for (let c = 7; c >= 2; c--) linea(c, 2, RGBA(20, 70, 110, (8 - c) * 6));   // sombra
    linea(0, 3, RGB(30, 160, 215));
    linea(-2, 1, RGBA(255, 255, 255, 190));

    // título con sombra
    textoCentrado(gr, 'Canal Disco', fCabecera, RGBA(0, 60, 100, 130), x2 + 1, 2, ww - x2, cab);
    textoCentrado(gr, 'Canal Disco', fCabecera, RGB(255, 255, 255), x2, 0, ww - x2, cab);
}

function on_paint(gr) {
    if (ww <= 0 || wh <= 0) return;
    const cab = Math.floor(wh * 0.12);
    const barra = Math.floor(wh * 0.78);

    // fondo de blanco a gris
    degradado(gr, 0, 0, ww, barra, RGB(255, 255, 255), RGB(218, 221, 226));

    gr.SetSmoothingMode(0);
    ondas.dibujar(gr, barra, wh * 0.34, Math.max(4, Math.floor(wh * 0.028)));
    cabecera(gr, cab);

    gr.SetSmoothingMode(4);
    // discos
    const cy = Math.floor(wh * 0.37);
    const paso = ww * 0.31;
    const sonando = albumSonando();
    zonas.discos = [];
    gr.SetInterpolationMode(7);
    for (let k = -2; k <= 2; k++) {
        const i = sel + k;
        if (i < 0 || i >= albumes.length) continue;
        const p = k + desliz;
        const t = D * (0.66 + 0.34 * Math.max(0, 1 - Math.abs(p)));
        const x = Math.round(ww / 2 + p * paso - t / 2);
        const y = Math.round(cy - t / 2);
        const tam = Math.round(t);
        const img = obtenerDisco(i);
        const giro = i === sonando ? angulo : 0;
        const yr = Math.round(cy + D / 2 + wh * 0.015);

        // sombra suave en capas
        for (let c = 5; c >= 1; c--) {
            gr.FillEllipse(x - c, y - c + D * 0.03, tam + c * 2, tam + c * 2, RGBA(30, 40, 60, 9));
        }
        // sombra sobre el suelo
        for (let c = 3; c >= 1; c--) {
            gr.FillEllipse(x + tam * 0.08 - c * 4, yr - 5 - c, tam * 0.84 + c * 8, 6 + c * 2, RGBA(30, 40, 60, 14));
        }
        if (img) {
            // 0 en el centro, 1 a los lados: se atenúa poco a poco al deslizar
            const lado = Math.min(1, Math.abs(p));
            if (lado < 1) gr.DrawImage(img.disco, x, y, tam, tam, 0, 0, D, D, giro);
            if (lado > 0) gr.DrawImage(img.suave, x, y, tam, tam, 0, 0, D, D, giro, Math.round(255 * lado));
            gr.DrawEllipse(x, y, tam - 1, tam - 1, 2, RGB(160, 167, 176));
            // el reflejo gira con el disco, en sentido inverso como en un espejo
            gr.DrawImage(lado < 0.5 ? img.reflejo : img.suaveReflejo, x, yr, tam, tam, 0, 0, D, D, (360 - giro) % 360, 40);
        } else {            // todavía cargando
            gr.FillEllipse(x, y, tam - 1, tam - 1, RGB(214, 217, 222));
        }
        zonas.discos.push({ i: i, x: x, y: y, w: t, h: t });
    }
    gr.SetSmoothingMode(0);

    // título del álbum sobre el reflejo
    const a = albumes[sel];
    const titulo = a ? [a.titulo, a.artista].filter(v => v && v !== '?').join('  /  ') || 'Sin nombre'
                     : 'Inserta un disco.';
    textoCentrado(gr, titulo, fTitulo, RGB(90, 94, 100), ww * 0.05, wh * 0.675, ww * 0.9, wh * 0.105);

    // barra inferior a rayas
    gr.FillSolidRect(0, barra, ww, wh - barra, RAYA_OSCURA);
    for (let y = Math.ceil(barra / 5) * 5 + 3; y < wh; y += 5) gr.FillSolidRect(0, y, ww, 2, RAYA_CLARA);
    gr.FillSolidRect(0, barra, ww, 3, RGB(160, 165, 172));
    gr.FillSolidRect(0, barra + 3, ww, 2, RGB(250, 250, 250));

    // botón y flechas
    gr.SetSmoothingMode(4);
    botonWii(gr, zonas.actual, true);
    const flecha = (z, dir, activa) => {
        const punta = dir < 0 ? z.x : z.x + z.w;
        const base = dir < 0 ? z.x + z.w : z.x;
        const medio = z.y + z.h / 2;
        gr.FillPolygon(RGBA(20, 50, 80, 45), 0, [punta, medio + 4, base, z.y + 4, base, z.y + z.h + 4]);
        for (let j = 0; j < z.h; j++) {
            const ancho = z.w * (1 - Math.abs(j - z.h / 2) / (z.h / 2));
            gr.FillSolidRect(dir < 0 ? base - ancho : base, z.y + j, ancho, 1,
                activa ? azulEn(j / z.h) : RGB(195, 200, 206));
        }
        const borde = [punta, medio, base, z.y, base, z.y + z.h];
        gr.DrawPolygon(RGB(255, 255, 255), 6, borde);
        gr.DrawPolygon(activa ? RGB(30, 150, 205) : RGB(175, 180, 188), 2, borde);
    };
    flecha(zonas.izq, -1, sel > 0);
    flecha(zonas.der, 1, sel < albumes.length - 1);
    gr.SetSmoothingMode(0);

    const b = zonas.actual;
    textoCentrado(gr, 'Álbumes', fBoton, RGB(80, 84, 90), b.x, b.y, b.w, b.h);
}

// ---------- Animación ----------
// un solo temporizador desliza los discos y gira el que suena
function animar() {
    if (timer) return;
    antes = Date.now();
    timer = window.SetInterval(() => {
        const ahora = Date.now();
        const dt = Math.max(0, Math.min(100, ahora - antes));
        antes = ahora;
        if (vista !== 'discos') {          // fuera de esta vista no hay animación
            window.ClearInterval(timer);
            timer = null;
            return;
        }
        const deslizando = desliz !== 0;
        desliz *= Math.pow(0.75, dt / 33);
        if (Math.abs(desliz) < 0.01) desliz = 0;
        const gira = fb.IsPlaying && !fb.IsPaused;
        if (gira) angulo = (angulo + dt * 0.09) % 360;   // 0.09 = 90 grados por segundo (velocidad de giro)
        if (!gira && desliz === 0) {
            window.ClearInterval(timer);
            timer = null;
        }
        if (deslizando) window.Repaint();      // el visualizador ya se encarga de redibujar el giro
    }, 15);
}

function mover(n) {
    const nuevo = Math.max(0, Math.min(albumes.length - 1, sel + n));
    if (nuevo === sel || nuevo < 0) return;
    desliz = Math.max(-1.5, Math.min(1.5, desliz + (nuevo - sel)));
    sel = nuevo;
    animar();
}

function reproducir() {
    const a = albumes[sel];
    if (!a) return;
    if (sel === albumSonando()) {             // ya está sonando: no se reinicia
        if (fb.IsPaused) fb.PlayOrPause();
        return;
    }
    const items = plman.GetPlaylistItems(listaDeDiscos());
    const h = new FbMetadbHandleList();
    a.pistas.forEach(i => h.Add(items[i]));
    menu.reproducirPistas(a.artista === '?' ? '' : a.artista, h);
}

function irASonando() {
    const s = albumSonando();
    if (s >= 0) mover(s - sel);
}

// ---------- Ratón y teclado ----------
const dentro = (z, x, y) => z && x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h;

function on_mouse_lbtn_up(x, y) {
    if (dentro(zonas.izq, x, y)) return mover(-1);
    if (dentro(zonas.der, x, y)) return mover(1);
    if (dentro(zonas.actual, x, y)) return cambiarVista('menu');
    const d = (zonas.discos || []).find(z => dentro(z, x, y));
    if (d) d.i === sel ? reproducir() : mover(d.i - sel);
}

function on_mouse_wheel(delta) { mover(delta > 0 ? -1 : 1); }

function on_key_down(tecla) {
    if (tecla === 37) mover(-1);        // flecha izquierda
    else if (tecla === 39) mover(1);    // flecha derecha
    else if (tecla === 13) reproducir();
}

// ---------- Eventos ----------
function recargar() { cargarAlbumes(); window.Repaint(); }

function cambioDeLista() {
    if (menu.esSalida(plman.ActivePlaylist)) return;
    sel = 0;
    albumes = [];
    recargar();
    irASonando();
}
function cambioDeCanciones(p) { if (p === listaDeDiscos()) recargar(); }
function nuevaPista() { irASonando(); animar(); window.Repaint(); }
function mostrar() {
    irASonando();
    desliz = 0;
    // prepara ya los discos visibles para que aparezcan en la transición
    for (let i = sel - 1; i <= sel + 1; i++) {
        if (albumes[i] && !cache.has(albumes[i].inicio)) crearDisco(albumes[i]);
    }
    animar();
}

// cambios de etiquetas: solo se reconstruye si cambiaron los álbumes o su orden
function cambioDeDatos(cambiadas, porHook) {
    if (porHook) return;           // por ejemplo, contadores de reproducción
    const pl = listaDeDiscos();
    if (pl < 0 || !pistas) return recargar();
    const actuales = plman.GetPlaylistItems(pl);
    const nueva = tfClave.EvalWithMetadbs(actuales).join('\n') + '\n' +
        tfOrden.EvalWithMetadbs(actuales).join('\n');
    if (nueva !== firma) return recargar();
    // mismo orden: puede haber cambiado la portada
    albumes.forEach(a => {
        if (cache.has(a.inicio) && cambiadas.Find(pistas[a.inicio]) >= 0) cache.delete(a.inicio);
    });
    window.Repaint();
}

cargarAlbumes();
irASonando();
desliz = 0;

return {
    on_size, on_paint, on_mouse_lbtn_up, on_mouse_wheel, on_key_down,
    cambioDeLista, cambioDeCanciones, nuevaPista, mostrar, cambioDeDatos, animar
};
})();

// ==================== VISTA GRANDE DEL ÁLBUM ====================
const canal = (() => {
let album = null, arte = null;     // arte: imagen en caché {clave, ancho, alto, img}
let inicio = 0, reloj = null;      // movimiento de la portada
const VIAJE = 9000;                // ms para recorrer de abajo arriba (más alto = más lento)
let fTitulo, fBoton;

const medidas = () => {
    const w = window.Width, h = window.Height;
    const m = 0;                                        // margen alrededor de la pantalla (0 = sin margen)
    const sx = m, sy = m, sw = w - m * 2, sh = h - m * 2;
    const ah = Math.floor(sh * 0.78);                   // altura de la zona de portada
    // botones iguales a los del Canal Disco, centrados en la franja inferior
    const bh = Math.floor(sh * 0.148);
    const bw = Math.floor(Math.min(sw * 0.39, bh * 4.2));
    const sep = Math.floor(bw * 0.12), by = sy + Math.floor(ah + (sh - ah - bh) / 2);
    return { w, h, sx, sy, sw, sh, ah,
        volver: { x: Math.floor(w / 2 - sep / 2 - bw), y: by, w: bw, h: bh },
        start:  { x: Math.floor(w / 2 + sep / 2), y: by, w: bw, h: bh } };
};

function on_size() {
    const h = Math.max(1, window.Height);
    fTitulo = gdi.Font(FUENTE, Math.max(13, Math.floor(h * 0.065)), 1);
    fBoton = gdi.Font(FUENTE, Math.max(10, Math.floor(h * 0.066)), 0);
}

function obtenerArte(w, h) {
    if (arte && arte.clave === album.clave && arte.ancho === w && arte.alto === h) return arte;
    const p = menu.portada(album);
    let img = null;
    if (p) {      // llena el ancho y deja al menos un 8 % de recorrido vertical
        const k = Math.max(w / p.Width, h * 1.08 / p.Height);
        const iw = Math.ceil(p.Width * k), ih = Math.ceil(p.Height * k);
        img = gdi.CreateImage(iw, ih);
        const g = img.GetGraphics();
        g.SetInterpolationMode(7);
        g.DrawImage(p, 0, 0, iw, ih, 0, 0, p.Width, p.Height);
        img.ReleaseGraphics(g);
    }
    arte = { clave: album.clave, ancho: w, alto: h, img: img };
    return arte;
}

// redibuja solo la portada; se detiene al salir de esta vista
function animar() {
    if (reloj) return;
    reloj = window.SetInterval(() => {
        if (vista !== 'canal') {
            window.ClearInterval(reloj);
            reloj = null;
            return;
        }
        if (!cambio) window.RepaintRect(0, 0, window.Width, medidas().ah);
    }, 30);
}

function abrir(a) { album = a; inicio = Date.now(); }

function centrado(gr, t, f, c, x, y, w, h) {
    gr.GdiDrawText(t, f, c, x, y, w, h, DT_CENTER | DT_VCENTER | DT_SINGLELINE | DT_END_ELLIPSIS | DT_NOPREFIX);
}

// ---------- Efecto de televisor antiguo ----------
const CURVA = 0.012;      // curvatura de la pantalla (0 = plana)
const LINEAS = 55;        // intensidad de las líneas (0 a 255)
let cristal = null;       // líneas, sombras y borde curvo; se dibuja una sola vez

function crearCristal(w, h) {
    if (cristal && cristal.Width === w && cristal.Height === h) return cristal;
    cristal = gdi.CreateImage(w, h);
    const g = cristal.GetGraphics();
    g.SetSmoothingMode(0);
    for (let y = 0; y < h; y += 3) g.FillSolidRect(0, y, w, 1, RGBA(0, 0, 0, LINEAS));

    // orillas oscuras
    const orilla = Math.floor(h * 0.16);
    for (let n = 0; n < orilla; n += 2) {
        const a = Math.round(120 * Math.pow(1 - n / orilla, 2));
        g.FillSolidRect(0, n, w, 2, RGBA(0, 0, 0, a));
        g.FillSolidRect(0, h - n - 2, w, 2, RGBA(0, 0, 0, a));
        g.FillSolidRect(n, 0, 2, h, RGBA(0, 0, 0, a));
        g.FillSolidRect(w - n - 2, 0, 2, h, RGBA(0, 0, 0, a));
    }

    g.SetSmoothingMode(4);
    // reflejo del cristal
    g.FillEllipse(w * 0.08, -h * 0.35, w * 0.84, h * 0.6, RGBA(255, 255, 255, 18));

    // borde curvo del cinescopio
    const d = h * CURVA, m = 0, lado = d * 0.8, r = h * 0.05;
    const borde = [];      // contorno de la pantalla, en sentido horario
    const x1 = m + lado, x2 = w - m - lado, y1 = m + d, y2 = h - m - d;
    const arriba = x => { const u = x / w * 2 - 1; return m + d * u * u; };
    const costado = y => { const v = (y - h / 2) / (h / 2); return m + lado * v * v; };
    // lado recto pero abombado, con esquina redondeada
    const tramo = f => { for (let n = 0; n <= 24; n++) borde.push(f(n / 24)); };
    const esquina = (a, c, b) => {
        for (let n = 1; n < 10; n++) {
            const t = n / 10, q = 1 - t;
            borde.push([q * q * a[0] + 2 * q * t * c[0] + t * t * b[0], q * q * a[1] + 2 * q * t * c[1] + t * t * b[1]]);
        }
    };
    const ax = x1 + r, bx = x2 - r, ay = y1 + r, by = y2 - r;
    tramo(t => { const x = ax + (bx - ax) * t; return [x, arriba(x)]; });
    esquina([bx, arriba(bx)], [x2, y1], [w - costado(ay), ay]);
    tramo(t => { const y = ay + (by - ay) * t; return [w - costado(y), y]; });
    esquina([w - costado(by), by], [x2, y2], [bx, h - arriba(bx)]);
    tramo(t => { const x = bx - (bx - ax) * t; return [x, h - arriba(x)]; });
    esquina([ax, h - arriba(ax)], [x1, y2], [costado(by), by]);
    tramo(t => { const y = by - (by - ay) * t; return [costado(y), y]; });
    esquina([costado(ay), ay], [x1, y1], [ax, arriba(ax)]);
    // pinta de negro todo lo que queda fuera, tramo a tramo
    const fuera = p => {
        const dx = p[0] - w / 2, dy = p[1] - h / 2;
        const k = Math.max(Math.abs(dx) / (w / 2), Math.abs(dy) / (h / 2)) || 1;
        return [w / 2 + dx / k * 1.5, h / 2 + dy / k * 1.5];
    };
    for (let n = 0; n < borde.length; n++) {
        const a = borde[n], b = borde[(n + 1) % borde.length];
        const fa = fuera(a), fb2 = fuera(b);
        g.FillPolygon(RGB(8, 9, 12), 0, [a[0], a[1], b[0], b[1], fb2[0], fb2[1], fa[0], fa[1]]);
    }
    for (let n = 0; n < borde.length; n++) {     // filo suave
        const a = borde[n], b = borde[(n + 1) % borde.length];
        g.DrawLine(a[0], a[1], b[0], b[1], 2, RGBA(0, 0, 0, 90));
    }
    cristal.ReleaseGraphics(g);
    return cristal;
}

// imagen en tiras verticales: las exteriores se encogen y parece curva
function curvada(gr, img, w, h, y) {
    const N = 48, x0 = (img.Width - w) / 2;
    for (let n = 0; n < N; n++) {
        const a = Math.floor(n * w / N), b = Math.floor((n + 1) * w / N);
        const u = (a + b) / w - 1;
        const baja = h * CURVA * u * u;
        const ancho = Math.min(b - a + 1, w - a);
        gr.DrawImage(img, a, baja, ancho, h - baja * 2, x0 + a, y, ancho, h);
    }
}

// líneas, borde y franja de luz que baja
function tele(gr, w, h) {
    const alto = Math.floor(h * 0.18);
    const y = Math.floor((Date.now() % 5000) / 5000 * (h + alto)) - alto;
    gr.FillGradRect(0, y, w, alto, 90, RGBA(255, 255, 255, 0), RGBA(255, 255, 255, 22));
    gr.DrawImage(crearCristal(w, h), 0, 0, w, h, 0, 0, w, h);
}

function boton(gr, z, t) {
    botonWii(gr, z, true);
    centrado(gr, t, fBoton, RGB(65, 68, 74), z.x, z.y, z.w, z.h);
}

function on_paint(gr) {
    const m = medidas();
    if (m.sw <= 0 || m.sh <= 0 || !album) return;
    const img = obtenerArte(m.sw, m.ah).img;

    gr.SetSmoothingMode(0);
    gr.SetInterpolationMode(7);
    // portada grande: sube y baja en bucle
    gr.FillSolidRect(m.sx, m.sy, m.sw, m.ah, RGB(8, 9, 12));
    if (img) {
        const paso = (1 - Math.cos(Math.PI * (Date.now() - inicio) / VIAJE)) / 2;   // 0 -> 1 -> 0
        curvada(gr, img, m.sw, m.ah, (img.Height - m.ah) * (1 - paso));
    } else {
        gr.FillSolidRect(m.sx, m.sy, m.sw, m.ah, RGB(48, 128, 160));
        centrado(gr, album.todo ? 'Toda tu biblioteca' : album.album || 'Sin portada', fTitulo,
            RGB(255, 255, 255), m.sx + 10, m.sy, m.sw - 20, m.ah);
    }
    tele(gr, m.sw, m.ah);
    animar();

    // franja a rayas, con los colores del Canal Disco
    const barra = m.sy + m.ah, fin = m.sy + m.sh;
    gr.FillSolidRect(m.sx, barra, m.sw, fin - barra, RGB(232, 233, 235));
    for (let y = Math.ceil(barra / 5) * 5 + 3; y < fin; y += 5) gr.FillSolidRect(m.sx, y, m.sw, 2, RGB(244, 245, 246));
    gr.FillSolidRect(m.sx, barra, m.sw, 3, RGB(160, 165, 172));
    gr.FillSolidRect(m.sx, barra + 3, m.sw, 2, RGB(250, 250, 250));

    gr.SetSmoothingMode(4);
    boton(gr, m.volver, 'Álbumes');
    boton(gr, m.start, fb.IsPlaying && !fb.IsPaused ? 'Pausa' : 'Reproducir');
    gr.SetSmoothingMode(0);
}

// pasa al álbum vecino (rueda o flechas del teclado)
function mover(d) {
    const l = menu.albumes();
    if (!l.length) return;
    const i = l.findIndex(a => a.clave === album.clave);
    const a = l[((i < 0 ? 0 : i + d) + l.length) % l.length];
    cambiarVista('canal', d > 0 ? 'der' : 'izq', null, () => { if (!menu.yaSuena(a)) menu.reproducir(a); abrir(a); });
}
// un álbum de otra lista se reanuda sin crear una nueva
function tocar() { if (album.externo) fb.Play(); else menu.reproducir(album); }
// actualiza la portada cuando empieza una canción de otro álbum
function seguir() {
    if (vista !== 'canal') return;
    const a = menu.albumSonando();
    if (!a || (album && a.clave === album.clave)) return;
    if (cambio) abrir(a);
    else cambiarVista('canal', 'blanco', null, () => abrir(a));
}
function pausa() {
    if (fb.IsPlaying) fb.PlayOrPause(); else tocar();
    window.Repaint();
}
const dentro = (z, x, y) => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h;
function on_mouse_lbtn_up(x, y) {
    const m = medidas();
    if (dentro(m.volver, x, y)) return cambiarVista('menu', 'cerrar');
    if (dentro(m.start, x, y)) return pausa();
}
function on_mouse_wheel(delta) { mover(delta > 0 ? -1 : 1); }
function on_key_down(tecla) {
    if (tecla === 37) mover(-1);
    else if (tecla === 39) mover(1);
    else if (tecla === 13) tocar();
    else if (tecla === 32) pausa();
    else if (tecla === 27) cambiarVista('menu', 'cerrar');
}
return { on_size, on_paint, on_mouse_lbtn_up, on_mouse_wheel, on_key_down, abrir, seguir };
})();

// ==================== CAMBIO DE VISTA Y EVENTOS ====================
const actual = () => vista === 'menu' ? menu : vista === 'canal' ? canal : discos;
let origen = null;      // casilla desde la que se abrió la vista grande
if (vista === 'canal') vista = 'menu';

// captura de la vista actual, para animarla
function foto() {
    const img = gdi.CreateImage(window.Width, window.Height);
    const g = img.GetGraphics();
    actual().on_paint(g);
    img.ReleaseGraphics(g);
    return img;
}

function terminarCambio() {
    if (!cambio) return;
    window.ClearInterval(cambio.reloj);
    cambio = null;
    window.Repaint();
}

// tipo: 'abrir', 'cerrar', 'izq', 'der' o 'blanco' (fundido)
function cambiarVista(v, tipo, rect, preparar) {
    terminarCambio();
    menu.on_mouse_leave();
    const visible = window.Width > 0 && window.Height > 0;
    const anterior = visible ? foto() : null;
    if (preparar) preparar();
    vista = v;
    window.SetProperty('Vista', v === 'canal' ? 'menu' : v);
    if (v === 'discos') discos.mostrar();
    if (rect) origen = rect;
    if (anterior) {
        const inicio = Date.now();
        cambio = { antes: anterior, despues: foto(), tipo: tipo || 'blanco', t: 0, reloj: null };
        cambio.reloj = window.SetInterval(() => {
            cambio.t = Math.min(1, (Date.now() - inicio) / DURACION);
            if (cambio.t >= 1) terminarCambio();
            else window.Repaint();
        }, 15);
    }
    window.Repaint();
}

function on_size() { terminarCambio(); origen = null; menu.on_size(); discos.on_size(); canal.on_size(); }

function on_paint(gr) {
    if (!cambio) return actual().on_paint(gr);
    const w = window.Width, h = window.Height, c = cambio;
    const t = c.t * c.t * (3 - 2 * c.t);
    const entera = (img, x, a) => gr.DrawImage(img, x, 0, w, h, 0, 0, w, h, 0, a);
    if (c.tipo === 'izq' || c.tipo === 'der') {
        const d = c.tipo === 'der' ? 1 : -1;
        entera(c.antes, Math.round(-d * t * w), 255);
        entera(c.despues, Math.round(d * (1 - t) * w), 255);
    } else if (c.tipo === 'blanco') {      // fundido a blanco
        entera(t < 0.5 ? c.antes : c.despues, 0, 255);
        gr.FillSolidRect(0, 0, w, h, RGBA(255, 255, 255, Math.round(255 * (1 - Math.abs(2 * t - 1)))));
    } else {                               // la vista grande crece desde su casilla o vuelve a ella
        const abre = c.tipo === 'abrir';
        const k = abre ? t : 1 - t;
        const r = origen || { x: w * 0.4, y: h * 0.4, w: w * 0.2, h: h * 0.2 };
        const x = r.x * (1 - k), y = r.y * (1 - k);
        const nw = r.w + (w - r.w) * k, nh = r.h + (h - r.h) * k;
        entera(abre ? c.antes : c.despues, 0, 255);
        gr.FillSolidRect(0, 0, w, h, RGBA(255, 255, 255, Math.round(220 * k)));
        gr.DrawImage(abre ? c.despues : c.antes, x, y, nw, nh, 0, 0, w, h, 0, Math.round(255 * Math.min(1, k * 2)));
        gr.DrawRoundRect(x, y, nw - 1, nh - 1, 10, 10, 3, RGBA(52, 188, 238, Math.round(255 * (1 - k))));
    }
}

function on_mouse_lbtn_down(x, y) {
    ignorarSoltar = !!cambio;
    if (cambio || vista !== 'menu') return;
    menu.on_mouse_lbtn_down(x, y);
    if (vista !== 'menu') ignorarSoltar = true;   // el clic ya cambió de vista
}
function on_mouse_lbtn_up(x, y) {
    if (ignorarSoltar) { ignorarSoltar = false; return; }
    actual().on_mouse_lbtn_up(x, y);
}
function on_mouse_lbtn_dblclk(x, y) {
    ignorarSoltar = !!cambio || vista !== 'menu';
    if (!ignorarSoltar) menu.on_mouse_lbtn_dblclk(x, y);
}
function on_mouse_move(x, y) { if (vista === 'menu' && !cambio) menu.on_mouse_move(x, y); }
function on_mouse_leave() { if (vista === 'menu') menu.on_mouse_leave(); }
function on_mouse_rbtn_up(x, y) { if (vista === 'menu') return menu.on_mouse_rbtn_up(x, y); }
function on_mouse_wheel(delta) { if (!cambio) actual().on_mouse_wheel(delta); }
function on_key_down(tecla) { if (vista !== 'menu' && !cambio) actual().on_key_down(tecla); }

function cambioDeCanciones(p) { menu.cambioDeCanciones(p); discos.cambioDeCanciones(p); }
function on_playlist_items_added(p) { cambioDeCanciones(p); }
function on_playlist_items_removed(p) { cambioDeCanciones(p); }
function on_playlist_items_reordered(p) { discos.cambioDeCanciones(p); }
function on_playlist_switch() { discos.cambioDeLista(); }
function on_metadb_changed(cambiadas, porHook) { discos.cambioDeDatos(cambiadas, porHook); }
function on_playback_new_track() { ondas.animar(); discos.nuevaPista(); canal.seguir(); window.Repaint(); }
function on_playback_pause() { ondas.animar(); discos.animar(); window.Repaint(); }
function on_playback_stop() { ondas.animar(); discos.animar(); window.Repaint(); }

on_size();
discos.animar();
ondas.animar();