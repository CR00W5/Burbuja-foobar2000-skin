// window.DefineScript('Lista Wii', {author: 'estilo Wii'});
// CÓMO PERSONALIZARLO
// - Textos: AYUDA (descripciones emergentes), COLS (botones para ordenar), menuListas()
//   (menú de clic derecho), accion() (cuadros de diálogo) y on_paint() (etiquetas).
// - En COLS, 'nombre' es la etiqueta y 'orden' es el patrón con el que se ordena.
// - Colores: AZUL, AZUL_OSCURO, TEXTO y GRIS. Algunos tonos están en las funciones de dibujo.
include('docs/Flags.js');
include('docs/Helpers.js');

// Fuente de la Wii (instala WiiRodin.ttf); si no está, se usa Segoe UI
const FUENTE = utils.CheckFont('Wii Rodin') ? 'Wii Rodin' : 'Segoe UI';

let ww = 0, wh = 0;
let items = null, total = 0, duracion = 0;
let scroll = 0;              // primera tarjeta visible
let cache = new Map();       // fila -> textos
let pestanas = [], ordenes = [];
let hover = -1, ancla = 0;
let arrastrando = false, agarre = 0;
let orden = { col: -1, dir: 1 };
let fTexto, fNegrita, fTitulo, fChico;
let botones = [], hoverBtn = null;
let portadas = new Map(), cola = [], carga = null;
const BOTONES = ['nueva', 'renombrar', 'duplicar', 'borrar', 'mas'];
const AYUDA = { nueva: 'Nueva lista', renombrar: 'Cambiar nombre', duplicar: 'Duplicar lista',
                borrar: 'Borrar lista', mas: 'Más opciones' };
const PASO_BTN = 34;
const anchoBarra = () => BOTONES.length * PASO_BTN + 8;
let tip = null;

const AZUL = RGB(52, 188, 238);
const AZUL_OSCURO = RGB(0, 135, 195);
const TEXTO = RGB(55, 58, 64);
const GRIS = RGB(135, 142, 150);
const tfFila = fb.TitleFormat('%title%^^[%artist%]^^[%album%]^^[%length%]^^[%album artist%]|[%album%]');
const COLS = [
    { nombre: 'Número',  orden: '%tracknumber%' },
    { nombre: 'Título',  orden: '%title%' },
    { nombre: 'Artista',      orden: '%artist% | %album% | %discnumber% | %tracknumber%' },
    { nombre: 'Álbum',   orden: '%album% | %discnumber% | %tracknumber%' }
];

// medidas del panel (se calculan en on_size)
let M = { topH: 40, titH: 0, botH: 0, lado: 0, fila: 58, lx: 8, ly: 40, lw: 100, lh: 100 };

const pl = () => plman.ActivePlaylist;
const visibles = () => Math.max(1, Math.floor((M.lh - 8) / M.fila));
const limitar = v => Math.max(0, Math.min(Math.max(0, total - visibles()), v));

// ---------- Datos ----------
function cargar() {
    cache.clear();
    cola = [];
    items = pl() >= 0 ? plman.GetPlaylistItems(pl()) : null;
    total = items ? items.Count : 0;
    duracion = total && items.CalcTotalDuration ? items.CalcTotalDuration() : 0;
    scroll = limitar(scroll);
}

function fila(i) {
    if (!cache.has(i)) cache.set(i, tfFila.EvalWithMetadb(items[i]).split('^^'));
    return cache.get(i);
}

function filaSonando() {
    if (!fb.IsPlaying) return -1;
    const l = plman.GetPlayingItemLocation();
    return l.IsValid && l.PlaylistIndex === pl() ? l.PlaylistItemIndex : -1;
}

function mostrar(i) {
    if (i < scroll) scroll = i;
    else if (i >= scroll + visibles()) scroll = i - visibles() + 1;
    scroll = limitar(scroll);
}

// ---------- Tamaño ----------
function on_size() {
    ww = window.Width;
    wh = window.Height;
    if (ww <= 0 || wh <= 0) return;
    fTexto = gdi.Font(FUENTE, 13, 0);
    fNegrita = gdi.Font(FUENTE, 15, 0);
    fTitulo = gdi.Font(FUENTE, 20, 0);
    fChico = gdi.Font(FUENTE, 11, 0);

    M.topH = 42;
    M.titH = wh >= 300 ? 32 : 0;
    M.botH = wh >= 260 ? 46 : 0;
    M.lado = ww >= 560 ? 138 : 0;                 // columna izquierda de botones para ordenar (solo en paneles anchos)
    M.lx = 8 + M.lado;
    M.ly = M.topH + M.titH + (M.lado ? 0 : 32);
    M.lw = Math.max(80, ww - M.lx - 8);
    M.lh = Math.max(40, wh - M.ly - M.botH - 6);
    M.fila = M.lh >= 180 ? 58 : 46;
    portadas.clear();
    cola = [];
    scroll = limitar(scroll);
}

