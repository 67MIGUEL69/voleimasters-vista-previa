/* =========================================================
   LA IMATGE DEL RESULTAT
   =========================================================
   Un partit acabat, dibuixat en un quadrat per penjar a les
   xarxes dels equips. Es fa al mòbil amb un <canvas>: el
   servidor no sap tocar imatges —a un allotjament compartit no
   es pot donar per fet que hi hagi GD— i així tampoc ha de
   guardar res.

   Si el navegador sap compartir fitxers, s'obre el menú de
   sempre; si no, es baixa la imatge i ja la penjaran a mà.
   ========================================================= */

const IMATGE_MIDA = 1080;

/* Els colors són els de la marca, però fixats: la imatge se'n va a
   Instagram i allà no hi ha ni tema fosc ni variables de CSS. */
const IMATGE_COLORS = {
  fons: '#0d1308',
  carta1: '#1f3b0f',
  carta2: '#0f1d07',
  text: '#ffffff',
  fluix: 'rgba(255,255,255,.62)',
  groc: '#ddd630',
  caixa: 'rgba(255,255,255,.10)',
};

async function compartirResultat(partit) {
  const nom = `voleimasters-${partit.local.sigles || partit.local.id}`
            + `-${partit.visitant.sigles || partit.visitant.id}.png`;
  const bloc = await imatgeDelResultat(partit);
  const fitxer = new File([bloc], nom, { type: 'image/png' });

  const sg = setsGuanyats(partit);
  const text = `${partit.local.nom} ${sg.local}-${sg.visitant} ${partit.visitant.nom}`;

  if (navigator.canShare?.({ files: [fitxer] })) {
    try {
      await navigator.share({ files: [fitxer], text });
      return 'compartida';
    } catch (e) {
      // Tancar el menú de compartir no és cap error.
      if (e?.name === 'AbortError') return null;
    }
  }

  const url = URL.createObjectURL(bloc);
  const a = document.createElement('a');
  a.href = url;
  a.download = nom;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return 'baixada';
}

/** El quadrat amb el resultat, com a PNG. */
async function imatgeDelResultat(p) {
  const m = IMATGE_MIDA;
  const llenc = document.createElement('canvas');
  llenc.width = llenc.height = m;
  const c = llenc.getContext('2d');

  // La lletra de l'app, si ja està carregada; si no, la del sistema.
  try { await document.fonts?.ready; } catch (_) { /* tant és */ }
  const lletra = (mida, pes = 700) =>
    `${pes} ${mida}px Lexend, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;

  c.fillStyle = IMATGE_COLORS.fons;
  c.fillRect(0, 0, m, m);

  // La carta, amb el mateix degradat que el marcador de l'app.
  const marge = 48;
  const grad = c.createLinearGradient(marge, marge, m - marge, m - marge);
  grad.addColorStop(0, IMATGE_COLORS.carta1);
  grad.addColorStop(1, IMATGE_COLORS.carta2);
  caixaRodona(c, marge, marge, m - marge * 2, m - marge * 2, 44, grad);

  const sg = setsGuanyats(p);
  const dins = marge + 44;
  const ample = m - dins * 2;

  // --- A dalt: estat i on juga ---
  c.font = lletra(26, 800);
  const etiqueta = p.cancelat ? 'CANCEL·LAT' : 'FINALITZAT';
  const ampleEtiqueta = c.measureText(etiqueta).width + 44;
  caixaRodona(c, dins, dins, ampleEtiqueta, 56, 28, IMATGE_COLORS.caixa);
  c.fillStyle = IMATGE_COLORS.text;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(etiqueta, dins + 22, dins + 29);

  c.font = lletra(26, 600);
  c.fillStyle = IMATGE_COLORS.fluix;
  c.textAlign = 'right';
  c.fillText(
    `${p.categoria?.nom || ''}${p.jornada ? ' · Jornada ' + p.jornada : ''}`,
    dins + ample, dins + 29
  );

  // El nom de la lliga, que és qui firma la imatge.
  c.textAlign = 'center';
  c.font = lletra(30, 800);
  c.fillStyle = 'rgba(255,255,255,.45)';
  const lliga = (Store.marca?.nom || 'Voleimasters').toUpperCase();
  c.fillText(espaiat(lliga), m / 2, dins + 150);

  // --- Els dos equips ---
  const escuts = await Promise.all([carregarEscut(p.local), carregarEscut(p.visitant)]);
  const centreY = 400;
  const columnes = [dins + ample * 0.19, dins + ample * 0.81];

  [p.local, p.visitant].forEach((equip, i) => {
    dibuixarEscut(c, equip, escuts[i], columnes[i], centreY, 86);

    c.fillStyle = IMATGE_COLORS.text;
    c.textAlign = 'center';
    c.font = lletra(38, 800);
    textAjustat(c, equip.nom, columnes[i], centreY + 150, ample * 0.36, 44, lletra);

    c.fillStyle = IMATGE_COLORS.groc;
    c.font = lletra(150, 900);
    c.fillText(String(i === 0 ? sg.local : sg.visitant), columnes[i], centreY + 290);
  });

  // El marcador de sets, al mig.
  c.font = lletra(54, 900);
  c.textAlign = 'center';
  caixaRodona(c, m / 2 - 130, centreY - 48, 260, 108, 26, IMATGE_COLORS.caixa);
  c.fillStyle = IMATGE_COLORS.text;
  c.fillText(`${sg.local} – ${sg.visitant}`, m / 2, centreY + 8);
  c.font = lletra(22, 800);
  c.fillStyle = IMATGE_COLORS.fluix;
  c.fillText('SETS', m / 2, centreY + 82);

  // --- Els sets, un a un ---
  const sets = p.sets || [];
  if (sets.length) {
    const alt = 64;
    const separacio = 16;
    const amples = sets.map(s => {
      c.font = lletra(28, 800);
      return c.measureText(`S1 ${s.local}-${s.visitant}`).width + 44;
    });
    const total = amples.reduce((a, b) => a + b, 0) + separacio * (sets.length - 1);
    let x = m / 2 - total / 2;
    const y = 800;
    sets.forEach((s, i) => {
      caixaRodona(c, x, y, amples[i], alt, 20, IMATGE_COLORS.caixa);
      c.fillStyle = IMATGE_COLORS.text;
      c.font = lletra(28, 800);
      c.textAlign = 'center';
      c.fillText(`S${i + 1} ${s.local}-${s.visitant}`, x + amples[i] / 2, y + alt / 2 + 2);
      x += amples[i] + separacio;
    });
  }

  // --- A baix: el dia i de qui és tot plegat ---
  c.textAlign = 'center';
  c.fillStyle = IMATGE_COLORS.fluix;
  c.font = lletra(28, 600);
  const dia = p.data ? formatDataLlarga(p.data) : '';
  if (dia) c.fillText(dia, m / 2, 912);

  c.fillStyle = IMATGE_COLORS.groc;
  c.font = lletra(26, 800);
  c.fillText('voleimasters.cat · sportagia.com', m / 2, m - marge - 40);

  return await new Promise(resol => llenc.toBlob(resol, 'image/png'));
}

/* ---------- Peces ---------- */

/** Lletres separades, que en un rètol petit es llegeix millor. */
function espaiat(text) {
  return String(text).split('').join(' ');
}


function caixaRodona(c, x, y, ample, alt, radi, farciment) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, ample, alt, radi);
  else c.rect(x, y, ample, alt);
  c.fillStyle = farciment;
  c.fill();
}

/**
 * L'escut: el logotip si en té i s'ha pogut carregar, i si no el cercle
 * amb els colors i les sigles, com a l'app.
 */
function dibuixarEscut(c, equip, imatge, x, y, radi) {
  const be = col => /^#[0-9a-f]{6}$/i.test(col || '');
  c.save();
  c.beginPath();
  c.arc(x, y, radi, 0, Math.PI * 2);
  c.closePath();
  c.clip();

  if (imatge) {
    c.fillStyle = '#ffffff';
    c.fill();
    const escala = Math.min((radi * 2) / imatge.width, (radi * 2) / imatge.height);
    const a = imatge.width * escala;
    const alt = imatge.height * escala;
    c.drawImage(imatge, x - a / 2, y - alt / 2, a, alt);
  } else {
    const color = be(equip.color) ? equip.color : '#2f4f16';
    if (be(equip.color_2)) {
      c.fillStyle = color;
      c.fillRect(x - radi, y - radi, radi * 2, radi * 2);
      c.fillStyle = equip.color_2;
      c.beginPath();
      c.moveTo(x + radi, y - radi);
      c.lineTo(x + radi, y + radi);
      c.lineTo(x - radi, y + radi);
      c.closePath();
      c.fill();
    } else {
      c.fillStyle = color;
      c.fill();
    }
    c.fillStyle = '#ffffff';
    c.font = `900 ${radi * 0.62}px Lexend, system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText((equip.sigles || '·').slice(0, 4), x, y + 2);
  }
  c.restore();

  c.beginPath();
  c.arc(x, y, radi, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(255,255,255,.28)';
  c.lineWidth = 4;
  c.stroke();
}

