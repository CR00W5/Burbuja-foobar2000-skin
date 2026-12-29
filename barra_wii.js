// window.DefineScript('Barra Wii', {author: 'basado en Volbar de T.P Wang'});
// CÓMO PERSONALIZARLO
// - Textos: el único visible es 'Nada en reproducción', en cargarCancion().
// - Datos de la canción: tfTitulo y tfArtista (formato de títulos de foobar2000).
// - Colores: el objeto C. Algunos tonos están en las funciones de dibujo.
// - Tamaños: on_size(). Los botones - y + solo aparecen con 520 px de ancho o más.
include('docs/Flags.js');
include('docs/Helpers.js');

// ---------- Colores estilo Wii (cambia los valores RGB para cambiar el tema) ----------
const C = {
    fondo:     RGB(230, 230, 231),
    raya:      RGB(244, 244, 245),
    borde:     RGB(142, 146, 150),
    caraOsc:   [198, 202, 206],
    caraClara: [238, 240, 242],
    icono:     RGB(128, 133, 138),
    azul:      RGB(52, 188, 238),
    azulClaro: RGB(150, 222, 250),
    texto:     RGB(110, 114, 120)
};

// Fuente de la Wii (instala WiiRodin.ttf); si no está, se usa Segoe UI
const FUENTE = utils.CheckFont('Wii Rodin') ? 'Wii Rodin' : 'Segoe UI';

let ww = 0, wh = 0;
let g_font = gdi.Font('Segoe UI', 12, 0);
let botones = [];
let slider = { x: 0, y: 0, w: 0, h: 0, knob: 0 };
let hover = null;       // botón bajo el puntero
let pulsado = null;     // botón que se mantiene presionado
let arrastrando = false;
let seek = { x: 0, y: 0, w: 0, h: 0, knob: 0, tw: 0 };
let buscando = false;   // true mientras se arrastra la barra de avance
let seekPos = 0;
let info = null;        // zona de portada y título (a la izquierda)
let portada = null;
let titulo = '', artista = '';
let g_bold = gdi.Font('Segoe UI', 13, 1);
const tfTitulo = fb.TitleFormat('%title%');
const tfArtista = fb.TitleFormat('[%artist%]');

// órdenes de foobar2000: 0 normal, 1 repetir lista, 2 repetir canción, 3 a 6 aleatorios
const esAleatorio = () => plman.PlaybackOrder >= 3;

function cargarCancion() {
    const m = fb.IsPlaying ? fb.GetNowPlaying() : null;
    titulo = m ? tfTitulo.Eval() : 'Nada en reproducción';
    artista = m ? tfArtista.Eval() : '';
    portada = null;
}