// ---------- Portadas (se cargan una a una) ----------
const miniAlto = () => M.fila - 14;
const miniAncho = () => Math.round(miniAlto() * 1.4);

function portada(i, clave) {
    if (portadas.has(clave)) return portadas.get(clave);
    if (!cola.some(c => c.clave === clave)) cola.push({ i: i, clave: clave });
    if (!carga) carga = window.SetInterval(cargarPortada, 20);
    return null;
}

function cargarPortada() {
    const c = cola.shift();
    if (!c || !items || c.i >= total) {
        window.ClearInterval(carga);
        carga = null;
        cola = [];
        return;
    }
    const arte = utils.GetAlbumArtV2(items[c.i], 0);
    const w = miniAncho(), h = miniAlto();
    let img = null;
    if (arte) {
        img = gdi.CreateImage(w, h);
        const g = img.GetGraphics();
        g.SetInterpolationMode(7);
        const k = Math.max(w / arte.Width, h / arte.Height);
        g.DrawImage(arte, 0, 0, w, h, (arte.Width - w / k) / 2, (arte.Height - h / k) / 2, w / k, h / k);
        img.ReleaseGraphics(g);
    }
    if (portadas.size > 100) portadas.clear();
    portadas.set(c.clave, { img: img });
    window.Repaint();
}

// ---------- Dibujo ----------
function texto(gr, t, fuente, color, x, y, w, h, centrado) {
    if (w > 4) gr.GdiDrawText(t, fuente, color, x, y, w, h,
        (centrado ? DT_CENTER : DT_LEFT) | DT_VCENTER | DT_SINGLELINE | DT_END_ELLIPSIS | DT_NOPREFIX);
}

// rectángulo redondeado, como las tarjetas del Canal Tienda Wii
function caja(gr, x, y, w, h, relleno, borde, grosor) {
    if (w < 14 || h < 14) return;
    gr.FillRoundRect(x, y, w, h, 6, 6, relleno);
    if (borde !== undefined) gr.DrawRoundRect(x, y, w, h, 6, 6, grosor || 2, borde);
}

function boton(gr, x, y, w, h, encima) {
    caja(gr, x + 1, y + 2, w, h, RGBA(30, 50, 70, 30));
    caja(gr, x, y, w, h, encima ? RGB(212, 241, 253) : RGB(255, 255, 255), RGB(120, 204, 236), 2);
    gr.FillSolidRect(x + 4, y + Math.floor(h * 0.55), w - 8, Math.floor(h * 0.45) - 3,
        RGBA(150, 205, 235, 35));
}

function puntos(gr, x1, x2, y) {
    for (let x = x1; x < x2; x += 7) gr.FillEllipse(x, y, 3, 3, RGB(165, 170, 178));
}

function triangulo(gr, cx, cy, r, arriba, color) {
    const d = arriba ? -1 : 1;
    gr.FillPolygon(color, 0, [cx, cy + r * d, cx - r, cy - r * 0.7 * d, cx + r, cy - r * 0.7 * d]);
}

const dentro = (z, x, y) => !!z && x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h;

function barraScroll() {
    const x = M.lx + M.lw - 34, w = 28, b = Math.min(34, Math.floor(M.lh / 3));
    const arriba = { x: x, y: M.ly + 5, w: w, h: b };
    const abajo = { x: x, y: M.ly + M.lh - b - 5, w: w, h: b };
    const y = arriba.y + b + 3, h = Math.max(0, abajo.y - 3 - y), v = visibles();
    const alto = total > v ? Math.min(h, Math.max(18, Math.floor(h * v / total))) : h;
    const pos = total > v ? y + Math.round((h - alto) * scroll / (total - v)) : y;
    return { x: x, w: w, y: y, h: h, alto: alto, pos: pos, arriba: arriba, abajo: abajo };
}

