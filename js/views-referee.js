/* =========================================================
   ZONA ÀRBITRE
   Accés · llista de partits assignats · control del marcador
   =========================================================
   Cada botó passa per la cua de cua-arbitre.js: el mòbil aplica
   l'acció amb les mateixes regles que el servidor i la pinta, i
   l'envia quan hi ha xarxa. Si tarda, la pantalla ho diu: un
   punt que encara no és al servidor no es pot fer passar per
   registrat.
   ========================================================= */

/* ---------- Llista de partits assignats ---------- */

async function carregarArbitre() {
  if (!Store.usuari) return;
  await Store.carregarMeusPartits();
}

/* ---------- Els segons entre punt i punt ----------
   Un doble toc amb el mòbil a la mà i mig ull al camp costa dos punts, i
   desfer-los al mig d'un canvi de servei és un embolic. Després d'anotar,
   els botons de punt es queden bloquejats uns segons amb el compte enrere
   a sobre. Ho posa la lliga a les regles; amb 0, no es bloqueja res.

   Va al mòbil i no al servidor a posta: una jugada pot durar dos segons i
   negar un punt de debò seria pitjor que el mal que evita. Aquí només fa
   nosa un moment. */

/*
  Els botons de sumar punt, allà on siguin. En horitzontal la pista porta
  els seus i les columnes de sota s'amaguen: si aquí només hi hagués
  .btn-point, ni el bloqueig mentre s'envia el punt ni el compte enrere
  valdrien girant el mòbil, que és justament com s'arbitra.
*/
const BOTONS_PUNT = '.btn-point, .btn-punt-pista';
const BOTONS_MARCADOR = '.btn-point, .btn-minus, .btn-punt-pista, .btn-menys-pista';

let esperaFinsA = 0;        // moment en què tornen a valer els botons
let compteEnrere = null;

function esperaEntrePunts() {
  const segons = segonsEntrePunts();
  if (!segons) return;

  esperaFinsA = Date.now() + segons * 1000;
  clearInterval(compteEnrere);
  compteEnrere = setInterval(() => {
    aplicarEspera();
    if (Date.now() >= esperaFinsA) clearInterval(compteEnrere);
  }, 250);
  aplicarEspera();
}

/*
  Es torna a aplicar a cada repintat i no només un cop: el sondeig del
  marcador repinta cada pocs segons i s'enduia el compte enrere a mitges.
  Per això el que es guarda és fins quan, no quants en queden.
*/
function aplicarEspera() {
  const queden = Math.ceil((esperaFinsA - Date.now()) / 1000);
  document.querySelectorAll(BOTONS_PUNT).forEach(b => {
    b.disabled = queden > 0;
    b.dataset.espera = queden > 0 ? String(queden) : '';
  });
}

/*
  Quants segons espera aquest àrbitre.

  La lliga en posa uns per defecte, però qui té el mòbil a la mà és
  l'àrbitre: n'hi ha que van sobrats amb dos i n'hi ha que en volen vuit.
  La seva tria es queda al seu aparell —no és cap regla de la lliga— i si
  no n'ha triat cap, val la de la lliga.
*/
const CLAU_ESPERA = 'volei-segons-punt';

function segonsEntrePunts() {
  const meu = localStorage.getItem(CLAU_ESPERA);
  if (meu !== null && meu !== '') return Number(meu);
  return Number(Store.regles?.segonsEntrePunts ?? 0);
}

function desarSegonsEntrePunts(segons) {
  if (segons === null) localStorage.removeItem(CLAU_ESPERA);
  else localStorage.setItem(CLAU_ESPERA, String(segons));
}

/**
 * Amb què jugues avui.
 *
 * L'àrbitre ha de saber quines regles li aplicarà el marcador sense
 * haver-ho de preguntar. Les posa la lliga; aquí només es diuen.
 */
function bloqueComEsJuga() {
  const r = Store.regles;
  if (!r) return '';

  const files = [
    ['Sets per guanyar', r.setsPerGuanyar],
    ['Punts per set', `${r.puntsSet} (${r.puntsSetDecisiu} al decisiu)`],
    ['Menors de 30 a pista',
      r.maxMenors30 === null || r.maxMenors30 === undefined
        ? 'sense límit' : `màxim ${r.maxMenors30}`],
    ['Dones a pista',
      r.minDones === null || r.minDones === undefined
        ? 'sense mínim' : `mínim ${r.minDones}`],
  ];

  const meus = segonsEntrePunts();
  const deLaLliga = Number(r.segonsEntrePunts ?? 0);
  const propi = localStorage.getItem(CLAU_ESPERA);

  App.accions.canviarEspera = () => {
    const ov = $('#overlay');
    ov.innerHTML = `
      <div class="sheet">
        <h3>Espera entre punt i punt</h3>
        <p>Els botons de sumar es queden bloquejats aquesta estona després
        d'anotar, per no comptar dos punts amb un doble toc.</p>
        <div class="field">
          <label for="esp-segons">Segons (0 per treure-ho)</label>
          <input id="esp-segons" type="number" min="0" max="30" value="${meus}" />
        </div>
        <p class="ajuda">Només al teu aparell. La lliga en té
        ${deLaLliga} per defecte.</p>
        <div class="sheet-actions">
          <button class="btn btn-outline" data-tanca="1">Cancel·lar</button>
          ${propi !== null ? '<button class="btn btn-ghost" data-fer="lliga">Deixar la de la lliga</button>' : ''}
          <button class="btn btn-primary" data-fer="desa">Desar</button>
        </div>
      </div>`;
    ov.hidden = false;
    ov.onclick = e => {
      if (e.target === ov || e.target.dataset.tanca) {
        ov.hidden = true; ov.innerHTML = ''; return;
      }
      const què = e.target.dataset.fer;
      if (!què) return;
      if (què === 'lliga') {
        desarSegonsEntrePunts(null);
      } else {
        const v = Number($('#esp-segons').value);
        if (!Number.isFinite(v) || v < 0 || v > 30) { toast('Ha d\'anar de 0 a 30'); return; }
        desarSegonsEntrePunts(v);
      }
      ov.hidden = true; ov.innerHTML = '';
      toast('Espera canviada');
      pintar();
    };
  };

  return `
    <div class="section-title">${icon('list', 'icon icon-sm')} Com es juga</div>
    <div class="card">
      ${files.map(([nom, valor]) => `
        <div class="log-item">${esc(nom)}<span class="log-time">${esc(String(valor))}</span></div>
      `).join('')}
      <button class="log-item" style="width:100%" data-accio="canviarEspera">
        Espera entre punts
        <span class="log-time">
          ${meus ? `${meus} segons` : 'sense espera'}${propi !== null ? ' · teva' : ''}
        </span>
        ${icon('right', 'icon icon-sm')}
      </button>
      <div class="card-pad">
        <p class="ajuda" style="margin:0">
          Les regles les posa la coordinació de la lliga; l'espera entre punts
          te la pots canviar tu. La regla de pista només avisa: pots seguir
          sumant punts.
        </p>
      </div>
    </div>`;
}

