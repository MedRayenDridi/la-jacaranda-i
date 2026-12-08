// Unit statuses (available / reserved / sold, client, notes).
// Inside Claude the shared database is used, so every device sees the same statuses.
// Anywhere else (GitHub Pages, local dev) the app runs as a demo: changes stay in this browser.
const KEY = "jac-status-demo";
// Statuses confirmed by the sales office. They show everywhere (public site included);
// an entry saved later in Gestion for the same unit takes precedence.
export const BASE = {
  "E0-1": { status: "reserve" },
  "H0-4": { status: "reserve" },
  "G0-1": { status: "reserve" },
};

// Claude injects window.claude shortly after the page starts; give it a moment before falling back to the demo.
export function connectStore(onData, onState) {
  const api = { canWrite: false, async save() { throw new Error("offline"); } };
  let tries = 0;
  const attempt = () => {
    if (window.claude && window.claude.use) { connectWith(window.claude, onData, onState, api); return; }
    if (++tries < 15) { setTimeout(attempt, 100); return; }
    connectWith(null, onData, onState, api);
  };
  attempt();
  // the returned object stays stable; its methods are swapped in once connected
  return { get canWrite() { return api.canWrite; }, save: (id, body) => api.save(id, body) };
}

function connectWith(claude, onData, onState, api) {
  if (!claude || !claude.use) {
    let data = {};
    try { data = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { data = {}; }
    onState({ kind: "demo", text: "Mode démo" });
    onData({ ...BASE, ...data });
    return Object.assign(api, {
      canWrite: true,
      async save(id, body) {
        let cur = {};
        try { cur = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { cur = {}; }
        cur[id] = body;
        localStorage.setItem(KEY, JSON.stringify(cur));
        onData({ ...BASE, ...cur });
      },
    });
  }
  onState({ kind: "connecting", text: "Connexion…" });
  const timer = setTimeout(() => onState({ kind: "error", text: "Statuts non joignables" }), 10000);
  claude.use("db").then((db) => {
    if (!db) { clearTimeout(timer); onState({ kind: "readonly", text: "Lecture seule" }); return; }
    api.db = db; api.canWrite = true;
    api.save = async (id, body) => {
      try { await db.doc("units/" + id).set(body); }
      catch (err) { if (err && err.code === "invalid_argument") api.canWrite = false; throw err; }
    };
    db.collection("units").onSnapshot((snap) => {
      const n = {};
      snap.docs.forEach((d) => { if (d.exists) n[d.id] = d.data(); });
      if (!snap.metadata.fromCache) { clearTimeout(timer); onState({ kind: "live", text: "Statuts à jour ✓" }); }
      onData({ ...BASE, ...n });
    }, () => { clearTimeout(timer); onState({ kind: "error", text: "Statuts indisponibles" }); });
  });
}