function zonaIr() { return M.botH ? { x: 8, y: wh - M.botH + 9, w: Math.min(180, ww * 0.3), h: M.botH - 15 } : null; }

function dibujarTarjeta(gr, i, y, sonando) {
    const sel = plman.IsPlaylistItemSelected(pl(), i), encima = i === hover;
    const x = M.lx + 8, w = M.lw - 50, h = M.fila - 4;
    caja(gr, x, y, w, h, sel ? RGB(188, 232, 251) : encima ? RGB(226, 245, 253) : RGB(255, 255, 255),
        sel || encima ? AZUL : RGB(150, 210, 235), sel ? 3 : 2);
    gr.FillSolidRect(x + 4, y + Math.floor(h / 2) + 2, w - 8, Math.floor(h / 2) - 5,
        RGBA(150, 205, 235, sel ? 55 : 28));

    if (!cache.has(i)) cache.set(i, tfFila.EvalWithMetadb(items[i]).split('^^'));
    const d = cache.get(i);

    const mw = miniAncho(), mh = miniAlto(), ix = x + 7, iy = y + Math.floor((h - mh) / 2);
    const p = portada(i, d[4]);
    if (p && p.img) gr.DrawImage(p.img, ix, iy, mw, mh, 0, 0, mw, mh);
    else {
        gr.FillSolidRect(ix, iy, mw, mh, RGB(222, 226, 231));
        texto(gr, '\u266a', fTitulo, GRIS, ix, iy, mw, mh, true);
    }
    gr.DrawRect(ix, iy, mw, mh, 1, RGB(130, 138, 146));

    const tx = ix + mw + 10, tw = x + w - tx - 8, mitad = Math.floor(h / 2);
    texto(gr, d[0], fNegrita, i === sonando ? AZUL_OSCURO : TEXTO, tx, y + 2, tw, mitad - 1);
    gr.FillSolidRect(tx, y + mitad + 1, tw, 1, RGB(130, 200, 232));
    const dur = 54;
    texto(gr, [d[1], d[2]].filter(v => v).join('  \u00b7  '), fTexto, TEXTO, tx, y + mitad + 2, tw - dur, mitad - 4);
    texto(gr, d[3], fTexto, TEXTO, x + w - dur - 6, y + mitad + 2, dur, mitad - 4, true);

    if (i === sonando) {      // etiqueta sobre la portada
        gr.FillRoundRect(x - 3, y - 1, 58, 15, 3, 3, RGB(245, 150, 30));
        texto(gr, fb.IsPaused ? 'PAUSA' : 'SONANDO', fChico, RGB(255, 255, 255), x - 3, y - 1, 58, 15, true);
    }
}

