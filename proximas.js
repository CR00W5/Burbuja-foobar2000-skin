// window.DefineScript('Wii Up Next', {author: 'Wii style'});
// HOW TO CUSTOMIZE
// - On-screen text: 'Now Playing', 'Up Next', 'Nothing playing' and 'Nothing up next' in on_paint();
//   the shuffle and repeat notices in cargar().
// - SORTEADAS: how many shuffled songs are picked in advance. MAXIMO: limit for the in-order list.
// - Song info format: tf (foobar2000 title formatting).
// - Variable and function names are in Spanish; renaming them is not needed to change any text.
include('docs/Flags.js');
include('docs/Helpers.js');

// Wii font (install WiiRodin.ttf); falls back to Segoe UI if it is missing
const FUENTE = utils.CheckFont('Wii Rodin') ? 'Wii Rodin' : 'Segoe UI';

const AZUL = RGB(52, 188, 238), AZUL_OSCURO = RGB(0, 135, 195);
const TEXTO = RGB(55, 58, 64), GRIS = RGB(125, 132, 142);
const MARGEN = 4;            // blue edge on the left side
const FILA = 50;             // height of each song card
const MAXIMO = 100;          // maximum number of upcoming songs listed
const tf = fb.TitleFormat('%title%^^[%artist%]^^[%album artist%]|[%album%]');

let ww = 0, wh = 0, scroll = 0, hover = -1;
let actual = null, proximas = [], aviso = '';
let portadas = new Map(), cola = [], carga = null;
let fTexto, fNegrita, fChico;

// ---------- Data ----------
function cancion(h, lista, pos, enCola) {
    const d = tf.EvalWithMetadb(h).split('^^');
    return { h: h, titulo: d[0], artista: d[1], clave: d[2], lista: lista, pos: pos, enCola: enCola };
}

// ---------- Shuffle ----------
// the panel picks songs in advance and puts the next one in the foobar2000 queue
const SORTEADAS = 15;
let plan = [];               // songs that will play next
let planLista = -1;
const id = h => h ? h.Path + '|' + h.SubSong : '';
let puesta = window.GetProperty('Puesta en cola', '');     // the queue item added by this panel
const marcar = v => { puesta = v; window.SetProperty('Puesta en cola', v); };
const esAzar = () => plman.PlaybackOrder === 3 || plman.PlaybackOrder === 4;
const dondeEnCola = () => puesta ? plman.GetPlaybackQueueContents().findIndex(q => id(q.Handle) === puesta) : -1;

function quitarPuesta() {
    const i = dondeEnCola();
    marcar('');
    if (i >= 0) plman.RemoveItemFromPlaybackQueue(i);
}

function sortear() {
    const donde = plman.GetPlayingItemLocation();
    if (!esAzar()) {
        plan = [];
        quitarPuesta();
        return;
    }
    if (!fb.IsPlaying || !donde.IsValid) return;
    const p = donde.PlaylistIndex, items = plman.GetPlaylistItems(p), ahora = id(fb.GetNowPlaying());
    if (p !== planLista) {
        quitarPuesta();
        plan = [];
        planLista = p;
    }
    // drop the one already playing
    const ya = plan.findIndex(x => id(x.h) === ahora);
    if (ya >= 0) plan.splice(0, ya + 1);
    if (ahora === puesta) marcar('');

    const usadas = new Set(plan.map(x => x.pos).concat(donde.PlaylistItemIndex));
    const meta = Math.min(SORTEADAS, items.Count - 1);
    while (plan.length < meta) {
        const i = Math.floor(Math.random() * items.Count);
        if (usadas.has(i)) continue;
        usadas.add(i);
        plan.push({ h: items[i], pos: i });
    }

    // anything you queue yourself goes first
    const tuyas = plman.GetPlaybackQueueContents().some(q => id(q.Handle) !== puesta);
    if (tuyas) quitarPuesta();
    else if (dondeEnCola() < 0 && plan.length) {
        marcar(id(plan[0].h));
        plman.AddPlaylistItemToPlaybackQueue(p, plan[0].pos);
    }
}

// if the playlist changes, pick again
function reiniciar() {
    quitarPuesta();
    plan = [];
    cargar();
}

