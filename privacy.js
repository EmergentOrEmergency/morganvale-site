(() => {
  const key = "mv-privacy";
  const version = 1;
  const lifetime = 180 * 24 * 60 * 60 * 1000;
  let temporaryChoice;

  function readChoice() {
    if (temporaryChoice) return temporaryChoice;
    try {
      const choice = JSON.parse(localStorage.getItem(key));
      if (choice?.version === version && Number.isFinite(choice.savedAt) &&
          choice.savedAt <= Date.now() && Date.now() - choice.savedAt < lifetime &&
          typeof choice.analytics === "boolean" && typeof choice.affiliate === "boolean") {
        return choice;
      }
    } catch {}
  }

  function count(path, event = false) {
    if (!readChoice()?.analytics || navigator.webdriver || /bot|crawl|spider|preview/i.test(navigator.userAgent)) return;
    const params = new URLSearchParams({ p: path, ns: "true" });
    if (event) params.set("e", "true");
    fetch("https://morganvale.goatcounter.com/count?" + params, {
      mode: "no-cors",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      keepalive: true
    }).catch(() => {});
  }

  if (document.currentScript.hasAttribute("data-redirect")) {
    window.morganPrivacy = { readChoice, count };
    return;
  }

  const labels = {
    it: {
      title: "Preferenze privacy", description: "Puoi scegliere se attivare le statistiche delle visite e l’attribuzione delle commissioni sui link Amazon. Il sito e i link ai libri funzionano anche senza queste opzioni.",
      notice: "Informativa privacy", reject: "Rifiuta le opzioni", accept: "Accetta entrambe", customize: "Personalizza",
      analytics: "Statistiche delle visite (GoatCounter)", affiliate: "Attribuzione delle commissioni (Amazon)", save: "Salva le preferenze", close: "Chiudi"
    },
    en: {
      title: "Privacy preferences", description: "You can enable visitor statistics and commission attribution for Amazon links. The site and book links work with both options off.",
      notice: "Privacy notice", reject: "Reject optional tracking", accept: "Accept both", customize: "Customize",
      analytics: "Visitor statistics (GoatCounter)", affiliate: "Commission attribution (Amazon)", save: "Save preferences", close: "Close"
    },
    es: {
      title: "Preferencias de privacidad", description: "Puedes activar las estadísticas de visitas y la atribución de comisiones en los enlaces de Amazon. El sitio y los enlaces a los libros funcionan con ambas opciones desactivadas.",
      notice: "Aviso de privacidad", reject: "Rechazar opciones", accept: "Aceptar ambas", customize: "Personalizar",
      analytics: "Estadísticas de visitas (GoatCounter)", affiliate: "Atribución de comisiones (Amazon)", save: "Guardar preferencias", close: "Cerrar"
    },
    de: {
      title: "Datenschutzeinstellungen", description: "Sie können Besuchsstatistiken und die Zuordnung von Provisionen für Amazon-Links erlauben. Die Website und die Buchlinks funktionieren auch ohne diese Optionen.",
      notice: "Datenschutzerklärung", reject: "Optionen ablehnen", accept: "Beide akzeptieren", customize: "Anpassen",
      analytics: "Besuchsstatistiken (GoatCounter)", affiliate: "Provisionszuordnung (Amazon)", save: "Einstellungen speichern", close: "Schließen"
    }
  };

  const lang = Object.hasOwn(labels, document.documentElement.lang) ? document.documentElement.lang : "it";
  const t = labels[lang];
  const policyPath = lang === "it" ? "/privacy/" : "/" + lang + "/privacy/";
  const panel = document.createElement("section");
  panel.className = "privacy-panel";
  panel.setAttribute("aria-labelledby", "privacy-panel-heading");
  panel.hidden = true;
  panel.innerHTML = `
    <button class="privacy-close" type="button" aria-label="${t.close}">×</button>
    <h2 id="privacy-panel-heading" tabindex="-1">${t.title}</h2>
    <p>${t.description} <a href="${policyPath}">${t.notice}</a></p>
    <div class="privacy-actions">
      <button type="button" data-choice="reject">${t.reject}</button>
      <button type="button" data-choice="accept">${t.accept}</button>
      <button type="button" aria-expanded="false" aria-controls="privacy-options">${t.customize}</button>
    </div>
    <form id="privacy-options" hidden>
      <label><input type="checkbox" name="analytics"> ${t.analytics}</label>
      <label><input type="checkbox" name="affiliate"> ${t.affiliate}</label>
      <button type="submit">${t.save}</button>
    </form>`;
  document.body.append(panel);

  const form = panel.querySelector("form");
  const customize = panel.querySelector("[aria-controls]");
  const heading = panel.querySelector("h2");
  let opener;
  let counted = false;

  function countPage() {
    if (counted || document.visibilityState === "prerender" || !readChoice()?.analytics) return;
    counted = true;
    count(location.pathname);
  }

  function open(button) {
    const choice = readChoice();
    opener = button;
    form.elements.analytics.checked = choice?.analytics ?? false;
    form.elements.affiliate.checked = choice?.affiliate ?? false;
    form.hidden = !button;
    customize.setAttribute("aria-expanded", String(!form.hidden));
    panel.hidden = false;
    if (button) heading.focus();
  }

  function close() {
    panel.hidden = true;
    opener?.focus();
    opener = undefined;
  }

  function save(analytics, affiliate) {
    const choice = { version, savedAt: Date.now(), analytics, affiliate };
    try {
      localStorage.setItem(key, JSON.stringify(choice));
      temporaryChoice = undefined;
    } catch {
      temporaryChoice = choice;
    }
    close();
    countPage();
  }

  document.querySelectorAll("[data-privacy-open]").forEach(button => {
    button.hidden = false;
    button.addEventListener("click", () => open(button));
  });
  panel.querySelector(".privacy-close").addEventListener("click", () => {
    if (readChoice()) close();
    else save(false, false);
  });
  panel.querySelector('[data-choice="reject"]').addEventListener("click", () => save(false, false));
  panel.querySelector('[data-choice="accept"]').addEventListener("click", () => save(true, true));
  customize.addEventListener("click", () => {
    form.hidden = !form.hidden;
    customize.setAttribute("aria-expanded", String(!form.hidden));
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    save(form.elements.analytics.checked, form.elements.affiliate.checked);
  });
  panel.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      if (readChoice()) close();
      else save(false, false);
    }
  });
  document.addEventListener("visibilitychange", countPage);
  if (readChoice()) countPage();
  else open();
})();