function on_paint(gr) {
    if (ww <= 0 || wh <= 0) return;

    // fondo a rayas
    gr.FillSolidRect(0, 0, ww, wh, RGB(242, 243, 244));
    for (let y = 0; y < wh; y += 6) gr.FillSolidRect(0, y, ww, 2, RGB(231, 233, 235));
    gr.SetSmoothingMode(4);

    // ----- pestañas de listas -----
    pestanas = [];
    const n = plman.PlaylistCount;
    const anchos = [];
    for (let i = 0; i < n; i++) {
        anchos.push(Math.min(210, gr.CalcTextWidth(plman.GetPlaylistName(i), fNegrita) + 26));
    }
    // si no caben todas, empieza más adelante para que se vea la activa
    let primera = 0, suma = anchos.slice(0, pl() + 1).reduce((a, b) => a + b + 6, 8);
    const libre = ww - anchoBarra();
    while (suma > libre && primera < pl()) suma -= anchos[primera++] + 6;

    let x = 8;
    for (let i = primera; i < n && libre - x > 30; i++) {
        const w = Math.min(anchos[i], libre - x), activa = i === pl();
        boton(gr, x, 7, w, 28, activa);
        if (activa) gr.DrawRoundRect(x, 7, w, 28, 6, 6, 3, AZUL);
        texto(gr, plman.GetPlaylistName(i), activa ? fNegrita : fTexto,
            activa ? AZUL_OSCURO : GRIS, x + 6, 7, w - 12, 28, true);
        pestanas.push({ i: i, x: x, w: w });
        x += w + 6;
    }

    // ----- botones redondos -----
    botones = BOTONES.map((id, k) => ({ id: id, x: ww - anchoBarra() + k * PASO_BTN + 4, y: 6, d: 30 }));
    botones.forEach(b => dibujarBoton(gr, b));

    // ----- nombre de la lista -----
    if (M.titH && pl() >= 0) {
        const nombre = plman.GetPlaylistName(pl());
        const nw = Math.min(ww * 0.6, gr.CalcTextWidth(nombre, fTitulo) + 8);
        const cuenta = '(' + total + (total === 1 ? ' canción)' : ' canciones)');
        const cw = gr.CalcTextWidth(cuenta, fTexto) + 8;
        texto(gr, nombre, fTitulo, TEXTO, 10, M.topH, nw, M.titH - 4);
        texto(gr, cuenta, fTexto, TEXTO, 18 + nw, M.topH + 2, cw, M.titH - 4);
        puntos(gr, 10, ww - 10, M.topH + M.titH - 5);
    }

    // ----- botones para ordenar, con luz verde -----
    ordenes = COLS.map((c, k) => {
        if (M.lado) {
            const h = Math.max(20, Math.min(40, Math.floor((M.lh - 20) / 4) - 6));
            return { k: k, x: 8, y: M.ly + 20 + k * (h + 6), w: M.lado - 10, h: h };
        }
        const w = Math.floor((ww - 16 - 18) / 4);
        return { k: k, x: 8 + k * (w + 6), y: M.ly - 30, w: w, h: 24 };
    });
    if (M.lado) texto(gr, 'Ordenar por:', fNegrita, TEXTO, 10, M.ly, M.lado - 14, 16);
    ordenes.forEach(z => {
        const activo = orden.col === z.k;
        boton(gr, z.x, z.y, z.w, z.h, hoverBtn === 'orden' + z.k);
        const flecha = activo ? (orden.dir > 0 ? ' \u2191' : ' \u2193') : '';
        texto(gr, COLS[z.k].nombre + flecha, fTexto, TEXTO, z.x + 8, z.y, z.w - 28, z.h);
        const d = Math.min(12, z.h - 8), lx = z.x + z.w - d - 7, ly = z.y + (z.h - d) / 2;
        gr.FillEllipse(lx - 2, ly - 2, d + 4, d + 4, activo ? RGBA(80, 210, 60, 70) : RGBA(0, 0, 0, 20));
        gr.FillEllipse(lx, ly, d, d, activo ? RGB(55, 185, 40) : RGB(190, 196, 202));
        gr.FillEllipse(lx + 3, ly + 2, d * 0.4, d * 0.3, RGBA(255, 255, 255, 190));
    });

    // ----- marco de la lista -----
    gr.FillSolidRect(M.lx, M.ly, M.lw, M.lh, RGB(214, 241, 252));
    gr.DrawRect(M.lx, M.ly, M.lw, M.lh, 3, AZUL);
    const sonando = filaSonando();
    for (let k = 0; k < visibles() && scroll + k < total; k++) {
        dibujarTarjeta(gr, scroll + k, M.ly + 6 + k * M.fila, sonando);
    }
    if (!total) texto(gr, 'Lista vacía', fNegrita, GRIS, M.lx, M.ly, M.lw - 40, M.lh, true);

    // ----- barra de desplazamiento -----
    const s = barraScroll();
    if (s.h > 10) {
        caja(gr, s.x, s.y, s.w, s.h, RGB(208, 212, 217), RGB(150, 210, 235), 1);
        caja(gr, s.x, s.pos, s.w, s.alto, RGB(255, 255, 255), RGB(120, 204, 236), 2);
    }
    [[s.arriba, true], [s.abajo, false]].forEach(f => {
        const z = f[0];
        boton(gr, z.x, z.y, z.w, z.h, hoverBtn === (f[1] ? 'subir' : 'bajar'));
        triangulo(gr, z.x + z.w / 2, z.y + z.h / 2, Math.min(9, z.h * 0.35), f[1], AZUL);
    });

    // ----- barra inferior -----
    const ir = zonaIr();
    if (ir) {
        puntos(gr, 8, ww - 8, wh - M.botH + 1);
        boton(gr, ir.x, ir.y, ir.w, ir.h, hoverBtn === 'ir');
        texto(gr, 'Ir a la canción actual', fTexto, TEXTO, ir.x + 4, ir.y, ir.w - 8, ir.h, true);
        if (duracion) {
            texto(gr, utils.FormatDuration(duracion), fNegrita, AZUL_OSCURO, ww * 0.35, ir.y - 3, ww * 0.3, 18, true);
            texto(gr, 'Duración total', fChico, TEXTO, ww * 0.35, ir.y + 15, ww * 0.3, 15, true);
        }
    }
    gr.SetSmoothingMode(0);
}

