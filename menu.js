// window.DefineScript('Mii Plaza Menu', {author: 'Wii style'});
// HOW TO CUSTOMIZE
// - Button labels: the 'nombre' values in BOTONES. Keep each 'id': it selects the icon
//   and the foobar2000 menu that opens.
// - Colors: TINTA, TINTA_FUERTE, TEXTO, AZUL and CORTE.
// - Variable and function names are in Spanish; renaming them is not needed to change any text.
include('docs/Flags.js');
include('docs/Helpers.js');

// Wii font (install WiiRodin.ttf); falls back to Segoe UI if it is missing
const FUENTE = utils.CheckFont('Wii Rodin') ? 'Wii Rodin' : 'Segoe UI';

// colors based on the Start Page of the Wii Internet Channel
const TINTA = RGB(88, 120, 140), TINTA_FUERTE = RGB(20, 105, 150);   // icons (normal, hovered)
const TEXTO = RGB(55, 58, 64);
const AZUL = RGB(52, 188, 238);
const CORTE = RGB(170, 225, 248);                                     // cut-out details inside the icons

// commands tried for the Editing button (you can set yours in the panel Properties)
const COMANDO_PROPIO = window.GetProperty('Editing command', '');
const COMANDOS = [COMANDO_PROPIO, 'View/Layout/Live editing', 'View/Live editing',
                  'View/Layout/Enable layout editing mode'];

const BOTONES = [
    { id: 'file',    nombre: 'File' },
    { id: 'edit',    nombre: 'Edit' },
    { id: 'view',    nombre: 'View' },
    { id: 'library', nombre: 'Library' },
    { id: 'help',    nombre: 'Help' },
    { id: 'editing', nombre: 'Editing' }
];

let ww = 0, wh = 0, hover = -1, timer = null, fLetra;

// ---------- Sizing ----------
function on_size() {
    ww = window.Width;
    wh = window.Height;
    if (ww <= 0 || wh <= 0) return;
    // one column if the panel is tall, one row if it is wide
    const vertical = wh >= ww;
    const n = BOTONES.length;
    const celdaW = vertical ? ww : ww / n;
    const celdaH = vertical ? wh / n : wh;
    const d = Math.floor(Math.max(16, Math.min(celdaH * 0.66, celdaW * 0.72)));
    fLetra = gdi.Font(FUENTE, Math.max(11, Math.floor(d * 0.24)), 0);
    BOTONES.forEach((b, i) => {
        b.x = Math.round(vertical ? ww / 2 : celdaW * (i + 0.5));
        b.y = Math.round((vertical ? celdaH * (i + 0.5) : wh / 2) - d * 0.11);
        b.d = d;
        b.z = 0;
    });
}

// ---------- Background ----------
const MARGEN = 4;          // width of the blue edge
// striped white, same as the other panels
function fondo(gr) {
    gr.FillSolidRect(0, 0, ww, wh, RGB(242, 243, 244));
    for (let y = 0; y < wh; y += 5) gr.FillSolidRect(0, y, ww, 2, RGB(234, 236, 238));
    // blue edge on the right side
    gr.FillSolidRect(ww - MARGEN - 1, 0, 1, wh, RGB(255, 255, 255));
    gr.FillSolidRect(ww - MARGEN, 0, MARGEN, wh, AZUL);
}

// ---------- Icons (s = base size) ----------
function circulo(gr, cx, cy, r, color) { gr.FillEllipse(cx - r, cy - r, r * 2, r * 2, color); }

function icono(gr, id, cx, cy, s, tinta) {
    const grosor = Math.max(2, s * 0.12);
    const caja = (x, y, w, h, color) => gr.FillSolidRect(cx + x * s, cy + y * s, w * s, h * s, color);
    const poli = (p, color) => gr.FillPolygon(color, 0, p.map((v, i) => (i % 2 ? cy : cx) + v * s));
    if (id === 'file') {                 // folder
        caja(-0.8, -0.6, 0.65, 0.25, tinta);
        caja(-0.8, -0.4, 1.6, 1.0, tinta);
        caja(-0.8, -0.15, 1.6, 0.1, CORTE);
    } else if (id === 'edit') {          // pencil
        poli([0.35, -0.8, 0.8, -0.35, -0.3, 0.75, -0.75, 0.3], tinta);
        poli([-0.75, 0.3, -0.3, 0.75, -0.9, 0.9], tinta);
        gr.DrawLine(cx + 0.15 * s, cy - 0.6 * s, cx + 0.6 * s, cy - 0.15 * s, grosor, CORTE);
    } else if (id === 'view') {          // eye
        poli([-0.95, 0, -0.5, -0.45, 0, -0.6, 0.5, -0.45, 0.95, 0, 0.5, 0.45, 0, 0.6, -0.5, 0.45], tinta);
        circulo(gr, cx, cy, s * 0.34, CORTE);
        circulo(gr, cx + s * 0.1, cy - s * 0.1, s * 0.1, tinta);
    } else if (id === 'library') {       // music note
        caja(-0.3, -0.7, 0.18, 1.2, tinta);
        caja(0.55, -0.85, 0.18, 1.2, tinta);
        poli([-0.3, -0.7, 0.73, -0.85, 0.73, -0.5, -0.3, -0.35], tinta);
        circulo(gr, cx - s * 0.4, cy + s * 0.5, s * 0.3, tinta);
        circulo(gr, cx + s * 0.45, cy + s * 0.35, s * 0.3, tinta);
    } else if (id === 'help') {          // question mark
        const g = grosor * 1.7;
        const p = [];
        for (let a = 180; a <= 405; a += 15) {          // top hook
            p.push([Math.cos(a * Math.PI / 180) * 0.4, -0.42 + Math.sin(a * Math.PI / 180) * 0.4]);
        }
        p.push([0, 0.08], [0, 0.34]);
        for (let n = 1; n < p.length; n++) {
            gr.DrawLine(cx + p[n - 1][0] * s, cy + p[n - 1][1] * s, cx + p[n][0] * s, cy + p[n][1] * s, g, tinta);
        }
        p.forEach(q => circulo(gr, cx + q[0] * s, cy + q[1] * s, g / 2, tinta));   // rounded joints
        circulo(gr, cx, cy + s * 0.68, s * 0.17, tinta);
    } else {                             // Editing: layout blocks
        caja(-0.75, -0.75, 0.65, 1.5, tinta);
        caja(0.1, -0.75, 0.65, 0.65, tinta);
        gr.DrawRect(cx + 0.14 * s, cy + 0.14 * s, 0.57 * s, 0.57 * s, grosor, tinta);
    }
}