function viewArbitre() {
  if (!Store.usuari) return viewLogin();

  renderNav('arbitre');

  /*
    La coordinació pot moure el marcador de qualsevol partit, però no en
    té cap d'assignat: aquí li sortia la pantalla buida i prou. Val més
    dir-li on és el que busca.
  */
  if (!Store.esArbitre() && Store.esCoordinacio()) {
    return `
      <div class="page-head">
        <span class="pill pill-yellow">Coordinació</span>
        <h2 class="page-title">Aquesta pantalla és dels àrbitres</h2>
        <p class="page-sub">Hi surten els partits que té assignats cadascú, i tu no en tens.</p>
      </div>
      <div class="card card-pad">
        <p class="ajuda" style="margin-bottom:14px">
          Pots arbitrar qualsevol partit igualment: obre'l des de Partits i
          hi trobaràs el marcador. Per configurar la lliga, ves a Lliga.
        </p>
        <button class="btn btn-primary btn-block" data-anar="#/partits">
          ${icon('calendar', 'icon icon-sm')} Veure els partits
        </button>
        <button class="btn btn-outline btn-block" data-anar="#/admin" style="margin-top:8px">
          ${icon('key', 'icon icon-sm')} Configuració de la lliga
        </button>
      </div>`;
  }

  const partits = Store.meusPartits;
  const directes = partits.filter(p => p.estat === 'directe');
  const propers = partits.filter(p => p.estat === 'programat');
  const fets = partits.filter(p => p.estat === 'finalitzat');

  const bloc = (titol, icona, llista, buit) => `
    <div class="section-title">${icon(icona, 'icon icon-sm')} ${titol}</div>
    <div class="stack">
      ${llista.length
        ? llista.map(p => filaPartit(p, `#/arbitre/partit/${p.id}`)).join('')
        : `<p class="empty">${buit}</p>`}
    </div>`;

  return `
    <div class="spread">
      <div>
        <span class="pill pill-yellow">Àrbitre</span>
        <h2 class="page-title" style="margin-top:8px">${esc(Store.usuari.nom)} ${esc(Store.usuari.cognoms || '')}</h2>
        <p class="page-sub">${partits.length} partits assignats</p>
      </div>
    </div>

    ${directes.length ? bloc('En curs', 'activity', directes, '') : ''}
    ${bloc('Per arbitrar', 'calendar', propers, 'No tens cap partit pendent.')}
    ${bloc('Arbitrats', 'checkCircle', fets, 'Encara no has arbitrat cap partit.')}

    ${bloqueComEsJuga()}

    <div class="note" style="margin-top:16px">
      ${icon('key', 'icon icon-sm')}
      <span>Si has d'arbitrar un partit que no és teu, entra-hi des de
      <strong>Partits</strong> i demana el codi al responsable de l'equip local.</span>
    </div>`;
}

/* ---------- Control del marcador ---------- */

async function carregarArbitrePartit(id) {
  await Promise.all([Store.carregarPartit(id), Store.carregarAccions(id)]);

  // Les convocables només fan falta a qui arbitra, i només si el partit
  // s'està jugant: a la resta seria una crida per a res.
  const p = Store.partit(id);
  if (p && p.estat === 'finalitzat' && !CuaArbitre.pendents(id)) {
    try { await Store.carregarTancament(id); } catch (_) { /* l'acta pot esperar */ }
  }
  /*
    Les convocables es demanen també abans de començar: si la cobertura
    cau just després d'iniciar, sense elles no es podria posar la formació.
  */
  if (p && p.estat !== 'finalitzat' && Store.potArbitrar(p)) {
    try {
      await Store.carregarConvocables(id);
    } catch (_) {
      // Si falla, s'arbitra igual amb el marcador de tota la vida.
    }
    // Tot el que caldria per tornar-lo a obrir sense xarxa.
    CuaArbitre.recordarPartit(p, Store.marcadors[p.id], Store.convocables[p.id]);
    Store.recordarArrencada(
      { usuari: Store.usuari, temporada_activa: Store.temporadaActiva },
      Store.regles ? { marca: Store.marca, regles: Store.regles,
                       marcadors_possibles: Store.marcadorsPossibles } : null);
  }
}

/*
  Si hi ha accions que el servidor encara no té, l'àrbitre ho ha de
  saber: pot seguir arbitrant, però no ha de tancar l'app pensant que
  tot ja és a la web.
*/
function avisCuaArbitre(p) {
  const { pendents, avisar } = CuaArbitre.estat(p.id);
  if (!pendents || !avisar) return '';

  App.accions.enviarCua = () => {
    toast('Provant d\'enviar…');
    CuaArbitre.enviar(p.id);
  };

  return `
    <div class="avis-cua" role="status">
      ${icon('wifiOff', 'icon icon-sm')}
      <span><strong>Sense connexió</strong> · ${pendents} ${pendents === 1 ? 'acció per enviar' : 'accions per enviar'}.
      <span class="avis-cua-detall">Pots seguir arbitrant: s'enviaran soles quan torni la cobertura.</span></span>
      <button class="btn btn-outline btn-sm" data-accio="enviarCua">Reintentar</button>
    </div>`;
}

function viewArbitrePartit(id) {
  if (!Store.usuari) return viewLogin();

  const p = Store.partit(id);
  if (!p) return viewNoTrobat();

  // Un amistós torna a la llista d'amistosos, no a la de partits assignats.
  const enrere = p.amistos ? '#/amistosos' : '#/arbitre';
  renderTopbar({ titol: 'Control del partit', enrere, accions: false });
  renderTabbar(null);

  const marcadorActual = Store.marcadors[p.id];
  const formacio = marcadorActual?.formacio;

  /* Un set sense formació no es pot arbitrar amb rotació: primer es diu
     qui surt. Només se li demana a qui arbitra; la resta veu el
     marcador tal com sempre. */
  if (p.estat === 'directe' && Store.potArbitrar(p) && formacio?.cal_formacio) {
    renderTopbar({ titol: 'Control del partit', enrere, accions: false });
    renderTabbar(null);
    return viewFormacio(p, Store.convocables[p.id]);
  }

  /*
     A quin costat de la pantalla va cada equip. Els equips canvien de
     camp a cada set, i el marcador i els botons han de canviar amb ells:
     si l'àrbitre té l'equip local a la dreta però el botó de sumar-li
     punts és a l'esquerra, s'equivocarà tard o d'hora.
  */
  const localEsquerra = marcadorActual?.local_a_esquerra !== false;
  const bandes = localEsquerra ? ['local', 'visitant'] : ['visitant', 'local'];
  const equipDe = costat => costat === 'local' ? p.local : p.visitant;

  const sg = setsGuanyats(p);
  const enDirecte = p.estat === 'directe';
  const acabat = p.estat === 'finalitzat';
  const potArbitrar = Store.potArbitrar(p);
  const marcador = Store.marcadors[p.id];

  /* --- Accions --- */

  /** Executa una acció del marcador i repinta. Bloqueja els botons
      mentre dura, per no enviar dos punts amb un doble toc. */
  async function accio(fn, { vibracio = 12 } = {}) {
    if (App.ocupat) return;
    App.ocupat = true;
    document.querySelectorAll(BOTONS_MARCADOR).forEach(b => b.disabled = true);
    try {
      const m = await fn();
      vibrar(vibracio);
      return m;
    } catch (e) {
      toast(e.message);
      return null;
    } finally {
      App.ocupat = false;
      await pintar();
    }
  }

  App.accions = {
    iniciar() {
      confirmar({
        titol: 'Iniciar el partit?',
        text: p.amistos
          ? 'És un amistós: el marcador només el veus tu i no compta per a la lliga.'
          : 'El partit passarà a estar EN DIRECTE i el marcador es veurà a voleimasters.cat.',
        confirma: 'Iniciar',
        onOk: () => accio(async () => {
          await Store.iniciarPartit(p.id);
          /*
            Just després d'iniciar surt la pantalla de formació, i sense
            això sortia buida: les convocables només es demanaven en
            entrar al partit, quan encara estava programat i no calien.
            L'àrbitre veia «aquest equip no té cap jugadora fitxada» amb
            la plantilla plena, i només es resolia sortint i tornant a
            entrar.
          */
          await Store.carregarConvocables(p.id, true);
          toast(p.amistos ? 'Amistós iniciat' : 'Partit iniciat · en directe a la web');
        }),
      });
    },

    /*
      Mode pista: es queda el marcador, el camp i els botons de punt, i
      s'amaga la resta —barres, historial i accions. Arbitrant amb el
      mòbil a la mà, tot el que no sigui això només fa que sortir al mig.
      Va a <body> perquè ha d'amagar coses de fora de la pantalla, i hi
      queda entre repintats: el sondeig només refà #view.
    */
    modePista() {
      document.body.classList.toggle('mode-pista');
      pintar();
    },

    mesLocal() { return sumar('local'); },
    mesVisitant() { return sumar('visitant'); },
    menysLocal() { restar('local'); },
    menysVisitant() { restar('visitant'); },

    desfer() {
      accio(async () => {
        await Store.desfer(p.id);
        toast('Última acció desfeta');
      });
    },

    canviar() {
      const conv = Store.convocables[p.id];
      const formacioAra = Store.marcadors[p.id]?.formacio;
      if (!conv || !formacioAra || formacioAra.cal_formacio) {
        toast('Primer cal confirmar la formació');
        return;
      }

      /* Es tria primer l'equip, després qui surt i qui entra. Amb dues
         llistes de vint noms en una sola pantalla no s'encerta res amb
         el mòbil a la mà. */
      const ov = $('#overlay');
      let costat = bandes[0];

      const pintarDialeg = () => {
        const equip = costat === 'local' ? p.local : p.visitant;
        const aPista = formacioAra[costat].jugadores.map(j => j.dorsal);
        const banqueta = (conv[costat]?.jugadores || [])
          .filter(j => j.dorsal !== null && !aPista.includes(j.dorsal));

        ov.innerHTML = `
          <div class="sheet">
            <h3>Canvi de jugador</h3>
            <div class="tria-servei" style="margin-bottom:12px">
              ${bandes.map(c => `
                <button class="btn ${c === costat ? 'btn-primary' : 'btn-outline'}"
                        data-costat="${c}">
                  ${esc(equipDe(c).sigles || equipDe(c).nom)}
                </button>`).join('')}
            </div>
            <div class="field">
              <label for="c-surt">Surt de pista</label>
              <select id="c-surt">
                <option value="">— Qui surt —</option>
                ${aPista.map((d, i) => `<option value="${d}">P${i + 1} · #${d}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="c-entra">Entra des de la banqueta</label>
              <select id="c-entra">
                ${banqueta.length
                  ? '<option value="">— Qui entra —</option>'
                    + banqueta.map(j => `<option value="${j.dorsal}">#${j.dorsal} · ${esc(j.nom)}</option>`).join('')
                  : '<option value="">No queda ningú a la banqueta</option>'}
              </select>
            </div>
            <div class="sheet-actions">
              <button class="btn btn-outline" data-tanca="1">Cancel·lar</button>
              <button class="btn btn-primary" data-fer="1"
                      ${banqueta.length ? '' : 'disabled'}>Confirmar</button>
            </div>
          </div>`;
      };

      pintarDialeg();
      ov.hidden = false;

      ov.onclick = async e => {
        if (e.target === ov || e.target.dataset.tanca) {
          ov.hidden = true; ov.innerHTML = ''; return;
        }
        const bandaEl = e.target.closest('[data-costat]');
        if (bandaEl) { costat = bandaEl.dataset.costat; pintarDialeg(); return; }

        if (e.target.dataset.fer) {
          const surt = Number($('#c-surt').value);
          const entra = Number($('#c-entra').value);
          // Cap de les dues ve triada: un canvi mal fet queda a l'acta.
          if (!surt || !entra) { toast('Digues qui surt i qui entra'); return; }
          ov.hidden = true; ov.innerHTML = '';
          accio(async () => {
            await Store.canviarJugadora(p.id, costat, surt, entra);
            toast(`Entra #${entra} per #${surt}`);
          });
        }
      };
    },

    finalitzar() {
      confirmar({
        titol: 'Finalitzar el partit?',
        text: p.amistos
          ? "El resultat quedarà tancat i en tindràs l'acta. No compta per a la lliga."
          : 'El resultat quedarà tancat i comptarà per a la classificació.',
        confirma: 'Finalitzar',
        perill: true,
        onOk: () => accio(async () => {
          await Store.finalitzarPartit(p.id);
          toast('Partit finalitzat');
        }),
      });
    },

    /*
      El codi s'escrivia en un prompt() del navegador: sortia sense estil,
      amb teclat de lletres i sense dir què passava si t'equivocaves.
    */
    demanarCodi() {
      const ov = $('#overlay');
      ov.innerHTML = `
        <div class="sheet">
          <h3>Tinc un codi</h3>
          <p>Les sis xifres que t'ha donat el responsable de l'equip local.</p>
          <input id="codi-arbitre" class="camp-codi" type="text" inputmode="numeric"
                 autocomplete="one-time-code" maxlength="6" placeholder="000000" />
          <p class="ajuda" id="codi-error" hidden></p>
          <div class="sheet-actions">
            <button class="btn btn-outline" data-tanca="1">Cancel·lar</button>
            <button class="btn btn-primary" data-fer="usar">Entrar-hi</button>
          </div>
        </div>`;
      ov.hidden = false;
      const camp = $('#codi-arbitre');
      camp.focus();
      // Només xifres: enganxant-lo de WhatsApp hi poden venir espais.
      camp.oninput = () => { camp.value = camp.value.replace(/\D/g, '').slice(0, 6); };

      ov.onclick = async e => {
        if (e.target === ov || e.target.dataset.tanca) {
          ov.hidden = true; ov.innerHTML = ''; return;
        }
        if (e.target.dataset.fer !== 'usar') return;

        const codi = camp.value.trim();
        const error = $('#codi-error');
        if (codi.length !== 6) {
          error.textContent = 'Són sis xifres.';
          error.hidden = false;
          return;
        }
        e.target.disabled = true;
        try {
          await Store.bescanviarCodiArbitre(p.id, codi);
          ov.hidden = true; ov.innerHTML = '';
          toast('Ja pots portar aquest marcador');
          await navegar();
        } catch (err) {
          error.textContent = err.message;
          error.hidden = false;
          e.target.disabled = false;
        }
      };
    },

    esborrarAmistos() {
      confirmar({
        titol: 'Esborrar l\'amistós?',
        text: 'Se n\'esborra el marcador, l\'historial i l\'acta. No es pot desfer.',
        confirma: 'Esborrar',
        perill: true,
        async onOk() {
          try {
            await Store.esborrarAmistos(p.id);
            toast('Amistós esborrat');
            location.hash = '#/amistosos';
          } catch (e) {
            toast(e.message);
          }
        },
      });
    },

    async generarCodi(boto) {
      boto.disabled = true;
      try {
        const d = await Store.generarCodiArbitre(p.id);
        const ov = $('#overlay');
        ov.innerHTML = `
          <div class="sheet">
            <h3>Codi per a l'àrbitre</h3>
            <p class="codi-gran">${esc(d.codi)}</p>
            <p>Dona-l'hi a qui portarà el marcador. Ell ha d'entrar amb el seu
            compte, obrir aquest partit i prémer «Tinc un codi».</p>
            <p class="ajuda">No es tornarà a ensenyar. Si es perd, se'n genera un
            altre i el d'abans deixa de valer.</p>
            <div class="sheet-actions">
              <button class="btn btn-primary" data-tanca="1">Entesos</button>
            </div>
          </div>`;
        ov.hidden = false;
        ov.onclick = e => {
          if (e.target === ov || e.target.dataset.tanca) { ov.hidden = true; ov.innerHTML = ''; }
        };
      } catch (e) {
        toast(e.message);
      }
      boto.disabled = false;
    },
  };

  /* ---------- Temps morts ---------- */

  /*
    Quants en queden a cada equip. En verd mentre en tinguin i en vermell
    quan ja no: és el que l'àrbitre ha de poder dir de memòria quan un
    equip n'hi demana un altre.
  */
  function marcaTempsMorts(costat) {
    const tm = marcadorActual.temps_morts;
    if (!tm) return '';
    const queden = Math.max(0, (tm.maxim ?? 2) - (tm[costat] ?? 0));
    return `<span class="temps-morts ${queden ? '' : 'cap'}"
                  title="Temps morts que li queden">T${queden}</span>`;
  }

  App.accions.tempsMort = el => {
    const costat = el.dataset.costat;
    const equip = equipDe(costat);
    const tm = marcadorActual.temps_morts || { maxim: 2, local: 0, visitant: 0 };
    const queden = Math.max(0, (tm.maxim ?? 2) - (tm[costat] ?? 0));

    if (!queden) {
      toast(`${equip.nom} ja ha gastat els temps morts del set`);
      return;
    }

    confirmar({
      titol: `Temps mort de ${equip.nom}?`,
      text: `Li ${queden === 1 ? 'queda' : 'queden'} ${queden} `
          + `${queden === 1 ? 'temps mort' : 'temps morts'} en aquest set.`,
      confirma: 'Temps mort',
      async onOk() {
        const m = await accio(() => Store.demanarTempsMort(p.id, costat));
        if (m) rellotgeTempsMort(equip, Math.max(0, (m.temps_morts?.maxim ?? 2)
                                                  - (m.temps_morts?.[costat] ?? 0)));
      },
    });
  };

  /*
    El compte enrere. Trenta segons, i la finestra marxa sola: l'àrbitre
    té les mans ocupades i no ha de tancar res.
  */
  function rellotgeTempsMort(equip, queden) {
    const ov = $('#overlay');
    let segons = 30;

    const pintaRellotge = () => {
      ov.innerHTML = `
        <div class="sheet sheet-set">
          <p class="set-rotul">Temps mort</p>
          <p class="set-punts">${segons}</p>
          <p class="set-equips">${esc(equip.nom)}</p>
          <p class="set-ara">
            ${queden
              ? `Li ${queden === 1 ? 'queda' : 'queden'} ${queden} per a aquest set.`
              : 'No li’n queda cap més en aquest set.'}
          </p>
          <div class="sheet-actions columna">
            <button class="btn btn-outline btn-block" data-tanca="1">Tancar</button>
          </div>
        </div>`;
    };

    pintaRellotge();
    ov.hidden = false;
    vibrar(20);

    const tic = setInterval(() => {
      segons--;
      if (segons <= 0) {
        clearInterval(tic);
        ov.hidden = true;
        ov.innerHTML = '';
        vibrar(40);
        toast('Temps mort acabat');
        return;
      }
      pintaRellotge();
    }, 1000);

    ov.onclick = e => {
      if (e.target !== ov && !e.target.closest('[data-tanca]')) return;
      clearInterval(tic);
      ov.hidden = true;
      ov.innerHTML = '';
    };
  }

  /* ---------- Targetes ---------- */

  /*
    Quatre targetes, i la diferència importa: la vermella costa punt, les
    altres tres no. Es tria equip, qui i quina, en aquest ordre, perquè és
    com ho diu l'àrbitre quan ho canta.
  */
  const TARGETES = [
    { clau: 'groga', nom: 'Groga', detall: 'Advertiment. No costa punt.' },
    { clau: 'vermella', nom: 'Vermella', detall: 'Punt i servei per a l’altre equip.' },
    { clau: 'expulsio', nom: 'Groga i vermella juntes',
      detall: 'Expulsió: fora la resta del set. No costa punt.' },
    { clau: 'desqualificacio', nom: 'Groga i vermella separades',
      detall: 'Desqualificació: fora la resta del partit. No costa punt.' },
  ];

  App.accions.targeta = () => {
    const conv = Store.convocables[p.id];
    let costat = null;

    const ov = $('#overlay');
    const tanca = () => { ov.hidden = true; ov.innerHTML = ''; };

    const triaEquip = () => {
      ov.innerHTML = `
        <div class="sheet">
          <h3>A quin equip?</h3>
          <div class="sheet-llista">
            ${['local', 'visitant'].map(c => `
              <button class="btn btn-outline btn-block" data-equip="${c}">
                ${esc(equipDe(c).nom)}
              </button>`).join('')}
          </div>
          <div class="sheet-actions">
            <button class="btn btn-ghost" data-tanca="1">Deixar-ho estar</button>
          </div>
        </div>`;
    };

    const triaQui = () => {
      const equip = equipDe(costat);
      const jugadores = conv?.[costat]?.jugadores || [];
      ov.innerHTML = `
        <div class="sheet">
          <h3>A qui, de ${esc(equip.nom)}?</h3>
          <div class="sheet-llista">
            ${jugadores.map(j => `
              <button class="btn btn-outline btn-block" data-dorsal="${j.dorsal ?? ''}"
                      data-fitxa="${j.fitxa_id ?? ''}">
                <span class="dorsal-petit">${j.dorsal ?? '–'}</span>
                ${esc(j.nom)} ${esc(j.cognoms || '')}
                ${j.fora ? `<span class="pill pill-cancelat">${esc(j.fora)}</span>` : ''}
              </button>`).join('')}
            <button class="btn btn-outline btn-block" data-banqueta="1">
              Banqueta o cos tècnic
            </button>
          </div>
          <div class="sheet-actions">
            <button class="btn btn-ghost" data-tanca="1">Deixar-ho estar</button>
          </div>
        </div>`;
    };

    const triaTargeta = (qui) => {
      ov.innerHTML = `
        <div class="sheet">
          <h3>Quina targeta?</h3>
          <p class="ajuda">${esc(qui.nom)} · ${esc(equipDe(costat).nom)}</p>
          <div class="sheet-llista">
            ${TARGETES.map(t => `
              <button class="btn btn-outline btn-block targeta-opcio t-${t.clau}"
                      data-targeta="${t.clau}">
                <span class="mostra-targeta" aria-hidden="true"></span>
                <span class="targeta-text">
                  <strong>${esc(t.nom)}</strong>
                  <small>${esc(t.detall)}</small>
                </span>
              </button>`).join('')}
          </div>
          <div class="sheet-actions">
            <button class="btn btn-ghost" data-tanca="1">Deixar-ho estar</button>
          </div>
        </div>`;
    };

    let triat = null;
    triaEquip();
    ov.hidden = false;

    ov.onclick = e => {
      if (e.target === ov || e.target.closest('[data-tanca]')) { tanca(); return; }

      const equip = e.target.closest('[data-equip]');
      if (equip) { costat = equip.dataset.equip; triaQui(); return; }

      const persona = e.target.closest('[data-dorsal], [data-banqueta]');
      if (persona) {
        triat = persona.dataset.banqueta
          ? { nom: 'Banqueta o cos tècnic' }
          : {
              dorsal: persona.dataset.dorsal === '' ? null : Number(persona.dataset.dorsal),
              fitxa_id: persona.dataset.fitxa === '' ? null : Number(persona.dataset.fitxa),
              nom: persona.textContent.trim().replace(/\s+/g, ' '),
            };
        triaTargeta(triat);
        return;
      }

      const quina = e.target.closest('[data-targeta]');
      if (!quina) return;
      const tipus = quina.dataset.targeta;
      tanca();
      accio(async () => {
        await Store.posarTargeta(p.id, {
          costat, tipus,
          dorsal: triat?.dorsal ?? null,
          fitxa_id: triat?.fitxa_id ?? null,
          qui: triat?.nom,
        });
        toast(tipus === 'vermella'
          ? 'Targeta vermella · punt per a l’altre equip'
          : 'Targeta anotada');
      });
    };
  };

  async function sumar(costat) {
    const m = await accio(() => Store.sumarPunt(p.id, costat), { vibracio: 12 });
    if (!m) return;
    if (m.estat === 'finalitzat') toast('Partit finalitzat automàticament');
    else if (m.set_tancat) pantallaSetTancat(m);
    else if (toquenVuitPunts(m)) pantallaCanviDeCamp(m);
    else esperaEntrePunts();
  }

  /*
    Al cinquè set, quan un equip arriba a vuit punts, els equips es
    canvien de camp. Es pregunta en comptes de fer-ho sol: hi ha partits
    on no es fa, i girar la pantalla sense avisar faria que el punt
    següent se n'anés a l'equip equivocat.
  */
  function toquenVuitPunts(m) {
    if (!m.set_decisiu) return false;
    const vuit = Math.max(m.punts.local, m.punts.visitant) === 8
              && Math.min(m.punts.local, m.punts.visitant) < 8;
    return vuit && !campDemanat.has(clauDeSet(m));
  }

  function clauDeSet(m) {
    return `${p.id}-${m.sets.length + 1}`;
  }

  function pantallaCanviDeCamp(m) {
    campDemanat.add(clauDeSet(m));

    const ov = $('#overlay');
    ov.innerHTML = `
      <div class="sheet sheet-set">
        <p class="set-rotul">8 punts</p>
        <p class="set-punts">${m.punts.local} – ${m.punts.visitant}</p>
        <p class="set-ara">Canvi de camp?</p>
        <div class="sheet-actions columna">
          <button class="btn btn-primary btn-block" data-camp="1">
            Sí, canvien de camp
          </button>
          <button class="btn btn-outline btn-block" data-tanca="1">
            No, seguim igual
          </button>
        </div>
      </div>`;
    ov.hidden = false;
    ov.onclick = e => {
      const canvia = e.target.closest('[data-camp]');
      if (!canvia && !(e.target === ov || e.target.closest('[data-tanca]'))) return;
      ov.hidden = true;
      ov.innerHTML = '';
      if (canvia) {
        accio(async () => {
          await Store.canviarCamp(p.id);
          toast('Camp canviat');
        });
      }
    };
  }

  /*
    El set s'ha acabat.

    Abans era un avís que marxava sol, i amb el pavelló fent soroll es
    passava per alt: l'àrbitre seguia marcant punts pensant que era el
    mateix set. Ara s'atura la pantalla, es diu com ha quedat i, com que
    l'últim punt és el que més es prem sense voler, hi ha el botó de
    desfer-lo: el set torna a estar obert tal com estava.
  */
  function pantallaSetTancat(m) {
    const tancat = m.sets[m.sets.length - 1] || { local: 0, visitant: 0 };
    const g = m.sets_guanyats;

    const ov = $('#overlay');
    ov.innerHTML = `
      <div class="sheet sheet-set">
        <p class="set-rotul">Set ${m.sets.length} acabat</p>
        <p class="set-punts">${tancat.local} – ${tancat.visitant}</p>
        <p class="set-equips">${esc(p.local.nom)} · ${esc(p.visitant.nom)}</p>
        <p class="set-ara">
          Ara va el set ${m.set_actual}, amb ${g.local}–${g.visitant} en sets.
        </p>
        <div class="sheet-actions columna">
          <button class="btn btn-primary btn-block" data-tanca="1">
            Començar el set ${m.set_actual}
          </button>
          <button class="btn btn-ghost btn-block" data-desfer="1">
            ${icon('undo', 'icon icon-sm')} Desfer l'últim punt
          </button>
        </div>
      </div>`;
    ov.hidden = false;
    ov.onclick = e => {
      const tanca = e.target === ov || e.target.closest('[data-tanca]');
      const desfer = e.target.closest('[data-desfer]');
      if (!tanca && !desfer) return;
      ov.hidden = true;
      ov.innerHTML = '';
      if (desfer) {
        accio(async () => {
          await Store.desfer(p.id);
          toast('Punt desfet · el set torna a estar obert');
        });
      }
    };
  }

  // Un set tancat o un partit acabat treuen l'espera: ja no hi ha res a
  // protegir i els botons han de tornar de seguida.
  if (!enDirecte) esperaFinsA = 0;

  async function restar(costat) {
    const equip = equipDe(costat);
    const teDosZeros = p.punts.local === 0 && p.punts.visitant === 0;

    /*
      Es diu com quedaria el marcador, que és el que es mira per decidir.
      Amb el set a 0-0 no hi ha cap punt a treure: el que passa llavors és
      que es reobre el set anterior, i val més dir-ho que ensenyar un -1.
    */
    const comQuedaria = p.punts[costat] > 0
      ? `El marcador quedarà ${costat === 'local' ? p.punts.local - 1 : p.punts.local}`
        + `-${costat === 'visitant' ? p.punts.visitant - 1 : p.punts.visitant}.`
      : (teDosZeros && (p.sets || []).length
          ? 'El set està a 0-0: es tornarà a obrir el set anterior.'
          : 'No hi ha cap punt seu per treure.');

    confirmar({
      titol: 'Restar un punt?',
      text: `Estàs segur de restar un punt a ${equip.nom}? ${comQuedaria}`,
      confirma: 'Restar el punt',
      perill: true,
      onOk: () => accio(() => Store.restarPunt(p.id, costat)),
    });
  }

  /* --- Contingut segons l'estat --- */

  /* Les dues pistes, amb la xarxa al mig. El local canvia de banda a
     cada set i el servidor diu a quina és, perquè el que es veu al
     mòbil coincideixi amb el que l'àrbitre té davant. */
  const zonaPista = (enDirecte && formacio && !formacio.cal_formacio) ? (() => {
    return `
      <div class="pistes">
        ${bandes.map((costat, i) => {
          const banda = i === 0 ? 'esquerra' : 'dreta';
          const equip = equipDe(costat);
          return `
            <div class="pista-panell">
              <div class="pista-cap">
                ${potArbitrar ? `
                  <button class="escut-temps" data-accio="tempsMort" data-costat="${costat}"
                          aria-label="Temps mort de ${esc(equip.nom)}"
                          title="Temps mort">${crest(equip)}</button>`
                  : crest(equip)}
                <span class="pista-nom">${esc(equip.sigles || equip.nom)}</span>
                ${marcaTempsMorts(costat)}
                <span class="pista-punts">${p.punts[costat]}</span>
              </div>
              ${avisCompliment(formacio[costat].compliment)}
              ${pistaEquip(formacio[costat], banda, marcadorActual.serveix === costat,
                           marcadorActual.targetes)}
              ${potArbitrar ? `
                <div class="punts-pista">
                  <button class="btn-punt-pista"
                          data-accio="${costat === 'local' ? 'mesLocal' : 'mesVisitant'}">
                    ${icon('plus', 'icon icon-sm')} 1 punt
                  </button>
                  <button class="btn-menys-pista"
                          data-accio="${costat === 'local' ? 'menysLocal' : 'menysVisitant'}"
                          aria-label="Restar un punt">
                    ${icon('minus', 'icon icon-sm')}
                  </button>
                </div>` : ''}
            </div>`;
        }).join('')}
        <div class="xarxa" aria-hidden="true"></div>
      </div>`;
  })() : '';

  const controls = (enDirecte && potArbitrar) ? `
    ${zonaPista}
    <div class="point-controls">
      ${bandes.map(costat => columnaPunts(
        equipDe(costat),
        costat === 'local' ? 'Local' : 'Visitant',
        costat === 'local' ? 'mesLocal' : 'mesVisitant',
        costat === 'local' ? 'menysLocal' : 'menysVisitant',
      )).join('')}
    </div>

    <div class="ref-actions">
      <button class="btn btn-outline" data-accio="desfer" ${marcador?.pot_desfer === false ? 'disabled' : ''}>
        ${icon('undo', 'icon icon-sm')} Desfer
      </button>
      ${formacio && !formacio.cal_formacio ? `
        <button class="btn btn-outline" data-accio="canviar">
          ${icon('users', 'icon icon-sm')} Canvi
        </button>` : ''}
      <button class="btn btn-outline" data-accio="targeta">
        <span class="parell-targetes" aria-hidden="true"><i></i><i></i></span> Targeta
      </button>
      <button class="btn btn-danger" data-accio="finalitzar">
        ${icon('stop', 'icon icon-sm')} Finalitzar
      </button>
    </div>` : '';

  const accioInici = (p.estat === 'programat' && potArbitrar) ? `
    <button class="btn btn-primary btn-block" data-accio="iniciar" style="margin-top:16px;height:58px">
      ${icon('play', 'icon')} Iniciar partit
    </button>
    <div class="note" style="margin-top:12px">
      ${icon('info', 'icon icon-sm')}
      <span>${p.amistos
        ? 'És un <strong>amistós</strong>: el marcador i l\'acta només els veus tu, i no compta per a la lliga.'
        : 'En prémer «Iniciar partit», la web mostrarà el partit com a <strong>EN DIRECTE</strong> i el marcador s\'actualitzarà per a tothom.'}</span>
    </div>` : '';

  /* Qui no pot arbitrar aquest partit veu com demanar-ne el permís, o
     com donar-lo si és el responsable de l'equip local. */
  const zonaCodi = (!potArbitrar && !acabat) ? `
    <div class="card card-pad" style="margin-top:16px">
      ${icon('key', 'icon')}
      <h3 style="font-size:16px;font-weight:800;margin-top:8px">Aquest partit no és teu</h3>
      <p class="page-sub">Si vols arbitrar un partit concret, entra amb el teu compte
      i demana el codi al responsable de l'equip local.</p>
      <button class="btn btn-primary btn-block" data-accio="demanarCodi" style="margin-top:14px">
        Tinc un codi
      </button>
    </div>` : '';

  /* Qui pot donar-lo el veu a part: abans el botó sortia a tothom i a la
     majoria només li tornava un 403. */
