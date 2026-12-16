(()=>{
  const config = window.HEAVARIA_CONFIG || {};
  const sb = window.supabase && config.url && config.anonKey
    ? window.supabase.createClient(config.url, config.anonKey)
    : null;
  const $ = id => document.getElementById(id);
  let started = false;

  const say = (id, value) => {
    const element = $(id);
    if (element) element.textContent = value;
  };
  const withTimeout = (promise, label) => Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(
      () => reject(new Error(label + " : délai dépassé après 12 secondes.")),
      12000
    ))
  ]);
  const safeUrl = value => {
    if (!value) return null;
    try {
      const url = new URL(value);
      return ["https:", "http:"].includes(url.protocol) ? url.href : null;
    } catch (_) {
      return null;
    }
  };

  function makeRow(title, detail, actions) {
    const article = document.createElement("article");
    article.className = "community-admin-row";
    const info = document.createElement("div");
    const heading = document.createElement("strong");
    const paragraph = document.createElement("p");
    heading.textContent = title;
    paragraph.textContent = detail;
    info.append(heading, paragraph);
    const buttons = document.createElement("div");
    buttons.className = "community-admin-actions";
    actions.forEach(([label, callback]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", callback);
      buttons.append(button);
    });
    article.append(info, buttons);
    return article;
  }

  async function loadBook() {
    const root = $("adminGuestbook");
    if (!root) return;
    root.textContent = "Récupération des messages…";
    try {
      const result = await withTimeout(
        sb.from("guestbook_entries").select("*").order("created_at", { ascending: false }),
        "Chargement du livre d’or"
      );
      if (result.error) throw result.error;
      root.textContent = "";
      if (!result.data || result.data.length === 0) {
        root.textContent = "Aucun message pour le moment.";
        return;
      }
      result.data.forEach(entry => {
        const actions = [];
        if (!entry.approved) {
          actions.push(["Valider", async () => {
            const response = await sb.from("guestbook_entries")
              .update({ approved: true }).eq("id", entry.id);
            if (response.error) alert("Impossible de valider : " + response.error.message);
            else await loadBook();
          }]);
        }
        actions.push(["Supprimer", async () => {
          if (!confirm("Supprimer ce message ?")) return;
          const response = await sb.from("guestbook_entries").delete().eq("id", entry.id);
          if (response.error) alert("Impossible de supprimer : " + response.error.message);
          else await loadBook();
        }]);
        const date = entry.created_at
          ? new Date(entry.created_at).toLocaleString("fr-FR")
          : "";
        const status = entry.approved ? "Publié" : "En attente";
        root.append(makeRow(entry.name, status + " · " + date + "\n" + entry.message, actions));
      });
    } catch (error) {
      root.textContent = "Impossible de charger les messages : " + (error.message || String(error));
    }
  }

  async function loadExhibitions() {
    const root = $("adminExhibitions");
    if (!root) return;
    root.textContent = "Récupération des expositions…";
    try {
      const result = await withTimeout(
        sb.from("exhibitions").select("*").order("starts_on"),
        "Chargement des expositions"
      );
      if (result.error) throw result.error;
      root.textContent = "";
      if (!result.data || result.data.length === 0) {
        root.textContent = "Aucune exposition enregistrée.";
        return;
      }
      result.data.forEach(exhibition => {
        const actions = [
          ["Modifier", () => editExhibition(exhibition)],
          [exhibition.published ? "Masquer" : "Publier", async () => {
            const response = await sb.from("exhibitions")
              .update({ published: !exhibition.published }).eq("id", exhibition.id);
            if (response.error) alert(response.error.message);
            else await loadExhibitions();
          }],
          ["Supprimer", async () => {
            if (!confirm("Supprimer cette exposition ?")) return;
            const response = await sb.from("exhibitions").delete().eq("id", exhibition.id);
            if (response.error) alert(response.error.message);
            else await loadExhibitions();
          }]
        ];
        const detail = (exhibition.published ? "Visible" : "Masquée") +
          " · " + exhibition.venue +
          (exhibition.city ? " · " + exhibition.city : "") +
          " · " + exhibition.starts_on;
        root.append(makeRow(exhibition.title, detail, actions));
      });
    } catch (error) {
      root.textContent = "Impossible de charger les expositions : " + (error.message || String(error));
    }
  }

  function resetExhibitionForm() {
    $("exhibitionForm").reset();
    $("exhibitionId").value = "";
    $("exhibitionPublished").checked = true;
    $("exhibitionCancel").hidden = true;
    say("exhibitionFeedback", "");
  }

  function editExhibition(item) {
    $("exhibitionId").value = item.id;
    $("exhibitionTitle").value = item.title;
    $("exhibitionVenue").value = item.venue;
    $("exhibitionCity").value = item.city || "";
    $("exhibitionStart").value = item.starts_on;
    $("exhibitionEnd").value = item.ends_on || "";
    $("exhibitionDescription").value = item.description || "";
    $("exhibitionUrl").value = item.info_url || "";
    $("exhibitionPublished").checked = !!item.published;
    $("exhibitionCancel").hidden = false;
    say("exhibitionFeedback", "Modification en cours.");
  }

  async function loadForSession(session) {
    if (!sb) {
      say("adminGuestbook", "Connexion Supabase indisponible : vérifie supabase-config.js.");
      say("adminExhibitions", "Connexion Supabase indisponible : vérifie supabase-config.js.");
      return;
    }
    if (!session) {
      say("adminGuestbook", "Connecte-toi à l’administration pour afficher les messages.");
      say("adminExhibitions", "Connecte-toi à l’administration pour afficher les expositions.");
      return;
    }
    await Promise.all([loadBook(), loadExhibitions()]);
  }

  async function boot() {
    if (!sb) {
      await loadForSession(null);
      return;
    }
    say("adminGuestbook", "Vérification de la connexion…");
    try {
      const sessionResult = await withTimeout(sb.auth.getSession(), "Vérification de la session");
      if (sessionResult.error) throw sessionResult.error;
      await loadForSession(sessionResult.data.session);
    } catch (error) {
      const message = "Erreur : " + (error.message || String(error));
      say("adminGuestbook", message);
      say("adminExhibitions", message);
    }
  }
  function init() {
    if (started) return;
    started = true;
    boot();
    if (sb) {
      sb.auth.onAuthStateChange((_event, session) => {
        if (session) loadForSession(session).catch(error => { const message = "Erreur : " + (error.message || String(error)); say("adminGuestbook", message); say("adminExhibitions", message); });
        else {
          say("adminGuestbook", "Connecte-toi à l’administration pour afficher les messages.");
          say("adminExhibitions", "Connecte-toi à l’administration pour afficher les expositions.");
        }
      });
    }
    $("exhibitionCancel")?.addEventListener("click", resetExhibitionForm);
    $("exhibitionForm")?.addEventListener("submit", async event => {
      event.preventDefault();
      const id = $("exhibitionId").value;
      const payload = {
        title: $("exhibitionTitle").value.trim(),
        venue: $("exhibitionVenue").value.trim(),
        city: $("exhibitionCity").value.trim() || null,
        starts_on: $("exhibitionStart").value,
        ends_on: $("exhibitionEnd").value || null,
        description: $("exhibitionDescription").value.trim() || null,
        info_url: safeUrl($("exhibitionUrl").value),
        published: $("exhibitionPublished").checked
      };
      if ($("exhibitionUrl").value && !payload.info_url) {
        say("exhibitionFeedback", "Le lien doit commencer par http:// ou https://.");
        return;
      }
      const button = $("exhibitionSave");
      button.disabled = true;
      say("exhibitionFeedback", "Enregistrement…");
      try {
        const result = id
          ? await sb.from("exhibitions").update(payload).eq("id", id)
          : await sb.from("exhibitions").insert(payload);
        if (result.error) throw result.error;
        say("exhibitionFeedback", "Exposition enregistrée.");
        resetExhibitionForm();
        await loadExhibitions();
      } catch (error) {
        say("exhibitionFeedback", "Erreur : " + (error.message || String(error)));
      } finally {
        button.disabled = false;
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();