// ---------- Botones ----------
function dibujarBoton(gr, b) {
    const activo = hoverBtn === b.id;
    const gris = b.id !== 'nueva' && b.id !== 'mas' && pl() < 0;
    gr.FillEllipse(b.x + 1, b.y + 2, b.d, b.d, RGB(95, 100, 108));          // canto oscuro
    gr.FillEllipse(b.x, b.y, b.d, b.d, RGB(248, 249, 250));                // filo claro
    gr.FillEllipse(b.x + 2, b.y + 2, b.d - 3, b.d - 3, activo ? RGB(206, 238, 252) : RGB(208, 212, 216));
    gr.FillEllipse(b.x + 5, b.y + 3, b.d - 11, b.d * 0.42, RGBA(255, 255, 255, 140));
    const c = gris ? RGB(172, 177, 182) : (activo ? RGB(0, 135, 195) : RGB(125, 130, 136));
    const cx = b.x + b.d / 2, cy = b.y + b.d / 2;
    const linea = (x1, y1, x2, y2, g) => gr.DrawLine(cx + x1, cy + y1, cx + x2, cy + y2, g || 2, c);

    if (b.id === 'nueva') {
        linea(-5, 0, 5, 0);
        linea(0, -5, 0, 5);
    } else if (b.id === 'renombrar') {          // lápiz
        linea(-3, 3, 5, -5, 4);
        gr.FillPolygon(c, 0, [cx - 6, cy + 6, cx - 5, cy + 2, cx - 2, cy + 5]);
    } else if (b.id === 'duplicar') {
        gr.DrawRect(cx - 6, cy - 6, 8, 8, 1.5, c);
        gr.DrawRect(cx - 2, cy - 2, 8, 8, 1.5, c);
    } else if (b.id === 'borrar') {             // papelera
        linea(-6, -4, 6, -4);
        linea(-2, -6, 2, -6);
        gr.DrawRect(cx - 4, cy - 2, 8, 8, 1.5, c);
    } else {
        [-6, 0, 6].forEach(dx => gr.FillEllipse(cx + dx - 2, cy - 2, 4, 4, c));
    }
}

function botonEn(x, y) {
    const b = botones.find(b => x >= b.x && x <= b.x + b.d && y >= b.y && y <= b.y + b.d);
    return b ? b.id : null;
}

// ---------- Acciones sobre las listas ----------
function pedirNombre(mensaje, actual) {
    try {
        const n = utils.InputBox(window.ID, mensaje, 'Lista Wii', actual, true).trim();
        return n || null;
    } catch (e) {
        return null;          // se canceló el cuadro de diálogo
    }
}

function accion(id, i, x, y) {
    const p = i === undefined ? pl() : i;
    if (id === 'nueva') {
        const n = pedirNombre('Nombre de la nueva lista:', 'Nueva lista');
        if (n) plman.ActivePlaylist = plman.CreatePlaylist(plman.PlaylistCount, n);
    } else if (id === 'mas') {
        menuListas(p, x, y);
        return;
    } else if (p < 0) {
        return;
    } else if (id === 'renombrar') {
        const n = pedirNombre('Nuevo nombre:', plman.GetPlaylistName(p));
        if (n) plman.RenamePlaylist(p, n);
    } else if (id === 'duplicar') {
        const n = pedirNombre('Nombre de la copia:', plman.GetPlaylistName(p) + ' (copia)');
        if (n) plman.ActivePlaylist = plman.DuplicatePlaylist(p, n);
    } else if (id === 'borrar') {
        // confirma con un menú para evitar borrados accidentales
        const m = window.CreatePopupMenu();
        m.AppendMenuItem(1, 1, '¿Borrar "' + plman.GetPlaylistName(p).replace(/&/g, '&&') + '"?');
        m.AppendMenuSeparator();
        m.AppendMenuItem(0, 2, 'Sí, borrar');
        m.AppendMenuItem(0, 3, 'Cancelar');
        if (m.TrackPopupMenu(x, y) === 2) plman.RemovePlaylistSwitch(p);
    }
    window.Repaint();
}

