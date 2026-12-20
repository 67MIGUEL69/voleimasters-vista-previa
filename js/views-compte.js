/* =========================================================
   ACCÉS I ALTA DE COMPTE
   ========================================================= */

function viewLogin() {
  renderTopbar({ titol: 'Accés', enrere: '#/perfil', accions: false });
  renderTabbar(null);

  App.accions = {
    async entrar(boto) {
      const identificador = $('#c-usuari').value.trim();
      const contrasenya = $('#c-contrasenya').value;
      if (!identificador || !contrasenya) {
        toast('Omple el correu i la contrasenya');
        return;
      }

      boto.disabled = true;
      boto.textContent = 'Entrant…';
      try {
        const u = await Store.entrar(identificador, contrasenya);
        toast('Hola, ' + u.nom);
        anar(pantallaDInici());
      } catch (e) {
        toast(e.message);
        boto.disabled = false;
        boto.textContent = 'Entrar';
      }
    },
  };

  return `
    <div class="login-hero">
      <div class="marca-gran" role="img" aria-label="Voleimasters"></div>
      <h2 class="page-title">Iniciar sessió</h2>
      <p class="page-sub">Àrbitres, equips i jugadors de la lliga.</p>
    </div>

    <div class="card card-pad caixa-estreta">
      <div class="field">
        <label for="c-usuari">Correu o telèfon</label>
        <div class="input-wrap">
          ${icon('mail')}
          <input id="c-usuari" type="text" inputmode="email" autocomplete="username"
                 autocapitalize="off" placeholder="nom@exemple.cat" />
        </div>
      </div>
      <div class="field">
        <label for="c-contrasenya">Contrasenya</label>
        <div class="input-wrap">
          ${icon('lock')}
          <input id="c-contrasenya" type="password" autocomplete="current-password" placeholder="••••••••" />
        </div>
      </div>
      <button class="btn btn-primary btn-block" data-accio="entrar">Entrar</button>
      <button class="btn btn-ghost btn-block" data-anar="#/oblidada" style="margin-top:8px">
        Has oblidat la contrasenya?
      </button>
      <button class="btn btn-ghost btn-block" data-anar="#/registre">
        No tinc compte
      </button>
    </div>

    <div class="note caixa-estreta" style="margin-top:16px">
      ${icon('info', 'icon icon-sm')}
      <span>Si ets àrbitre suplent d'un partit concret, entra amb el teu compte
      i demana el codi al responsable de l'equip local.</span>
    </div>`;
}

/* ---------- Contrasenya oblidada ---------- */

/*
  Dues pantalles: una per demanar l'enllaç i una per posar la contrasenya
  nova quan s'obre el que ha arribat per correu.

  La primera diu sempre el mateix, hi hagi compte o no en aquell correu.
  Dir «aquest correu no el tenim» convidaria a anar provant adreces per
  saber qui és de la lliga.
*/

let avisContrasenya = null;

function viewOblidada() {
  renderTopbar({ titol: 'Contrasenya', enrere: '#/login', accions: false });
  renderTabbar(null);

  App.accions = {
    async demanar(boto) {
      const identificador = $('#o-usuari').value.trim();
      if (!identificador) {
        toast('Escriu el teu correu');
        return;
      }
      boto.disabled = true;
      boto.textContent = 'Enviant…';
      try {
        avisContrasenya = await Store.demanarContrasenya(identificador);
        pintar();
      } catch (e) {
        toast(e.message);
        boto.disabled = false;
        boto.textContent = 'Enviar-me l\'enllaç';
      }
    },
  };

  if (avisContrasenya) {
    const avis = avisContrasenya;
    avisContrasenya = null;
    return `
      <div class="login-hero">
        <div class="marca-gran" role="img" aria-label="Voleimasters"></div>
        <h2 class="page-title">Mira el correu</h2>
      </div>

      <div class="card card-pad caixa-estreta">
        <p>${esc(avis)}</p>
        <p class="ajuda">L'enllaç val dues hores. Si no el trobes, mira també la
        carpeta de correu brossa.</p>
        <button class="btn btn-primary btn-block" data-anar="#/login" style="margin-top:12px">
          Tornar a l'accés
        </button>
      </div>`;
  }

  return `
    <div class="login-hero">
      <div class="marca-gran" role="img" aria-label="Voleimasters"></div>
      <h2 class="page-title">Contrasenya oblidada</h2>
      <p class="page-sub">T'enviem un enllaç per posar-ne una de nova.</p>
    </div>

    <div class="card card-pad caixa-estreta">
      <div class="field">
        <label for="o-usuari">El teu correu</label>
        <div class="input-wrap">
          ${icon('mail')}
          <input id="o-usuari" type="text" inputmode="email" autocomplete="username"
                 autocapitalize="off" placeholder="nom@exemple.cat" />
        </div>
      </div>
      <button class="btn btn-primary btn-block" data-accio="demanar">Enviar-me l'enllaç</button>
      <button class="btn btn-ghost btn-block" data-anar="#/login" style="margin-top:8px">
        Ja me'n recordo
      </button>
    </div>`;
}