/*
     Només abans de començar: un cop el partit roda, qui porta el marcador
     ja el porta, i oferir el codi al mig de la pantalla de punts només fa
     nosa. El títol diu per a qui és: per a qui arbitrarà sense ser àrbitre
     de la lliga.
  */
  const zonaDonarCodi = (p.pot_donar_codi_arbitre && p.estat === 'programat') ? `
    <div class="card card-pad" style="margin-top:16px">
      ${icon('key', 'icon')}
      <h3 style="font-size:16px;font-weight:800;margin-top:8px">Un àrbitre no registrat ha d'arbitrar?</h3>
      <p class="page-sub">Genera un codi de sis xifres i dona-l'hi. Val només per a
      aquest partit i caduca sol.</p>
      <button class="btn btn-outline btn-block" data-accio="generarCodi" style="margin-top:14px">
        Generar un codi
      </button>
    </div>` : '';

  const resum = acabat ? (CuaArbitre.pendents(p.id) ? `
    <div class="note" style="margin-top:16px;border-style:solid">
      ${icon('info', 'icon icon-sm')}
      <span>Partit finalitzat amb resultat <strong>${sg.local}–${sg.visitant}</strong>.
      Encara s'ha d'enviar al servidor: no tanquis la sessió. Els comentaris,
      les conformitats i l'acta sortiran aquí quan s'hagi enviat.</span>
    </div>` : `
    <div class="note" style="margin-top:16px;border-style:solid">
      ${icon('checkCircle', 'icon icon-sm')}
      <span>Partit finalitzat amb resultat <strong>${sg.local}–${sg.visitant}</strong>.
      ${p.amistos ? 'És un amistós: no compta per a la lliga.' : 'El resultat ja consta a la classificació.'}</span>
    </div>
    ${bloqueTancament(p)}`) : '';

  const log = (Store.accions[p.id] || []).slice(0, 40);

  return `
    <div class="ref-header">
      <div class="spread">
        <div>
          <div style="font-size:12px;opacity:.85">
            ${p.amistos ? 'Amistós · no compta per a la lliga'
              : `${esc(p.categoria.nom)}${p.jornada ? ` · Jornada ${p.jornada}` : ''}`}
          </div>
          ${p.pista ? `<div class="ref-meta">${icon('pin', 'icon icon-sm')} ${esc(p.pista)}</div>` : ''}
        </div>
        ${pillEstat(p)}
      </div>

      <div class="scoreboard">
        <div class="sb-team" data-sigles="${esc(equipDe(bandes[0]).sigles || equipDe(bandes[0]).nom)}">
          ${crest(equipDe(bandes[0]), 'crest-lg crest-outline')}
          <div class="sb-name">${esc(equipDe(bandes[0]).nom)}</div>
          <div class="sb-points">${p.punts[bandes[0]]}</div>
        </div>
        <div class="sb-mid">
          <div class="sb-sets">${sg[bandes[0]]} – ${sg[bandes[1]]}</div>
          <div class="sb-setlabel">Sets</div>
          ${enDirecte ? `<div class="sb-setlabel" style="opacity:.7">Set ${numSetActual(p)} · a ${puntsObjectiu(p)}</div>` : ''}
          ${enDirecte && !localEsquerra ? `
            <div class="sb-canviat">${icon('right', 'icon icon-xs')} Local</div>` : ''}
        </div>
        <div class="sb-team" data-sigles="${esc(equipDe(bandes[1]).sigles || equipDe(bandes[1]).nom)}">
          ${crest(equipDe(bandes[1]), 'crest-lg crest-outline')}
          <div class="sb-name">${esc(equipDe(bandes[1]).nom)}</div>
          <div class="sb-points">${p.punts[bandes[1]]}</div>
        </div>
      </div>

      ${tiraSets(p)}
    </div>

    ${avisCuaArbitre(p)}
    ${accioInici}
    ${controls}
    ${zonaCodi}
    ${zonaDonarCodi}
    ${resum}
    ${botoModePista(enDirecte && potArbitrar)}
    ${botonsEquipsAMa(p)}
    ${p.pot_esborrar_amistos ? `
      <button class="btn btn-ghost btn-block" data-accio="esborrarAmistos" style="margin-top:16px">
        ${icon('close', 'icon icon-sm')} Esborrar aquest amistós
      </button>` : ''}

    ${log.length ? `
      <div class="section-title">${icon('history', 'icon icon-sm')} Historial</div>
      <div class="card">
        <div class="log">
          ${log.map(l => `
            <div class="log-item">
              <span class="log-badge">${badgeLog(l.tipus)}</span>
              <span>${esc(l.text || '')}</span>
              <span class="log-time">${esc(formatHora(l.creada_a))}</span>
            </div>`).join('')}
        </div>
      </div>` : ''}`;
}