/** El logotip de l'equip com a imatge, o null si no n'hi ha o no carrega. */
function carregarEscut(equip) {
  if (!equip?.logo) return Promise.resolve(null);
  return new Promise(resol => {
    const img = new Image();
    img.onload = () => resol(img);
    img.onerror = () => resol(null);
    // Viu al nostre domini: sense això el canvas queda tacat i no es pot
    // exportar la imatge.
    img.crossOrigin = 'anonymous';
    img.src = Store.ruta(equip.logo);
  });
}

/** Parteix el nom si no hi cap, i prou: dues línies i avall. */
function textAjustat(c, text, x, y, ample, interlinia, lletra) {
  if (c.measureText(text).width <= ample) {
    c.fillText(text, x, y);
    return;
  }
  const paraules = String(text).split(' ');
  const linies = [''];
  for (const paraula of paraules) {
    const prova = linies[linies.length - 1] ? linies[linies.length - 1] + ' ' + paraula : paraula;
    if (c.measureText(prova).width > ample && linies[linies.length - 1]) linies.push(paraula);
    else linies[linies.length - 1] = prova;
  }
  const dues = linies.slice(0, 2);
  if (linies.length > 2) dues[1] += '…';
  // Amb dues línies la lletra baixa una mica, que si no toca el número.
  c.font = lletra(32, 800);
  dues.forEach((l, i) => c.fillText(l, x, y - interlinia / 2 + i * interlinia));
}

/** «dissabte, 7 de novembre de 2026» */
function formatDataLlarga(iso) {
  const d = new Date(String(iso).slice(0, 10) + 'T00:00:00');
  if (isNaN(d)) return '';
  const dies = ['diumenge', 'dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte'];
  const mesos = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost',
                 'setembre', 'octubre', 'novembre', 'desembre'];
  const mes = mesos[d.getMonth()];
  const de = ['a', 'o'].includes(mes[0]) ? "d'" : 'de ';
  return `${dies[d.getDay()]}, ${d.getDate()} ${de}${mes} de ${d.getFullYear()}`;
}