let enllacContrasenya = null;

async function carregarNovaContrasenya(testimoni) {
  try {
    enllacContrasenya = { testimoni, ...(await Store.comprovarEnllacContrasenya(testimoni)) };
  } catch (e) {
    enllacContrasenya = { testimoni, val: false };
  }
}

function viewNovaContrasenya() {
  renderTopbar({ titol: 'Contrasenya nova', enrere: '#/login', accions: false });
  renderTabbar(null);

  const enllac = enllacContrasenya;

  App.accions = {
    async desar(boto) {
      const nova = $('#n-contrasenya').value;
      const repeticio = $('#n-contrasenya2').value;
      if (nova.length < 8) {
        toast('La contrasenya ha de tenir 8 caràcters com a mínim');
        return;
      }
      if (nova !== repeticio) {
        toast('Les dues contrasenyes no són iguals');
        return;
      }
      boto.disabled = true;
      boto.textContent = 'Desant…';
      try {
        const u = await Store.posarContrasenyaNova(enllac.testimoni, nova);
        toast('Contrasenya canviada. Hola, ' + u.nom);
        anar(pantallaDInici());
      } catch (e) {
        toast(e.message);
        boto.disabled = false;
        boto.textContent = 'Desar la contrasenya';
      }
    },
  };

  if (!enllac || !enllac.val) {
    return `
      <div class="login-hero">
        <div class="marca-gran" role="img" aria-label="Voleimasters"></div>
        <h2 class="page-title">Aquest enllaç ja no val</h2>
      </div>

      <div class="card card-pad caixa-estreta">
        <p>Els enllaços valen dues hores i només es poden fer servir una vegada.</p>
        <button class="btn btn-primary btn-block" data-anar="#/oblidada">
          Demanar-ne un altre
        </button>
      </div>`;
  }

  return `
    <div class="login-hero">
      <div class="marca-gran" role="img" aria-label="Voleimasters"></div>
      <h2 class="page-title">Hola${enllac.nom ? ', ' + esc(enllac.nom) : ''}</h2>
      <p class="page-sub">Posa la contrasenya que faràs servir a partir d'ara.</p>
    </div>

    <div class="card card-pad caixa-estreta">
      <div class="field">
        <label for="n-contrasenya">Contrasenya nova</label>
        <div class="input-wrap">
          ${icon('lock')}
          <input id="n-contrasenya" type="password" autocomplete="new-password"
                 placeholder="Mínim 8 caràcters" />
        </div>
      </div>
      <div class="field">
        <label for="n-contrasenya2">Repeteix-la</label>
        <div class="input-wrap">
          ${icon('lock')}
          <input id="n-contrasenya2" type="password" autocomplete="new-password"
                 placeholder="••••••••" />
        </div>
      </div>
      <button class="btn btn-primary btn-block" data-accio="desar">Desar la contrasenya</button>
    </div>

    <div class="note caixa-estreta" style="margin-top:16px">
      ${icon('info', 'icon icon-sm')}
      <span>En canviar-la es tanquen les sessions que tinguis obertes en altres
      aparells.</span>
    </div>`;
}