/* =========================================================
   TANCAR EL PARTIT
   =========================================================
   Comentaris, la conformitat dels dos equips i l'acta. Surt
   quan el partit ja s'ha acabat.

   Al pavelló, la capitana ve a la taula i dona la conformitat
   al mòbil de l'àrbitre. Per això l'àrbitre pot recollir-la —
   però a l'acta consta que la va recollir ell, que no és el
   mateix que si signa des del seu propi compte.
   ========================================================= */

function bloqueTancament(p) {
  const comentaris = Store.comentaris[p.id] || [];
  const firmes = Store.firmes[p.id] || p.firmes || [];
  const potArbitrar = Store.potArbitrar(p);

  const haSignat = equipId => firmes.some(f => f.equip_id === equipId);
  const totSignat = haSignat(p.local.id) && haSignat(p.visitant.id);

  App.accions.comentar = async boto => {
    const text = $('#c-comentari').value.trim();
    if (!text) { toast('Escriu alguna cosa'); return; }

    boto.disabled = true;
    try {
      await Store.comentar(p.id, text);
      toast('Comentari afegit');
      pintar();
    } catch (e) {
      toast(e.message);
      boto.disabled = false;
    }
  };

  App.accions.conformitat = el => {
    const equipId = Number(el.dataset.equip);
    const nom = equipId === p.local.id ? p.local.nom : p.visitant.nom;

    confirmar({
      titol: `Conformitat de ${nom}?`,
      text: 'Un cop donada no es pot desfer. Assegura\'t que qui respon '
          + 'per l\'equip ha vist el resultat.',
      confirma: 'Donar conformitat',
      async onOk() {
        try {
          await Store.donarConformitat(p.id, equipId);
          toast(`${nom} hi està conforme`);
          pintar();
        } catch (e) {
          toast(e.message);
        }
      },
    });
  };

  const filaEquip = equip => {
    const firma = firmes.find(f => f.equip_id === equip.id);
    return `
      <div class="fila-conformitat">
        <div class="team-cell">
          ${crest(equip)}
          <span>${esc(equip.nom)}</span>
        </div>
        ${firma ? `
          <div class="conforme">
            ${icon('checkCircle', 'icon icon-sm')}
            <div>
              <strong>Conforme</strong>
              <div class="ajuda">
                ${esc(firma.capita || firma.autor || '')}
                ${firma.recollida_arbitre
                  ? " · recollida per l'àrbitre" + (firma.autor ? ' ' + esc(firma.autor) : '')
                  : ''}
              </div>
            </div>
          </div>`
        : potArbitrar ? `
          <button class="btn btn-outline" data-accio="conformitat" data-equip="${equip.id}">
            Donar conformitat
          </button>`
        : '<span class="pill pill-soft">Pendent</span>'}
      </div>`;
  };

  return `
    <div class="section-title">${icon('checkCircle', 'icon icon-sm')} Conformitat dels equips</div>
    <div class="card card-pad">
      ${filaEquip(p.local)}
      ${filaEquip(p.visitant)}
      ${!totSignat ? `
        <p class="ajuda" style="margin-top:10px">
          Mentre en falti alguna, l'acta surt marcada com a no definitiva.
        </p>` : ''}
    </div>

    <div class="section-title">${icon('news', 'icon icon-sm')} Comentaris</div>
    <div class="card card-pad">
      ${comentaris.length ? comentaris.map(c => `
        <div class="comentari">
          <div class="comentari-cap">
            <strong>${esc(c.equip || 'Àrbitre')}</strong>
            ${c.autor ? `<span class="ajuda">${esc(c.autor)}</span>` : ''}
          </div>
          <p>${esc(c.text)}</p>
        </div>`).join('')
      : '<p class="ajuda">Cap comentari.</p>'}

      <div class="field" style="margin-top:12px">
        <label for="c-comentari">Afegir-ne un</label>
        <textarea id="c-comentari" rows="3"
                  placeholder="Incidències, retards, material…"></textarea>
      </div>
      <button class="btn btn-outline btn-block" data-accio="comentar">Afegir comentari</button>
    </div>

    ${(() => {
      const url = Store.actaUrl(p.id);
      if (!url) {
        return `
          <div class="note" style="margin-top:16px">
            ${icon('info', 'icon icon-sm')}
            <span>L'acta en PDF la genera el servidor, i aquesta còpia no en té.
            Amb la lliga en marxa es baixa des d'aquí amb tot el que hi ha a
            sobre: qui va jugar a cada set, els canvis, els comentaris i les
            conformitats.</span>
          </div>`;
      }
      return `
        <a class="btn btn-primary btn-block" href="${url}"
           style="margin-top:16px;height:52px" download>
          ${icon('download', 'icon icon-sm')} Descarregar l'acta (PDF)
        </a>
        ${!totSignat ? `
          <p class="ajuda" style="text-align:center;margin-top:8px">
            Es pot descarregar igualment; hi constarà que falta alguna conformitat.
          </p>` : ''}`;
    })()}`;
}