// ---------- Distribución (tamaños y posiciones) ----------
function on_size() {
    ww = window.Width;
    wh = window.Height;
    if (ww <= 0 || wh <= 0) return;

    const dosFilas = wh >= 56;   // panel alto: botones arriba y barra de avance abajo
    const d = Math.max(16, Math.floor(Math.min((dosFilas ? wh * 0.6 : wh - 6) / 1.2, ww / 18, 42)));
    const dPlay = Math.floor(d * 1.2);
    const dModo = Math.max(14, Math.floor(d * 0.85));
    const gap = Math.max(4, Math.floor(d * 0.25));
    const knob = Math.max(14, Math.floor(d * 0.62));
    const h = Math.max(6, Math.floor(d * 0.24));
    const tam = Math.max(10, Math.min(13, Math.floor(wh * (dosFilas ? 0.17 : 0.36))));
    g_font = gdi.Font(FUENTE, tam, 0);
    g_bold = gdi.Font(FUENTE, tam + 1, 1);
    const tw = tam * 4;          // ancho reservado para cada indicador de tiempo

    botones = [];
    const agregar = (id, x, size, cy) => {
        botones.push({ id: id, x: Math.floor(x), y: Math.floor(cy - size / 2), d: size });
    };

    // --- volumen (derecha): bocina, -, barra, + ---
    const volW = Math.floor(Math.max(40, Math.min(110, ww * 0.11)));
    const conMasMenos = ww >= 520;
    const extra = conMasMenos ? (dModo + gap) * 2 : 0;
    const finVol = gap * 4 + dModo + knob + volW + extra;
    const xMute = ww - finVol + gap;
    agregar('mute', xMute, dModo, wh / 2);
    let xVol = xMute + dModo + gap;
    if (conMasMenos) {
        agregar('menos', xVol, dModo, wh / 2);
        xVol += dModo + gap;
    }
    slider = {
        x: Math.floor(xVol + knob / 2),
        y: Math.floor(wh / 2 - h / 2),
        w: volW, h: h, knob: knob
    };
    if (conMasMenos) agregar('mas', slider.x + volW + knob / 2 + gap, dModo, wh / 2);

    // --- controles de reproducción (centro) ---
    const anchoBtns = dModo * 2 + d * 2 + dPlay + gap * 4;
    const cyBtn = dosFilas ? wh * 0.35 : wh / 2;
    const cySeek = dosFilas ? wh * 0.81 : wh / 2;
    let seekX, seekW, xBtn;
    info = null;

    if (dosFilas) {
        // los paneles anchos pueden mostrar la canción a la izquierda
        const hayInfo = false;   // cambia false por ww >= 700 para mostrarla (solo se dibuja un recuadro: no se carga la portada)
        const lado = hayInfo ? Math.floor(Math.max(finVol, Math.min(ww * 0.25, 320))) : gap;
        const derecha = hayInfo ? lado : finVol;
        const total = Math.floor(Math.min(Math.max(anchoBtns, ww - lado - derecha), 620));
        const x0 = Math.max(lado, Math.min(ww - derecha - total, Math.floor((ww - total) / 2)));
        if (hayInfo) {
            const img = Math.floor(Math.min(wh - 14, 64));
            info = { x: gap * 2, y: Math.floor((wh - img) / 2), img: img, w: x0 - gap * 4 };
        }
        xBtn = x0 + (total - anchoBtns) / 2;
        seekX = x0 + tw;
        seekW = total - tw * 2;
    } else {
        // una sola fila: primero los botones y luego la barra de avance
        xBtn = gap;
        seekX = xBtn + anchoBtns + gap + tw;
        seekW = ww - finVol - seekX - tw;
    }

    let x = xBtn;
    [['shuffle', dModo], ['prev', d], ['play', dPlay], ['next', d], ['repeat', dModo]].forEach(([id, size]) => {
        agregar(id, x, size, cyBtn);
        x += size + gap;
    });

    seek = {
        x: Math.floor(seekX), y: Math.floor(cySeek - h / 2),
        w: Math.max(20, Math.floor(seekW)), h: h, knob: knob, tw: tw
    };
}

// ---------- Dibujo ----------
function mezcla(a, b, t) {
    return RGB(
        Math.round(a[0] + (b[0] - a[0]) * t),
        Math.round(a[1] + (b[1] - a[1]) * t),
        Math.round(a[2] + (b[2] - a[2]) * t)
    );
}

// botón gris en relieve, como los del control de Wii
function disco(gr, x, y, d, presionado, resaltado) {
    gr.FillEllipse(x + 1.5, y + 2.5, d, d, RGBA(0, 0, 0, presionado ? 20 : 45));
    // canto: oscuro en reposo y hundido al presionar
    gr.FillEllipse(x, y, d, d, presionado ? RGB(105, 110, 116) : RGB(92, 96, 102));
    gr.FillEllipse(x, y, d - 1.5, d - 1.5, presionado ? RGB(150, 155, 160) : RGB(250, 251, 252));
    const base = d - 4, pasos = 8;
    for (let i = 0; i < pasos; i++) {
        const t = i / (pasos - 1);
        const s = base * (1 - t * 0.55);
        const off = (base - s) * 0.35;
        const color = presionado
            ? mezcla([186, 190, 195], [226, 229, 232], t)
            : mezcla([204, 208, 212], [232, 235, 237], t);
        gr.FillEllipse(x + 2 + off, y + 2 + off, s, s, color);
    }
    if (!presionado) gr.FillEllipse(x + d * 0.2, y + d * 0.09, d * 0.56, d * 0.32, RGBA(255, 255, 255, 150));
    if (resaltado) gr.DrawEllipse(x - 1, y - 1, d + 1, d + 1, 2, C.azul);
}