function viewRegistre() {
  renderTopbar({ titol: 'Crear compte', enrere: '#/login', accions: false });
  renderTabbar(null);

  App.accions = {
    async registrar(boto) {
      const dades = {
        nom: $('#r-nom').value.trim(),
        cognoms: $('#r-cognoms').value.trim(),
        email: $('#r-email').value.trim(),
        contrasenya: $('#r-contrasenya').value,
        dni: $('#r-dni').value.trim(),
        telefon: $('#r-telefon').value.trim(),
        data_naixement: $('#r-naixement').value,
      };
      const repeticio = $('#r-contrasenya2').value;

      if (!dades.nom || !dades.email || !dades.contrasenya) {
        toast('Omple el nom, el correu i la contrasenya');
        return;
      }
      if (!dades.dni || !dades.telefon || !dades.data_naixement) {
        toast('Falten el DNI, el telèfon o la data de naixement');
        return;
      }
      if (dades.contrasenya !== repeticio) {
        toast('Les contrasenyes no coincideixen');
        return;
      }

      boto.disabled = true;
      boto.textContent = 'Creant…';
      try {
        const u = await Store.registrar(dades);
        toast('Benvingut, ' + u.nom);
        anar('#/inici');
      } catch (e) {
        toast(e.message);
        boto.disabled = false;
        boto.textContent = 'Crear el compte';
      }
    },
  };

  return `
    <div class="login-hero">
      <div class="marca-gran" role="img" aria-label="Voleimasters"></div>
      <h2 class="page-title">Crear un compte</h2>
      <p class="page-sub">Per seguir la lliga i, si et toca, gestionar el teu equip.</p>
    </div>

    <div class="card card-pad caixa-estreta">
      <div class="fila-camps">
        <div class="field">
          <label for="r-nom">Nom</label>
          <input id="r-nom" type="text" autocomplete="given-name" placeholder="Laia" />
        </div>
        <div class="field">
          <label for="r-cognoms">Cognoms</label>
          <input id="r-cognoms" type="text" autocomplete="family-name" placeholder="Serra Roca" />
        </div>
      </div>

      <div class="field">
        <label for="r-email">Correu electrònic</label>
        <div class="input-wrap">
          ${icon('mail')}
          <input id="r-email" type="email" inputmode="email" autocomplete="email"
                 autocapitalize="off" placeholder="nom@exemple.cat" />
        </div>
      </div>

      <!-- El DNI, el telèfon i la data de naixement es demanen des del
           primer moment: són el que la lliga necessita per fitxar ningú i
           el que mira la regla de pista. Demanar-los després vol dir anar
           al darrere de la gent. -->
      <div class="fila-camps">
        <div class="field">
          <label for="r-dni">DNI</label>
          <input id="r-dni" type="text" autocapitalize="characters"
                 autocomplete="off" placeholder="12345678Z" />
        </div>
        <div class="field">
          <label for="r-telefon">Telèfon</label>
          <input id="r-telefon" type="tel" inputmode="tel"
                 autocomplete="tel" placeholder="600 000 000" />
        </div>
      </div>

      <div class="field">
        <label for="r-naixement">Data de naixement</label>
        <input id="r-naixement" type="date" autocomplete="bday" />
      </div>

      <div class="field">
        <label for="r-contrasenya">Contrasenya</label>
        <div class="input-wrap">
          ${icon('lock')}
          <input id="r-contrasenya" type="password" autocomplete="new-password"
                 placeholder="8 caràcters com a mínim" />
        </div>
      </div>

      <div class="field">
        <label for="r-contrasenya2">Repeteix la contrasenya</label>
        <div class="input-wrap">
          ${icon('lock')}
          <input id="r-contrasenya2" type="password" autocomplete="new-password" placeholder="••••••••" />
        </div>
      </div>

      <button class="btn btn-primary btn-block" data-accio="registrar">Crear el compte</button>
    </div>

    <div class="note caixa-estreta" style="margin-top:16px">
      ${icon('info', 'icon icon-sm')}
      <span>El DNI, el telèfon i la data de naixement calen per poder jugar:
      són el que la lliga necessita per fitxar-te. Només els veuen tu i la
      coordinació del teu equip.<br /><br />
      Els permisos de coordinació, entrenador, capità o àrbitre els dona la
      coordinació de la lliga.</span>
    </div>`;
}