function menuListas(p, x, y) {
    const m = window.CreatePopupMenu();
    const hay = p >= 0;
    const si = c => (c ? 0 : 1);       // 1 = opción desactivada
    m.AppendMenuItem(0, 1, 'Nueva lista...');
    m.AppendMenuItem(si(hay), 2, 'Cambiar nombre...');
    m.AppendMenuItem(si(hay), 3, 'Duplicar...');
    m.AppendMenuItem(si(hay), 4, 'Borrar lista');
    m.AppendMenuSeparator();
    m.AppendMenuItem(si(p > 0), 5, 'Mover a la izquierda');
    m.AppendMenuItem(si(hay && p < plman.PlaylistCount - 1), 6, 'Mover a la derecha');
    m.AppendMenuItem(si(hay), 7, 'Vaciar lista');
    const id = m.TrackPopupMenu(x, y);
    const simples = { 1: 'nueva', 2: 'renombrar', 3: 'duplicar', 4: 'borrar' };
    if (simples[id]) return accion(simples[id], p, x, y);
    if (id === 5) plman.MovePlaylist(p, p - 1);
    if (id === 6) plman.MovePlaylist(p, p + 1);
    if (id === 7) {
        plman.UndoBackup(p);
        plman.ClearPlaylist(p);
    }
    recargar();
}

// ---------- Selección ----------
function seleccionar(i, mask) {
    const p = pl();
    if (mask & 0x0004) {                     // Mayús: seleccionar un rango
        const rango = [];
        for (let k = Math.min(ancla, i); k <= Math.max(ancla, i); k++) rango.push(k);
        plman.ClearPlaylistSelection(p);
        plman.SetPlaylistSelection(p, rango, true);
    } else if (mask & 0x0008) {              // Ctrl: añadir o quitar de la selección
        plman.SetPlaylistSelectionSingle(p, i, !plman.IsPlaylistItemSelected(p, i));
        ancla = i;
    } else {
        plman.ClearPlaylistSelection(p);
        plman.SetPlaylistSelectionSingle(p, i, true);
        ancla = i;
    }
    plman.SetPlaylistFocusItem(p, i);
    window.Repaint();
}

// tarjeta en la posición (x, y)
function filaEn(y, x) {
    if (y < M.ly + 6 || y >= M.ly + 6 + visibles() * M.fila) return -1;
    if (x !== undefined && (x < M.lx || x > M.lx + M.lw - 40)) return -1;
    const i = scroll + Math.floor((y - M.ly - 6) / M.fila);
    return i < total ? i : -1;
}

function desplazar(n) {
    scroll = limitar(scroll + n);
    window.Repaint();
}

function irASonando() {
    if (!fb.IsPlaying) return;
    const l = plman.GetPlayingItemLocation();
    if (!l.IsValid) return;
    if (l.PlaylistIndex !== pl()) {
        plman.ActivePlaylist = l.PlaylistIndex;
        cargar();
    }
    seleccionar(l.PlaylistItemIndex, 0);
    scroll = limitar(l.PlaylistItemIndex - Math.floor(visibles() / 2));
    window.Repaint();
}

function zonaEn(x, y) {
    const b = botonEn(x, y);
    if (b) return b;
    const s = barraScroll();
    if (dentro(s.arriba, x, y)) return 'subir';
    if (dentro(s.abajo, x, y)) return 'bajar';
    if (dentro(zonaIr(), x, y)) return 'ir';
    const o = ordenes.find(z => dentro(z, x, y));
    return o ? 'orden' + o.k : null;
}

// ---------- Ratón ----------
function on_mouse_lbtn_down(x, y, mask) {
    if (y < M.topH) {
        const b = botonEn(x, y);
        if (b) return accion(b, undefined, x, y);
        const t = pestanas.find(p => x >= p.x && x <= p.x + p.w);
        if (t) plman.ActivePlaylist = t.i;
        return;
    }
    const o = ordenes.find(z => dentro(z, x, y));
    if (o) {                                   // ordenar
        if (total) {
            orden.dir = orden.col === o.k ? -orden.dir : 1;
            orden.col = o.k;
            plman.UndoBackup(pl());
            plman.SortByFormatV2(pl(), COLS[o.k].orden, orden.dir);
            cargar();
            window.Repaint();
        }
        return;
    }
    if (dentro(zonaIr(), x, y)) return irASonando();
    const s = barraScroll();
    if (dentro(s.arriba, x, y)) return desplazar(-1);
    if (dentro(s.abajo, x, y)) return desplazar(1);
    if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) {
        arrastrando = true;
        agarre = (y >= s.pos && y <= s.pos + s.alto) ? y - s.pos : s.alto / 2;
        on_mouse_move(x, y);
        return;
    }
    const i = filaEn(y, x);
    if (i >= 0) seleccionar(i, mask);
}