// the playback queue first, then what follows in the playlist
function cargar() {
    proximas = [];
    aviso = '';
    actual = null;
    const pista = fb.IsPlaying ? fb.GetNowPlaying() : null;
    if (pista) actual = cancion(pista, -1, -1, false);

    sortear();
    plman.GetPlaybackQueueContents().filter(q => id(q.Handle) !== puesta).forEach(q => {
        proximas.push(cancion(q.Handle, q.PlaylistIndex, q.PlaylistItemIndex, true));
    });

    const donde = plman.GetPlayingItemLocation();
    if (pista && donde.IsValid) {
        const p = donde.PlaylistIndex, orden = plman.PlaybackOrder;
        if (esAzar()) plan.forEach(x => proximas.push(cancion(x.h, p, x.pos, false)));
        else if (orden >= 5) aviso = "Up next is unknown in album/folder shuffle";
        else if (orden === 2) aviso = 'Repeating this song';
        else {
            const items = plman.GetPlaylistItems(p), n = items.Count;
            for (let k = 1; k < n && proximas.length < MAXIMO; k++) {
                let i = donde.PlaylistItemIndex + k;
                if (i >= n) {
                    if (orden !== 1) break;      // not repeating: the list ends here
                    i -= n;
                }
                proximas.push(cancion(items[i], p, i, false));
            }
        }
    }
    scroll = limitar(scroll);
    window.Repaint();
}

// ---------- Cover art (loaded one at a time) ----------
function portada(s) {
    if (portadas.has(s.clave)) return portadas.get(s.clave);
    if (!cola.some(c => c.clave === s.clave)) cola.push(s);
    if (!carga) carga = window.SetInterval(cargarPortada, 20);
    return null;
}
function cargarPortada() {
    const s = cola.shift();
    if (!s) {
        window.ClearInterval(carga);
        carga = null;
        return;
    }
    const arte = utils.GetAlbumArtV2(s.h, 0);
    let img = null;
    if (arte) {
        const d = FILA - 14, k = Math.max(d / arte.Width, d / arte.Height);
        img = gdi.CreateImage(d, d);
        const g = img.GetGraphics();
        g.SetInterpolationMode(7);
        g.DrawImage(arte, 0, 0, d, d, (arte.Width - d / k) / 2, (arte.Height - d / k) / 2, d / k, d / k);
        img.ReleaseGraphics(g);
    }
    if (portadas.size > 100) portadas.clear();
    portadas.set(s.clave, { img: img });
    window.Repaint();
}

// ---------- Sizing ----------
const ARRIBA = () => 34 + FILA + 30;            // where the list starts
const caben = () => Math.max(1, Math.floor((wh - ARRIBA() - 4) / FILA));
const limitar = v => Math.max(0, Math.min(Math.max(0, proximas.length - caben()), v));

function on_size() {
    ww = window.Width;
    wh = window.Height;
    if (ww <= 0 || wh <= 0) return;
    fTexto = gdi.Font(FUENTE, 11, 0);
    fNegrita = gdi.Font(FUENTE, 13, 1);
    fChico = gdi.Font(FUENTE, 14, 0);
    scroll = limitar(scroll);
}

// ---------- Drawing ----------
function texto(gr, t, f, color, x, y, w, h) {
    if (w > 4) gr.GdiDrawText(t, f, color, x, y, w, h,
        DT_LEFT | DT_VCENTER | DT_SINGLELINE | DT_END_ELLIPSIS | DT_NOPREFIX);
}