/* =========================================================
   FORMACIÓ D'UN SET
   =========================================================
   Surt en començar el partit i abans de cada set. Les sis es
   trien de la plantilla fitxada, en ordre de rotació: la
   primera és qui obre a la P1.
   ========================================================= */

/* Què s'ha triat, mentre no es desa. Es perd en canviar de pantalla,
   que és el que volem: la formació bona és la que hi ha al servidor. */
let formacioTriada = { local: [], visitant: [] };
/* Sets on ja s'ha preguntat el canvi de camp dels vuit punts. */
const campDemanat = new Set();

let serveixTriat = null;

/*
  Quin equip té l'àrbitre a mà esquerra. La pantalla es dibuixa com el
  que es té davant, i si no es pregunta s'agafa que el local és a
  l'esquerra: quan no ho és, els botons de sumar queden canviats de banda
  i el punt acaba a l'equip que no toca.
*/
let esquerraTriada = null;

function viewFormacio(p, convocables) {
  const setNumero = numSetActual(p);
  /*
    Al primer set es pregunta el camp i el servei perquè ve del sorteig.
    A l'últim set possible n'hi ha un altre, i per això es torna a
    preguntar: fins ara s'arrossegava el camp del set anterior i qui
    sacava sortia del que tocava per torn, que al cinquè no val.
  */
  const decisiu = Store.marcadors[p.id]?.set_decisiu === true;
  const hiHaSorteig = setNumero === 1 || decisiu;

  App.accions = {
    triarJugadora(el) {
      const costat = el.dataset.costat;
      const dorsal = Number(el.dataset.dorsal);
      const triades = formacioTriada[costat];
      const on = triades.indexOf(dorsal);

      if (on >= 0) triades.splice(on, 1);
      else if (triades.length < 6) triades.push(dorsal);
      else { toast('Ja n\'hi ha sis. Treu-ne una abans.'); return; }

      pintar();
    },

    triarServei(el) { serveixTriat = el.dataset.serveix; pintar(); },

    triarEsquerra(el) { esquerraTriada = el.dataset.esquerra; pintar(); },

    async desarFormacio(boto) {
      for (const costat of ['local', 'visitant']) {
        if (formacioTriada[costat].length !== 6) {
          toast(`Falten jugadors a ${costat === 'local' ? p.local.nom : p.visitant.nom}`);
          return;
        }
      }
      if (hiHaSorteig && !esquerraTriada) { toast("Digues quin equip tens a l'esquerra"); return; }
      if (hiHaSorteig && !serveixTriat) { toast('Digues qui saca primer'); return; }

      /*
        Si la pista no compleix la regla de categories, es diu abans de
        confirmar-ho i es deixa triar. No es bloqueja: un equip pot no
        tenir ningú més a la banqueta, i llavors juga com pot. El que no
        pot passar és que se n'assabenti quan ja està fet.
      */
      const problemes = incompliments(p, convocables);
      if (problemes.length) {
        confirmar({
          titol: 'La pista no compleix la regla',
          llista: problemes,
          text: 'Pots canviar-ho, o seguir igualment si l\'equip no té ningú '
              + 'més. Quedarà escrit a l\'acta.',
          confirma: 'Seguir igualment',
          cancela: 'Canviar-ho',
          perill: true,
          onOk: () => enviarFormacio(boto),
        });
        return;
      }

      await enviarFormacio(boto);
    },
  };

  async function enviarFormacio(boto) {
    boto.disabled = true;
    boto.textContent = 'Desant…';
    try {
      const dades = {
        set_numero: setNumero,
        local: formacioTriada.local,
        visitant: formacioTriada.visitant,
      };
      if (serveixTriat) dades.serveix = serveixTriat;
      if (esquerraTriada) dades.local_a_esquerra = esquerraTriada === 'local';

      await Store.desarFormacio(p.id, dades);
      formacioTriada = { local: [], visitant: [] };
      serveixTriat = null;
      esquerraTriada = null;
      toast('Formació confirmada');
      await navegar();
    } catch (e) {
      toast(e.message);
      boto.disabled = false;
      boto.textContent = 'Confirmar formació';
    }
  }

  const bloc = costat => {
    const equip = costat === 'local' ? p.local : p.visitant;
    const totes = (convocables?.[costat]?.jugadores || []).filter(j => j.dorsal !== null);
    const triades = formacioTriada[costat];

    return `
      <div class="card card-pad">
        <div class="spread">
          <div class="team-cell">
            ${crest(equip)}
            <strong>${esc(equip.nom)}</strong>
          </div>
          <span class="pill ${triades.length === 6 ? 'pill-primary' : 'pill-soft'}">
            ${triades.length}/6
          </span>
        </div>

        ${totes.length ? `
          <div class="graella-dorsals">
            ${totes.map(j => {
              const ordre = triades.indexOf(j.dorsal);
              return `
                <button class="tria-dorsal ${ordre >= 0 ? 'triat' : ''}"
                        data-accio="triarJugadora"
                        data-costat="${costat}" data-dorsal="${j.dorsal}">
                  ${ordre >= 0 ? `<span class="tria-dorsal-ordre">P${ordre + 1}</span>` : ''}
                  <span class="tria-dorsal-num">${j.dorsal}</span>
                  <span class="tria-dorsal-nom">${esc(j.nom)}</span>
                  ${j.es_capita ? '<span class="tria-dorsal-cap">C</span>' : ''}
                  ${marquesJugadora(j)}
                </button>`;
            }).join('')}
          </div>
          <p class="ajuda" style="margin-top:10px">
            Toca'ls en l'ordre de rotació. El primer és qui obre a la P1.
          </p>`
          : `<p class="ajuda">Aquest equip encara no té cap jugador fitxat amb dorsal.
             Fins que la coordinació no ompli la plantilla, aquest partit no es pot
             arbitrar amb formació.</p>`}
      </div>`;
  };

  return `
    <div class="page-head">
      <span class="pill pill-yellow">Set ${setNumero}</span>
      <h2 class="page-title">Formació</h2>
      <p class="page-sub">Qui surt a pista i en quin ordre roten.</p>
    </div>

    ${bloc('local')}
    ${bloc('visitant')}

    ${decisiu ? `
      <div class="note note-avis" style="margin-bottom:12px">
        ${icon('alert', 'icon icon-sm')}
        <span>Últim set: hi torna a haver <strong>sorteig de camp i servei</strong>.
        Pregunta-ho i posa-ho aquí.</span>
      </div>` : ''}

    ${hiHaSorteig ? `
      <div class="card card-pad">
        <h3 class="titol-bloc">Quin equip tens a l'esquerra?</h3>
        <p class="ajuda" style="margin-bottom:10px">
          Mira el camp des d'on ets. La pantalla es posarà igual, i així
          el botó de sumar sempre cau sota l'equip que ha fet el punt.
        </p>
        <div class="tria-servei">
          ${['local', 'visitant'].map(c => `
            <button class="btn ${esquerraTriada === c ? 'btn-primary' : 'btn-outline'}"
                    data-accio="triarEsquerra" data-esquerra="${c}">
              ${esc(c === 'local' ? p.local.nom : p.visitant.nom)}
            </button>`).join('')}
        </div>
      </div>

      <div class="card card-pad" style="margin-top:12px">
        <h3 class="titol-bloc">Qui saca ${decisiu ? 'en aquest set' : 'primer'}?</h3>
        <div class="tria-servei">
          ${['local', 'visitant'].map(c => `
            <button class="btn ${serveixTriat === c ? 'btn-primary' : 'btn-outline'}"
                    data-accio="triarServei" data-serveix="${c}">
              ${esc(c === 'local' ? p.local.nom : p.visitant.nom)}
            </button>`).join('')}
        </div>
      </div>` : `
      <div class="note">
        ${icon('info', 'icon icon-sm')}
        <span>Els equips han canviat de camp. Comença sacant qui no ho va fer
        al set anterior.</span>
      </div>`}

    <button class="btn btn-primary btn-block" data-accio="desarFormacio"
            style="margin-top:16px;height:54px">
      Confirmar formació
    </button>
    ${botonsEquipsAMa(p)}`;
}