function on_mouse_lbtn_dblclk(x, y, mask) {
    if (y < M.topH) {             // doble clic en una pestaña: cambiar su nombre
        if (botonEn(x, y)) return;
        const t = pestanas.find(p => x >= p.x && x <= p.x + p.w);
        if (t) accion('renombrar', t.i, x, y);
        return;
    }
    const i = filaEn(y, x);
    if (i >= 0) plman.ExecutePlaylistDefaultAction(pl(), i);
    else on_mouse_lbtn_down(x, y, mask);
}

function on_mouse_lbtn_up() { arrastrando = false; }

function on_mouse_move(x, y) {
    if (arrastrando) {
        const s = barraScroll();
        if (s.h > s.alto) scroll = limitar(Math.round((y - agarre - s.y) / (s.h - s.alto) * (total - visibles())));
        window.Repaint();
        return;
    }
    const i = filaEn(y, x), z = zonaEn(x, y);
    if (z !== hoverBtn) {
        hoverBtn = z;
        if (!tip) tip = window.CreateTooltip();
        if (AYUDA[z]) { tip.Text = AYUDA[z]; tip.Activate(); }
        else tip.Deactivate();
        window.Repaint();
    }
    if (i !== hover) { hover = i; window.Repaint(); }
}

function on_mouse_leave() {
    hover = -1; hoverBtn = null;
    if (tip) tip.Deactivate();
    window.Repaint();
}

function on_mouse_wheel(delta) { desplazar(-delta); }

// clic derecho: menú habitual de foobar2000
function on_mouse_rbtn_up(x, y) {
    if (y < M.topH) {            // clic derecho en las pestañas
        const t = pestanas.find(p => x >= p.x && x <= p.x + p.w);
        menuListas(t ? t.i : pl(), x, y);
        return true;
    }
    const i = filaEn(y, x);
    if (i >= 0) {
        if (!plman.IsPlaylistItemSelected(pl(), i)) seleccionar(i, 0);
        const menu = window.CreatePopupMenu();
        const contexto = fb.CreateContextMenuManager();
        contexto.InitContext(plman.GetPlaylistSelectedItems(pl()));
        contexto.BuildMenu(menu, 1, -1);
        const id = menu.TrackPopupMenu(x, y);
        if (id > 0) contexto.ExecuteByID(id - 1);
    }
    return true;
}

// ---------- Teclado (activa 'Grab focus' en el panel) ----------
function on_key_down(tecla) {
    if (tecla === 113) return accion('renombrar', undefined, 20, M.topH);   // F2: cambiar nombre
    if (!total) return;
    if (tecla === 46) {                        // Supr: quitar las canciones seleccionadas
        plman.UndoBackup(pl());
        plman.RemovePlaylistSelection(pl(), false);
        return;
    }
    let i = Math.max(0, plman.GetPlaylistFocusItemIndex(pl()));
    if (tecla === 13) return plman.ExecutePlaylistDefaultAction(pl(), i);
    const saltos = { 38: -1, 40: 1, 33: -visibles(), 34: visibles(), 36: -total, 35: total };
    if (!(tecla in saltos)) return;
    i = Math.max(0, Math.min(total - 1, i + saltos[tecla]));
    seleccionar(i, 0);
    mostrar(i);
    window.Repaint();
}

// ---------- Eventos ----------
function recargar() { cargar(); window.Repaint(); }

function on_playlist_switch() { cola = []; scroll = 0; hover = -1; ancla = 0; orden.col = -1; recargar(); }
function on_playlists_changed() { recargar(); }
function on_playlist_items_added(p) { if (p === pl()) recargar(); }
function on_playlist_items_removed(p) { if (p === pl()) recargar(); }
function on_playlist_items_reordered(p) { if (p === pl()) recargar(); }
function on_playlist_items_selection_change() { window.Repaint(); }
function on_metadb_changed() { recargar(); }
function on_playback_pause() { window.Repaint(); }
function on_playback_new_track() { const i = filaSonando(); if (i >= 0) mostrar(i); window.Repaint(); }
function on_playback_stop() { window.Repaint(); }

on_size();
cargar();