// botón con aro azul (reproducir y pausa)
function aro(gr, x, y, d, presionado, resaltado) {
    if (resaltado) gr.FillEllipse(x - 4, y - 4, d + 8, d + 8, RGBA(52, 188, 238, 60));
    gr.FillEllipse(x + 1, y + 3, d, d, RGBA(0, 30, 60, 45));
    gr.FillEllipse(x, y, d, d, presionado ? RGB(196, 202, 208) : RGB(218, 222, 226));
    gr.FillEllipse(x + d * 0.08, y + d * 0.06, d * 0.84, d * 0.6, RGBA(255, 255, 255, presionado ? 90 : 190));
    gr.FillEllipse(x + d * 0.14, y + d * 0.5, d * 0.72, d * 0.4, RGBA(255, 255, 255, 70));
    const g = Math.max(2, d * 0.08);
    gr.DrawEllipse(x + g / 2, y + g / 2, d - g, d - g, g, C.azul);
}

// flecha azul como las del Menú de Wii (dir: -1 izquierda, 1 derecha)
function flecha(gr, b, dir, presionado, resaltado) {
    const crece = resaltado ? 1.1 : 1;
    const a = b.d * 0.4 * crece, l = b.d * 0.33 * crece;
    const cx = b.x + b.d / 2 + (presionado ? dir : 0), cy = b.y + b.d / 2 + (presionado ? 1 : 0);
    const p = [cx + l * dir, cy, cx - l * dir, cy - a, cx - l * dir, cy + a];
    gr.FillPolygon(RGBA(0, 40, 70, 45), 0, [p[0], p[1] + 3, p[2], p[3] + 3, p[4], p[5] + 3]);
    gr.FillPolygon(C.azul, 0, p);
    gr.FillPolygon(C.azulClaro, 0, [cx + l * 0.45 * dir, cy, cx - l * 0.7 * dir, cy - a * 0.6, cx - l * 0.7 * dir, cy]);
    gr.DrawPolygon(RGB(255, 255, 255), 3.5, p);
    gr.DrawPolygon(RGB(20, 130, 190), 1.2, p);
}

// triángulo de reproducir, pausa, más y menos
function icono(gr, b, desplaz) {
    const cx = b.x + b.d / 2 + desplaz;
    const cy = b.y + b.d / 2 + desplaz;
    const s = b.d * 0.2;
    if (b.id === 'play') {
        if (fb.IsPlaying && !fb.IsPaused) {     // reproduciendo: muestra el icono de pausa
            const bw = Math.max(3, s * 0.6);
            gr.FillSolidRect(cx - bw * 1.4, cy - s, bw, s * 2, C.icono);
            gr.FillSolidRect(cx + bw * 0.4, cy - s, bw, s * 2, C.icono);
        } else {                                // detenido o en pausa: muestra el icono de reproducir
            gr.FillPolygon(C.icono, 0, [cx - s * 0.6, cy - s, cx + s, cy, cx - s * 0.6, cy + s]);
        }
        return;
    }
    const g = Math.max(2, b.d * 0.11), l = b.d * 0.25;
    gr.FillSolidRect(cx - l, cy - g / 2, l * 2, g, C.icono);
    if (b.id === 'mas') gr.FillSolidRect(cx - g / 2, cy - l, g, l * 2, C.icono);
}