/* =========================================================
   LA PISTA
   =========================================================
   Les sis posicions com es veuen de veritat, amb la xarxa al
   mig de la pantalla. Així l'àrbitre no ha de traduir res: el
   que veu al mòbil és el que té davant.

   L'ordre que arriba del servidor és el de rotació: la primera
   és la P1, que és qui saca.
   ========================================================= */

/* Quina casella de la graella ocupa cada posició, segons la banda.
   La P1 (qui saca) és sempre al fons a la dreta de la seva pista. */
/*
   On va cada posició dins del panell de l'equip.

   La graella té DUES columnes i s'omple per files, així que la llista va
   de dalt a baix i d'esquerra a dreta. Abans estava escrita com si
   s'omplís per columnes, i el resultat barrejava la fila de xarxa amb la
   de fons: al panell esquerre, la primera columna sortia 5-1-3 quan la
   fila de darrere és 5-6-1.

   Amb la xarxa al mig de la pantalla, cada equip la té a un costat:

     Equip de l'esquerra           Equip de la dreta
     (xarxa a la seva dreta)       (xarxa a la seva esquerra)

        P5 | P4                       P2 | P1
        P6 | P3                       P3 | P6
        P1 | P2                       P4 | P5

   Qui saca és sempre la P1, i per això surt a baix a l'esquerra en un
   panell i a dalt a la dreta a l'altre: els dos equips es miren de cara,
   i el racó de servei de cadascun cau a la diagonal contrària.
*/
const CASELLES_PISTA = {
  esquerra: [5, 4, 6, 3, 1, 2],
  dreta:    [2, 1, 3, 6, 4, 5],
};

/*
  Les sis de pista. Si algú porta una targeta, es veu: la sanció és
  personal i val per a tot el partit, i l'àrbitre ha de poder saber qui
  ja en té una sense anar a buscar l'acta.
*/
function pistaEquip(dades, banda, serveix, targetes = []) {
  const jugadores = dades.jugadores || [];
  if (!jugadores.length) return '<div class="pista-buida">Sense formació</div>';

  const caselles = CASELLES_PISTA[banda].map(posicio => {
    // La posició P1 és jugadores[0], la P2 jugadores[1]…
    const j = jugadores[posicio - 1];
    if (!j) return '<div class="pista-casella"></div>';

    const sacant = serveix && posicio === 1;
    const marques = [
      j.genere === 'dona' ? '♀' : '',
      j.menor_30 === true ? '<30' : '',
    ].filter(Boolean).join(' ');

    return `
      <div class="pista-casella ${sacant ? 'saca' : ''}">
        <span class="pista-pos">P${posicio}</span>
        <span class="pista-dorsal">${j.dorsal}${marquesTargetes(targetes, dades.equip_id, j.dorsal)}</span>
        ${marques ? `<span class="pista-marques">${marques}</span>` : ''}
        ${sacant ? '<span class="pista-pilota">🏐</span>' : ''}
      </div>`;
  }).join('');

  return `<div class="pista">${caselles}</div>`;
}

/** Les targetes que ja porta aquest dorsal, com a quadradets de color. */
function marquesTargetes(targetes, equipId, dorsal) {
  return (targetes || [])
    .filter(t => t.equip_id === equipId && t.dorsal === dorsal)
    .map(t => `<span class="marca-targeta ${t.tipus}" title="${esc(t.nom_tipus || t.tipus)}"></span>`)
    .join('');
}