// ---------- Drawing ----------
// blue glass orb; z goes from 0 to 1 on hover
function esfera(gr, cx, cy, r, z) {
    const mezcla = (a, b, t) => Math.round(a + (b - a) * t);
    circulo(gr, cx, cy + r * 0.12, r, RGBA(30, 60, 90, 35));               // shadow
    for (let c = 3; c >= 1; c--) {                                          // glow
        circulo(gr, cx, cy, r + c * 2, RGBA(52, 188, 238, Math.round(45 * z)));
    }
    circulo(gr, cx, cy, r, RGB(105, 196, 236));
    // from edge to center, gradually lighter and lower
    for (let n = 1; n <= 8; n++) {
        const t = n / 8;
        circulo(gr, cx, cy + r * 0.1 * t, r * (1 - 0.5 * t),
            RGB(mezcla(120, 200, t), mezcla(204, 238, t), mezcla(240, 253, t)));
    }
    gr.FillEllipse(cx - r * 0.62, cy - r * 0.9, r * 1.24, r * 0.72, RGBA(255, 255, 255, 150));   // shine
    gr.DrawEllipse(cx - r, cy - r, r * 2, r * 2, 2, z > 0.5 ? AZUL : RGB(150, 205, 232));
}

function on_paint(gr) {
    if (ww <= 0 || wh <= 0) return;
    gr.SetSmoothingMode(4);
    fondo(gr);
    BOTONES.forEach((b, i) => {
        const r = b.d * (1 + 0.1 * b.z) / 2;
        const encima = i === hover;
        esfera(gr, b.x, b.y, r, b.z);
        icono(gr, b.id, b.x, b.y, r * 0.52, encima ? TINTA_FUERTE : TINTA);

        // name below the orb, no box
        const lh = Math.floor(b.d * 0.34);
        gr.GdiDrawText(b.nombre, fLetra, encima ? TINTA_FUERTE : TEXTO, b.x - b.d, b.y + b.d / 2 + 3, b.d * 2, lh,
            DT_CENTER | DT_VCENTER | DT_SINGLELINE | DT_NOPREFIX);
    });
    gr.SetSmoothingMode(0);
}

// ---------- Animation: the hovered button grows ----------
function animar() {
    if (timer) return;
    timer = window.SetInterval(() => {
        let quedan = false;
        BOTONES.forEach((b, i) => {
            const meta = i === hover ? 1 : 0;
            if (b.z === meta) return;
            b.z += (meta - b.z) * 0.3;
            if (Math.abs(meta - b.z) < 0.02) b.z = meta;
            else quedan = true;
        });
        window.Repaint();
        if (!quedan) {
            window.ClearInterval(timer);
            timer = null;
        }
    }, 20);
}

// ---------- Actions ----------
function menuPrincipal(nombre, x, y) {
    const m = window.CreatePopupMenu();
    const principal = fb.CreateMainMenuManager();
    principal.Init(nombre);
    principal.BuildMenu(m, 1, 1000);
    const id = m.TrackPopupMenu(x, y);
    if (id > 0) principal.ExecuteByID(id - 1);
}

function editar(x, y) {
    if (COMANDOS.some(c => c && fb.RunMainMenuCommand(c))) return;
    menuPrincipal('view', x, y);     // if not found, open View so you can pick it
}

function indiceEn(x, y) {
    return BOTONES.findIndex(b => Math.pow(x - b.x, 2) + Math.pow(y - b.y, 2) <= Math.pow(b.d * 0.6, 2));
}
function senalar(n) {
    if (n === hover) return;
    hover = n;
    animar();
    window.Repaint();
}

function on_mouse_move(x, y) { senalar(indiceEn(x, y)); }
function on_mouse_leave() { senalar(-1); }
function on_mouse_lbtn_up(x, y) {
    const b = BOTONES[indiceEn(x, y)];
    if (!b) return;
    if (b.id === 'editing') editar(x, y);
    else menuPrincipal(b.id, x, y);
    senalar(-1);
}

on_size();