// aleatorio, repetir y bocina sobre botón gris; los activos se ven hundidos y en azul
function iconoPlano(gr, b, resaltado, presionado) {
    const activo = (b.id === 'shuffle' && esAleatorio()) ||
                   (b.id === 'repeat' && (plman.PlaybackOrder === 1 || plman.PlaybackOrder === 2));
    disco(gr, b.x, b.y, b.d, presionado || activo, resaltado);
    const desp = presionado ? 1 : 0;
    const cx = b.x + b.d / 2 + desp;
    const cy = b.y + b.d / 2 + desp;
    const u = b.d * 0.26;
    const g = Math.max(1.5, b.d * 0.075);
    const color = activo ? RGB(20, 160, 220) : C.icono;

    const linea = (x1, y1, x2, y2) => gr.DrawLine(cx + x1 * u, cy + y1 * u, cx + x2 * u, cy + y2 * u, g, color);
    const punta = (x, y, dir) => gr.FillPolygon(color, 0, [
        cx + x * u, cy + (y - 0.36) * u,
        cx + (x + 0.46 * dir) * u, cy + y * u,
        cx + x * u, cy + (y + 0.36) * u
    ]);

    if (b.id === 'shuffle') {
        linea(-1, 0.55, -0.5, 0.55);
        linea(-0.5, 0.55, 0.3, -0.55);
        linea(0.3, -0.55, 0.65, -0.55);
        linea(-1, -0.55, -0.5, -0.55);
        linea(-0.5, -0.55, 0.3, 0.55);
        linea(0.3, 0.55, 0.65, 0.55);
        punta(0.6, -0.55, 1);
        punta(0.6, 0.55, 1);
    } else if (b.id === 'repeat') {
        linea(-1, 0.1, -1, -0.55);
        linea(-1, -0.55, 0.55, -0.55);
        linea(1, -0.1, 1, 0.55);
        linea(1, 0.55, -0.55, 0.55);
        punta(0.5, -0.55, 1);
        punta(-0.5, 0.55, -1);
        if (plman.PlaybackOrder === 2) {     // repetir una sola canción
            gr.GdiDrawText('1', g_font, color, b.x + desp, b.y + desp, b.d, b.d,
                DT_CENTER | DT_VCENTER | DT_SINGLELINE);
        }
    } else {                                 // bocina
        gr.FillPolygon(color, 0, [
            cx - u, cy - u * 0.35, cx - u * 0.55, cy - u * 0.35, cx, cy - u * 0.85,
            cx, cy + u * 0.85, cx - u * 0.55, cy + u * 0.35, cx - u, cy + u * 0.35
        ]);
        if (fb.Volume <= -100) {             // silenciado
            linea(0.3, -0.35, 1, 0.35);
            linea(1, -0.35, 0.3, 0.35);
        } else {
            linea(0.35, -0.3, 0.35, 0.3);
            linea(0.75, -0.6, 0.75, 0.6);
        }
    }
}

// lucecitas como las del control: encendida = opción activa
function luces(gr) {
    botones.forEach(b => {
        if (b.id !== 'shuffle' && b.id !== 'repeat') return;
        const on = b.id === 'shuffle' ? esAleatorio() : (plman.PlaybackOrder === 1 || plman.PlaybackOrder === 2);
        const x = b.x + b.d / 2 - 3, y = Math.min(wh - 7, b.y + b.d + 4);
        if (wh < 56) return;
        gr.FillSolidRect(x, y, 6, 6, on ? C.azulClaro : RGB(128, 133, 138));
        if (on) gr.DrawRect(x, y, 5, 5, 1, C.azul);
    });
}

function capsula(gr, x, y, w, h, color) {
    const arco = Math.floor(Math.min(w, h) / 2);
    if (arco > 0) gr.FillRoundRect(x, y, w, h, arco, arco, color);
}