/**
 * Avís de la regla de categories. Només informa: qui decideix és
 * l'àrbitre, que és qui té les fitxes a la taula.
 */
/**
 * Les marques que decideixen la regla de pista: dona i menor de 30.
 *
 * Surten també en triar la formació, no només un cop a pista. Havent-hi
 * un màxim de menors i un mínim de dones, triar sis a cegues i
 * assabentar-se'n després obligava a desfer-ho tot.
 */
/**
 * Què no quadra de les sis triades, en paraules.
 *
 * El servidor ho torna a mirar quan la formació ja està desada; aquí es
 * calcula amb el que hi ha a la pantalla per poder-ho dir ABANS, que és
 * quan encara es pot canviar.
 */
function incompliments(p, convocables) {
  const r = Store.regles || {};
  const max = r.maxMenors30;
  const min = r.minDones;
  if ((max === null || max === undefined) && (min === null || min === undefined)) return [];

  const problemes = [];
  for (const costat of ['local', 'visitant']) {
    const totes = convocables?.[costat]?.jugadores || [];
    const sis = formacioTriada[costat]
      .map(d => totes.find(j => j.dorsal === d))
      .filter(Boolean);
    if (sis.length !== 6) continue;

    const equip = costat === 'local' ? p.local.nom : p.visitant.nom;
    const menors = sis.filter(j => j.menor_30 === true).length;
    const dones = sis.filter(j => j.genere === 'dona').length;
    const senseData = sis.filter(j => j.menor_30 === null).length;

    if (max !== null && max !== undefined && menors > max) {
      problemes.push(`${equip}: ${menors} ${menors === 1 ? 'menor' : 'menors'}`
        + ` de 30 a pista, i el màxim és ${max}.`);
    }
    if (min !== null && min !== undefined && dones < min) {
      problemes.push(`${equip}: ${dones} ${dones === 1 ? 'dona' : 'dones'}`
        + ` a pista, i el mínim és ${min}.`);
    }
    if (senseData) {
      problemes.push(`${equip}: ${senseData} ${senseData === 1 ? 'jugadora' : 'jugadores'}`
        + ' sense data de naixement a la fitxa.');
    }
  }
  return problemes;
}

/** El botó que entra i surt del mode pista. */
function botoModePista(mostrar) {
  if (!mostrar) return '';
  const fixat = document.body.classList.contains('mode-pista');
  return `
    <button class="boto-flotant" data-accio="modePista"
            aria-label="${fixat ? 'Sortir del mode pista' : 'Només el camp i els punts'}">
      ${icon(fixat ? 'contraure' : 'expandir')}
    </button>`;
}

function marquesJugadora(j) {
  const marques = [
    j.genere === 'dona' ? '♀' : '',
    j.menor_30 === true ? '&lt;30' : '',
  ].filter(Boolean);
  return marques.length
    ? `<span class="tria-dorsal-marques">${marques.join(' ')}</span>`
    : '';
}

function avisCompliment(compliment) {
  if (!compliment || !compliment.aplica) return '';

  const trossos = [];
  if (compliment.max_menors_30 !== null) {
    trossos.push(`&lt;30: ${compliment.menors_30}/${compliment.max_menors_30}`);
  }
  if (compliment.min_dones !== null) {
    trossos.push(`Dones: ${compliment.dones}/${compliment.min_dones}`);
  }
  if (compliment.sense_dades) {
    trossos.push(`${compliment.sense_dades} sense data de naixement`);
  }

  return `
    <div class="compliment ${compliment.compleix ? 'ok' : 'malament'}">
      ${trossos.join(' · ')}
    </div>`;
}

function columnaPunts(equip, etiqueta, accioMes, accioMenys) {
  return `
    <div class="point-col">
      <div class="point-col-name">${esc(etiqueta)}</div>
      <button class="btn-point" data-accio="${accioMes}">
        ${icon('plus')} ${esc(equip.sigles || '')}
      </button>
      <button class="btn-minus" data-accio="${accioMenys}">
        ${icon('minus', 'icon icon-sm')} Restar punt
      </button>
    </div>`;
}

function badgeLog(tipus) {
  return {
    punt: '+1', correccio: '−1', set: 'S',
    inici: '▶', final: '■', comentari: '💬',
  }[tipus] || '·';
}

function vibrar(ms) {
  if (navigator.vibrate) navigator.vibrate(ms);
}


/* =========================================================
   AMISTOSOS
   =========================================================
   Un partit entre dos equips de la lliga que no compta per a
   res: serveix per aprofitar el marcador, la formació i l'acta.
   No surt a cap llista, no avisa ningú i només el veu qui l'ha
   creat (i el suplent a qui doni un codi).
   ========================================================= */

async function carregarAmistosos() {
  if (!Store.usuari) return;
  await Store.carregarAmistosos();
}

function viewAmistosos() {
  if (!Store.usuari) return viewLogin();

  renderTopbar({ titol: 'Partits amistosos', enrere: '#/partits' });
  renderTabbar('partits');

  const potCrear = Store.potCrearAmistosos();
  const llista = Store.amistosos.map(p => Store.partit(p.id) || p);

  /*
    Esborrar-los des d'aquí i no només des de dins del partit: un amistós a
    mig jugar que no s'acabarà es queda per sempre a la llista, i entrar-hi
    per treure'l és el camí llarg.
  */
  App.accions = {
    esborrarAmistosDeLaLlista(el) {
      const idAmistos = Number(el.dataset.partit);
      const p = llista.find(x => x.id === idAmistos);
      const nom = p ? `${p.local.nom} – ${p.visitant.nom}` : 'aquest amistós';
      confirmar({
        titol: 'Esborrar l\'amistós?',
        text: `${nom}. Se n'esborra el marcador, l'historial i l'acta, encara que `
            + 'estigui a mitges. No es pot desfer.',
        confirma: 'Esborrar',
        perill: true,
        async onOk() {
          try {
            await Store.esborrarAmistos(idAmistos);
            toast('Amistós esborrat');
            pintar();
          } catch (e) { toast(e.message); }
        },
      });
    },
  };

  return `
    <div class="page-head">
      <span class="pill pill-yellow">Amistosos</span>
      <h2 class="page-title">Partits amistosos</h2>
      <p class="page-sub">El marcador i l'acta per a un partit que no compta per a la lliga.
      No surt enlloc: només el veus tu.</p>
    </div>

    ${potCrear ? `
      <button class="btn btn-primary btn-block" data-anar="#/amistosos/nou" style="margin-top:6px">
        ${icon('plus', 'icon icon-sm')} Nou amistós
      </button>` : ''}

    <div class="section-title">${icon('calendar', 'icon icon-sm')} Els teus amistosos</div>
    <div class="stack">
      ${llista.length
        ? llista.map(p => `
          <div class="amistos-fila">
            ${filaPartit(p, `#/arbitre/partit/${p.id}`)}
            ${p.creat_per === Store.usuari?.id ? `
              <button class="icon-btn boto-no amistos-treure" data-accio="esborrarAmistosDeLaLlista"
                      data-partit="${p.id}" aria-label="Esborrar l'amistós"
                      title="Esborrar l'amistós">${icon('close')}</button>` : ''}
          </div>`).join('')
        : '<p class="empty">Encara no n\'has fet cap.</p>'}
    </div>`;
}

/** Avui, a l'hora d'aquí: toISOString() donaria el dia d'UTC. */
function avuiLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/* ---------- Jugadores escrites a mà ----------
   Un equip que no és de la lliga: el nom i, per a cada jugadora, dorsal,
   nom i les dues marques que mira la regla de pista (dona i menor de 30).
   Sis com a mínim, que són les de pista. */

const JUGADORES_MINIMES = 6;

function jugadoresBuides(n = JUGADORES_MINIMES) {
  return Array.from({ length: n }, () => ({ dorsal: '', nom: '', dona: false, menor30: false }));
}

/** L'editor d'un equip a mà. `clau` distingeix els dos de la mateixa pantalla. */
function editorEquipAMa(clau, equip) {
  return `
    <div class="field">
      <label for="ma-nom-${clau}">Nom de l'equip</label>
      <input id="ma-nom-${clau}" type="text" maxlength="120" value="${esc(equip.nom)}" placeholder="CV Sant Cugat" />
    </div>
    <div class="jugadores-a-ma" data-clau="${clau}">
      <div class="jugadora-a-ma capcal" aria-hidden="true">
        <span>Dorsal</span><span>Nom</span><span></span>
      </div>
      ${equip.jugadores.map((j, i) => `
        <div class="jugadora-a-ma" data-i="${i}">
          <input type="number" inputmode="numeric" min="0" max="199" data-camp="dorsal"
                 value="${esc(String(j.dorsal))}" aria-label="Dorsal" />
          <input type="text" maxlength="120" data-camp="nom" value="${esc(j.nom)}"
                 placeholder="Nom" aria-label="Nom" />
          <button class="icon-btn ghost" data-accio="treureJugadoraAMa" data-clau="${clau}" data-i="${i}"
                  aria-label="Treure-la">${icon('close', 'icon icon-sm')}</button>
          <div class="tria-posicions jugadora-marques">
            <label class="casella"><input type="checkbox" data-camp="dona" ${j.dona ? 'checked' : ''} /> Dona</label>
            <label class="casella"><input type="checkbox" data-camp="menor30" ${j.menor30 ? 'checked' : ''} /> Menor de 30</label>
          </div>
        </div>`).join('')}
    </div>
    <button class="btn btn-outline btn-block" data-accio="afegirJugadoraAMa" data-clau="${clau}" style="margin-top:10px">
      ${icon('plus', 'icon icon-sm')} Afegir jugador
    </button>`;
}

/** Llegeix el que hi ha escrit a la pantalla, abans de repintar-la. */
function llegirEquipAMa(clau, equip) {
  const nom = $(`#ma-nom-${clau}`);
  if (!nom) return;
  equip.nom = nom.value;
  document.querySelectorAll(`.jugadores-a-ma[data-clau="${clau}"] .jugadora-a-ma[data-i]`).forEach(fila => {
    const j = equip.jugadores[Number(fila.dataset.i)];
    if (!j) return;
    j.dorsal = fila.querySelector('[data-camp="dorsal"]').value;
    j.nom = fila.querySelector('[data-camp="nom"]').value;
    j.dona = fila.querySelector('[data-camp="dona"]').checked;
    j.menor30 = fila.querySelector('[data-camp="menor30"]').checked;
  });
}