function tarjeta(gr, s, y, sonando, encima) {
    const x = MARGEN + 6, w = ww - MARGEN - 12, h = FILA - 5;
    if (w < 40) return;
    gr.FillRoundRect(x, y + 2, w, h, 8, 8, RGBA(30, 50, 70, 30));
    gr.FillRoundRect(x, y, w, h, 8, 8, sonando || encima ? RGB(214, 241, 253) : RGB(255, 255, 255));
    gr.DrawRoundRect(x, y, w, h, 8, 8, sonando ? 3 : 2, sonando || encima ? AZUL : RGB(160, 212, 236));

    let tx = x + 8;
    if (ww >= 130) {                  // show cover art only if there is room
        const d = FILA - 14, iy = y + Math.floor((h - d) / 2), p = portada(s);
        if (p && p.img) gr.DrawImage(p.img, x + 5, iy, d, d, 0, 0, d, d);
        else gr.FillSolidRect(x + 5, iy, d, d, RGB(222, 226, 231));
        tx = x + d + 12;
    }
    const tw = x + w - tx - 6, mitad = Math.floor(h / 2);
    texto(gr, s.titulo, fNegrita, sonando ? AZUL_OSCURO : TEXTO, tx, y + 3, tw, mitad - 2);
    texto(gr, s.artista, fTexto, GRIS, tx, y + mitad, tw, mitad - 3);
    if (s.enCola) gr.FillEllipse(x + w - 10, y + 4, 7, 7, RGB(245, 150, 30));   // queued by you
}

function on_paint(gr) {
    if (ww <= 0 || wh <= 0) return;
    gr.FillSolidRect(0, 0, ww, wh, RGB(242, 243, 244));
    for (let y = 0; y < wh; y += 5) gr.FillSolidRect(0, y, ww, 2, RGB(234, 236, 238));
    gr.FillSolidRect(MARGEN, 0, 1, wh, RGB(255, 255, 255));
    gr.FillSolidRect(0, 0, MARGEN, wh, AZUL);
    gr.SetSmoothingMode(4);
    gr.SetInterpolationMode(7);

    texto(gr, 'Now Playing', fChico, TEXTO, MARGEN + 8, 6, ww - 20, 24);
    if (actual) tarjeta(gr, actual, 34, true, false);
    else texto(gr, 'Nothing playing', fTexto, GRIS, MARGEN + 10, 34, ww - 20, FILA);

    const y0 = ARRIBA();
    texto(gr, 'Up Next', fChico, TEXTO, MARGEN + 8, y0 - 26, ww - 20, 22);
    for (let k = 0; k < caben() && scroll + k < proximas.length; k++) {
        const i = scroll + k;
        tarjeta(gr, proximas[i], y0 + k * FILA, false, i === hover);
    }
    if (!proximas.length && actual) {
        gr.GdiDrawText(aviso || 'Nothing up next', fTexto, GRIS, MARGEN + 8, y0, ww - 20, FILA,
            DT_CENTER | DT_WORDBREAK | DT_NOPREFIX);
    }
    gr.SetSmoothingMode(0);
}

// ---------- Mouse ----------
function indiceEn(x, y) {
    const k = Math.floor((y - ARRIBA()) / FILA);
    if (x < MARGEN + 6 || x > ww - 6 || k < 0 || k >= caben()) return -1;
    return scroll + k < proximas.length ? scroll + k : -1;
}
function on_mouse_move(x, y) {
    const i = indiceEn(x, y);
    if (i !== hover) { hover = i; window.Repaint(); }
}
function on_mouse_leave() { hover = -1; window.Repaint(); }
function on_mouse_wheel(delta) { scroll = limitar(scroll - delta); window.Repaint(); }

// double-click: play that song
function on_mouse_lbtn_dblclk(x, y) {
    const s = proximas[indiceEn(x, y)];
    if (!s || s.lista < 0 || s.pos < 0) return;
    if (!s.enCola) {                       // so the pre-picked song does not stay queued
        quitarPuesta();
        const k = plan.findIndex(x => x.pos === s.pos);
        if (k >= 0) plan.splice(0, k + 1);
    }
    plman.ExecutePlaylistDefaultAction(s.lista, s.pos);
}

// ---------- Events ----------
function on_playback_new_track() { scroll = 0; cargar(); }
function on_playback_stop(razon) { if (razon !== 2) { quitarPuesta(); cargar(); } }
function on_playback_queue_changed() { cargar(); }
function on_playback_order_changed() { cargar(); }
function on_playlists_changed() { reiniciar(); }
function on_playlist_items_added(p) { if (p === planLista) reiniciar(); else cargar(); }
function on_playlist_items_removed(p) { if (p === planLista) reiniciar(); else cargar(); }
function on_playlist_items_reordered(p) { if (p === planLista) reiniciar(); else cargar(); }
function on_metadb_changed(lista, porHook) { if (!porHook) cargar(); }

on_size();
cargar();