function on_paint(gr) {
    // fondo a rayas
    gr.FillSolidRect(0, 0, ww, wh, C.fondo);
    for (let y = 0; y < wh; y += 6) {
        gr.FillSolidRect(0, y, ww, 3, C.raya);
    }

    gr.SetSmoothingMode(4);   // suavizado de bordes

    botones.forEach(b => {
        const presionado = pulsado === b.id && hover === b.id;
        const encima = hover === b.id;
        if (b.id === 'shuffle' || b.id === 'repeat' || b.id === 'mute') {
            iconoPlano(gr, b, encima, presionado);
        } else if (b.id === 'prev' || b.id === 'next') {
            flecha(gr, b, b.id === 'next' ? 1 : -1, presionado, encima);
        } else {
            aro(gr, b.x, b.y, b.d, presionado, encima);
            icono(gr, b, presionado ? 1 : 0);
        }
    });
    luces(gr);

    // volumen
    dibujarBarra(gr, slider, Math.max(0, Math.min(1, vol2pos(fb.Volume))), true, arrastrando);

    // avance de la canción
    const largo = fb.IsPlaying ? fb.PlaybackLength : 0;
    let actual = fb.IsPlaying ? fb.PlaybackTime : 0;
    if (buscando) actual = seekPos * largo;
    const pos = largo > 0 ? Math.max(0, Math.min(1, actual / largo)) : 0;
    dibujarBarra(gr, seek, pos, largo > 0, buscando);

    gr.SetSmoothingMode(0);

    if (info) {
        const i = info;
        if (portada) {
            gr.DrawImage(portada, i.x, i.y, i.img, i.img, 0, 0, portada.Width, portada.Height);
        } else {
            gr.FillSolidRect(i.x, i.y, i.img, i.img, RGB(214, 217, 220));
        }
        gr.DrawRect(i.x, i.y, i.img, i.img, 1, C.borde);
        const tx = i.x + i.img + 10;
        const anchoT = i.w - i.img - 10;
        if (anchoT > 20) {
            const f = DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS | DT_NOPREFIX;
            gr.GdiDrawText(titulo, g_bold, RGB(70, 74, 80), tx, wh / 2 - 19, anchoT, 19, f);
            gr.GdiDrawText(artista, g_font, C.texto, tx, wh / 2 + 1, anchoT, 18, f);
        }
    }

    const alto = seek.knob + 8;
    const ty = seek.y + seek.h / 2 - alto / 2;
    const formato = DT_CENTER | DT_VCENTER | DT_SINGLELINE;
    gr.GdiDrawText(tiempo(actual), g_font, C.texto, seek.x - seek.tw, ty, seek.tw - seek.knob / 2, alto, formato);
    gr.GdiDrawText(tiempo(largo), g_font, C.texto, seek.x + seek.w + seek.knob / 2, ty, seek.tw - seek.knob / 2, alto, formato);
}

function dibujarBarra(gr, s, pos, conPerilla, activa) {
    capsula(gr, s.x - 4, s.y - 3, s.w + 8, s.h + 8, RGBA(0, 30, 60, 30));
    capsula(gr, s.x - 4, s.y - 4, s.w + 8, s.h + 8, C.azul);
    capsula(gr, s.x - 2, s.y - 2, s.w + 4, s.h + 4, RGB(255, 255, 255));
    capsula(gr, s.x, s.y, s.w, s.h, RGB(208, 212, 216));
    const lleno = Math.round(s.w * pos);
    capsula(gr, s.x, s.y, lleno, s.h, C.azul);
    capsula(gr, s.x + 2, s.y + 1, lleno - 4, Math.floor(s.h * 0.4), C.azulClaro);
    if (conPerilla) {
        disco(gr, s.x + lleno - s.knob / 2, s.y + s.h / 2 - s.knob / 2, s.knob, false, activa);
    }
}

function tiempo(seg) {
    seg = Math.max(0, Math.floor(seg));
    const h = Math.floor(seg / 3600);
    const m = Math.floor(seg / 60) % 60;
    const ss = String(seg % 60).padStart(2, '0');
    return h ? h + ':' + String(m).padStart(2, '0') + ':' + ss : m + ':' + ss;
}

// ---------- Ratón ----------
function botonEn(x, y) {
    const b = botones.find(b => {
        const r = b.d / 2;
        return Math.pow(x - b.x - r, 2) + Math.pow(y - b.y - r, 2) <= r * r;
    });
    return b ? b.id : null;
}

function enBarra(s, x, y) {
    const m = s.knob / 2;
    return x >= s.x - m && x <= s.x + s.w + m &&
           y >= s.y + s.h / 2 - m && y <= s.y + s.h / 2 + m;
}