/** Comprova i converteix per a l'API. Llança un Error amb el que falla. */
function equipAMaPerEnviar(equip, quin) {
  const nom = equip.nom.trim();
  if (!nom) throw new Error(`Posa el nom de l'equip ${quin}`);
  const jugadores = equip.jugadores
    .filter(j => String(j.dorsal).trim() !== '' || j.nom.trim() !== '')
    .map(j => {
      const dorsal = Number(j.dorsal);
      if (!j.nom.trim()) throw new Error(`A ${nom} hi ha un dorsal sense nom`);
      if (String(j.dorsal).trim() === '' || !Number.isInteger(dorsal) || dorsal < 0 || dorsal > 199) {
        throw new Error(`${j.nom.trim()} (${nom}) necessita un dorsal del 0 al 199`);
      }
      return { dorsal, nom: j.nom.trim(), genere: j.dona ? 'dona' : 'home', menor_30: j.menor30 };
    });
  const repetit = jugadores.find((j, i) => jugadores.findIndex(k => k.dorsal === j.dorsal) !== i);
  if (repetit) throw new Error(`A ${nom} el dorsal ${repetit.dorsal} està repetit`);
  if (jugadores.length < JUGADORES_MINIMES) {
    throw new Error(`A ${nom} hi ha d'haver com a mínim ${JUGADORES_MINIMES} jugadors`);
  }
  return { nom, jugadores };
}

/* ---------- Crear un amistós ---------- */

let nouAmistos = null;

async function carregarNouAmistos() {
  if (!Store.usuari) return;
  if (!Store.equipsAmistos.length) await Store.carregarEquipsAmistos();
  if (!nouAmistos) {
    const bandol = () => ({ mode: 'lliga', equip_id: '', nom: '', jugadores: jugadoresBuides() });
    nouAmistos = { local: bandol(), visitant: bandol(), data: avuiLocal(), pista: '' };
  }
}

function viewNouAmistos() {
  if (!Store.usuari) return viewLogin();
  renderTopbar({ titol: 'Nou amistós', enrere: '#/amistosos', accions: false });
  renderTabbar(null);
  if (!nouAmistos) return viewNoTrobat();

  const estat = nouAmistos;
  const llegir = () => {
    for (const costat of ['local', 'visitant']) {
      const b = estat[costat];
      if (b.mode === 'lliga') {
        const sel = $(`#am-equip-${costat}`);
        if (sel) b.equip_id = sel.value;
      } else {
        llegirEquipAMa(costat, b);
      }
    }
    if ($('#am-data')) estat.data = $('#am-data').value;
    if ($('#am-pista')) estat.pista = $('#am-pista').value;
  };

  App.accions = {
    modeBandol(el) {
      llegir();
      estat[el.dataset.costat].mode = el.dataset.mode;
      pintar();
    },
    afegirJugadoraAMa(el) {
      llegir();
      estat[el.dataset.clau].jugadores.push(...jugadoresBuides(1));
      pintar();
    },
    treureJugadoraAMa(el) {
      llegir();
      estat[el.dataset.clau].jugadores.splice(Number(el.dataset.i), 1);
      pintar();
    },
    async crearAmistos(boto) {
      llegir();
      const dades = {};
      try {
        for (const costat of ['local', 'visitant']) {
          const b = estat[costat];
          if (b.mode === 'lliga') {
            if (!b.equip_id) throw new Error(`Tria l'equip ${costat}`);
            dades[costat] = { equip_id: Number(b.equip_id) };
          } else {
            dades[costat] = equipAMaPerEnviar(b, costat);
          }
        }
        if (dades.local.equip_id && dades.local.equip_id === dades.visitant.equip_id) {
          throw new Error('Un equip no pot jugar contra ell mateix');
        }
      } catch (e) {
        toast(e.message);
        return;
      }
      if (estat.data) dades.data = estat.data;
      if (estat.pista.trim()) dades.pista = estat.pista.trim();

      boto.disabled = true;
      try {
        const partit = await Store.crearAmistos(dades);
        nouAmistos = null;
        toast('Amistós creat');
        location.hash = `#/arbitre/partit/${partit.id}`;
      } catch (e) {
        toast(e.message);
        boto.disabled = false;
      }
    },
  };

  const grups = [];
  for (const e of Store.equipsAmistos) {
    let g = grups.find(x => x.id === e.categoria.id);
    if (!g) grups.push(g = { id: e.categoria.id, nom: e.categoria.nom, equips: [] });
    g.equips.push(e);
  }

  const bloc = (costat, titol) => {
    const b = estat[costat];
    return `
      <div class="section-title">${icon('shield', 'icon icon-sm')} ${titol}</div>
      <div class="card card-pad">
        <div class="tria-servei" style="margin-bottom:12px">
          <button class="btn ${b.mode === 'lliga' ? 'btn-primary' : 'btn-outline'}"
                  data-accio="modeBandol" data-costat="${costat}" data-mode="lliga">De la lliga</button>
          <button class="btn ${b.mode === 'ma' ? 'btn-primary' : 'btn-outline'}"
                  data-accio="modeBandol" data-costat="${costat}" data-mode="ma">Escriure'l a mà</button>
        </div>
        ${b.mode === 'lliga' ? `
          <div class="field">
            <label for="am-equip-${costat}">Equip</label>
            <select id="am-equip-${costat}">
              <option value="">— Tria un equip —</option>
              ${grups.map(g => `
                <optgroup label="${esc(g.nom)}">
                  ${g.equips.map(e => `<option value="${e.id}" ${String(e.id) === String(b.equip_id) ? 'selected' : ''}>${esc(e.nom)}</option>`).join('')}
                </optgroup>`).join('')}
            </select>
          </div>
          <p class="ajuda" style="margin:0">Les jugadores surten de la seva plantilla.</p>`
          : editorEquipAMa(costat, b)}
      </div>`;
  };

  return `
    <div class="page-head">
      <span class="pill pill-yellow">Amistós</span>
      <h2 class="page-title">Nou amistós</h2>
      <p class="page-sub">No compta per a la lliga ni surt a cap llista. Cada equip pot ser
      de la lliga o escrit a mà.</p>
    </div>

    ${bloc('local', 'Local')}
    ${bloc('visitant', 'Visitant')}

    <div class="section-title">${icon('calendar', 'icon icon-sm')} Quan i on</div>
    <div class="card card-pad">
      <div class="field">
        <label for="am-data">Dia</label>
        <input id="am-data" type="date" value="${esc(estat.data)}" />
      </div>
      <div class="field" style="margin-bottom:0">
        <label for="am-pista">Pista (opcional)</label>
        <input id="am-pista" type="text" maxlength="150" value="${esc(estat.pista)}" placeholder="On es juga" />
      </div>
    </div>

    <button class="btn btn-primary btn-block" data-accio="crearAmistos" style="margin-top:16px;height:54px">
      Crear i obrir el marcador
    </button>`;
}

/* ---------- Canviar un equip escrit a mà ----------
   Si arriba algú tard o hi ha un nom mal escrit. Qui ja ha sortit a
   pista no es pot treure: l'acta el cita. */

let equipEditant = null;

async function carregarEditarEquipAMa(param) {
  const [id, costat] = String(param).split('/');
  await Store.carregarPartit(id);
  const conv = await Store.carregarConvocables(id, true);
  const p = Store.partit(id);
  const equip = p?.[costat];
  equipEditant = {
    id: Number(id), costat,
    nom: equip?.nom || '',
    jugadores: (conv[costat]?.jugadores || []).map(j => ({
      dorsal: j.dorsal, nom: j.nom, dona: j.genere === 'dona', menor30: j.menor_30 === true,
    })),
  };
}

function viewEditarEquipAMa(param) {
  const [id] = String(param).split('/');
  renderTopbar({ titol: 'Jugadors', enrere: `#/arbitre/partit/${id}`, accions: false });
  renderTabbar(null);
  const e = equipEditant;
  if (!e || e.id !== Number(id)) return viewNoTrobat();

  App.accions = {
    afegirJugadoraAMa() {
      llegirEquipAMa('ed', e);
      e.jugadores.push(...jugadoresBuides(1));
      pintar();
    },
    treureJugadoraAMa(el) {
      llegirEquipAMa('ed', e);
      e.jugadores.splice(Number(el.dataset.i), 1);
      pintar();
    },
    async desarEquipAMa(boto) {
      llegirEquipAMa('ed', e);
      let dades;
      try { dades = equipAMaPerEnviar(e, e.costat); } catch (err) { toast(err.message); return; }
      boto.disabled = true;
      try {
        await Store.desarEquipAMa(e.id, e.costat, dades);
        toast('Equip desat');
        location.hash = `#/arbitre/partit/${e.id}`;
      } catch (err) {
        toast(err.message);
        boto.disabled = false;
      }
    },
  };

  return `
    <div class="page-head">
      <span class="pill pill-yellow">Amistós</span>
      <h2 class="page-title">${esc(e.nom)}</h2>
      <p class="page-sub">Equip escrit a mà. Pots afegir-hi jugadors o corregir-los;
      qui ja ha jugat en aquest partit no es pot treure.</p>
    </div>
    <div class="card card-pad">${editorEquipAMa('ed', e)}</div>
    <button class="btn btn-primary btn-block" data-accio="desarEquipAMa" style="margin-top:16px;height:54px">
      Desar
    </button>`;
}

/** Els botons per canviar els equips escrits a mà, per a qui ha creat l'amistós. */
function botonsEquipsAMa(p) {
  if (!p.amistos || !p.pot_esborrar_amistos) return '';
  const costats = ['local', 'visitant'].filter(c => p[c]?.extern);
  return costats.map(c => `
    <button class="btn btn-outline btn-block" data-anar="#/amistosos/${p.id}/${c}" style="margin-top:10px">
      ${icon('edit', 'icon icon-sm')} Jugadors de ${esc(p[c].nom)}
    </button>`).join('');
}