function sePuedeBuscar() {
    return fb.IsPlaying && fb.PlaybackLength > 0;
}

function moverSeek(x) {
    seekPos = Math.max(0, Math.min(1, (x - seek.x) / seek.w));
    window.Repaint();
}

function ponerVolumen(x) {
    const pos = Math.max(0, Math.min(1, (x - slider.x) / slider.w));
    fb.Volume = pos2vol(pos);
}

function accion(id) {
    switch (id) {
    case 'prev':  fb.Prev(); break;
    case 'play':  fb.PlayOrPause(); break;
    case 'next':  fb.Next(); break;
    case 'mute':  fb.VolumeMute(); break;
    case 'menos': fb.VolumeDown(); break;
    case 'mas':   fb.VolumeUp(); break;
    case 'shuffle':
        plman.PlaybackOrder = esAleatorio() ? 0 : 4;
        break;
    case 'repeat':   // sin repetir -> lista -> canción -> sin repetir
        plman.PlaybackOrder = plman.PlaybackOrder === 1 ? 2 : (plman.PlaybackOrder === 2 ? 0 : 1);
        break;
    }
}

function on_mouse_lbtn_down(x, y) {
    pulsado = botonEn(x, y);
    hover = pulsado;
    if (!pulsado && enBarra(slider, x, y)) {
        arrastrando = true;
        ponerVolumen(x);
    } else if (!pulsado && sePuedeBuscar() && enBarra(seek, x, y)) {
        buscando = true;
        moverSeek(x);
    }
    window.Repaint();
}

// para que no se pierdan los clics rápidos
function on_mouse_lbtn_dblclk(x, y) {
    on_mouse_lbtn_down(x, y);
}

function on_mouse_lbtn_up(x, y) {
    if (pulsado && botonEn(x, y) === pulsado) accion(pulsado);
    if (buscando && sePuedeBuscar()) {
        moverSeek(x);
        fb.PlaybackTime = seekPos * fb.PlaybackLength;   // salta a la posición al soltar el botón
    }
    buscando = false;
    pulsado = null;
    arrastrando = false;
    window.Repaint();
}

function on_mouse_move(x, y) {
    mouseX = x;
    mouseY = y;
    if (arrastrando) {
        ponerVolumen(x);
        return;
    }
    if (buscando) {
        moverSeek(x);
        return;
    }
    const nuevo = botonEn(x, y);
    window.SetCursor(nuevo || enBarra(slider, x, y) || (sePuedeBuscar() && enBarra(seek, x, y)) ? 32649 : 32512);   // puntero de mano o de flecha
    if (nuevo !== hover) {
        hover = nuevo;
        window.Repaint();
    }
}

function on_mouse_leave() {
    hover = null;
    window.Repaint();
}

// rueda: sobre la barra de avance salta 5 s (cambia los dos 5 de abajo); en el resto, cambia el volumen
let mouseX = 0, mouseY = 0;
function on_mouse_wheel(delta) {
    if (sePuedeBuscar() && enBarra(seek, mouseX, mouseY)) {
        fb.PlaybackTime = Math.max(0, fb.PlaybackTime + (delta > 0 ? 5 : -5));
    } else if (delta > 0) {
        fb.VolumeUp();
    } else {
        fb.VolumeDown();
    }
}

// ---------- Eventos de foobar2000 ----------
function actualizarCancion() { cargarCancion(); window.Repaint(); }

function on_volume_change() { window.Repaint(); }
function on_playback_new_track() { actualizarCancion(); }
function on_playback_stop(reason) { if (reason !== 2) actualizarCancion(); }
function on_playback_dynamic_info_track() { actualizarCancion(); }
function on_playback_edited() { actualizarCancion(); }
function on_playback_order_changed() { window.Repaint(); }
function on_playback_pause() { window.Repaint(); }
function on_playback_starting() { window.Repaint(); }
function on_playback_time() { window.Repaint(); }
function on_playback_seek() { window.Repaint(); }

cargarCancion();
on_size();