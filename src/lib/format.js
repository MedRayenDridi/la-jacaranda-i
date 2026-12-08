// Pricing rules and labels for Jacaranda 1 (source: L'Archipel price list and surface table)
export const RATES = { "S+1": 4300, "S+2": 4200, "DU S+2": 4150, "S+3": 4100, "DU S+3": 4000 };
export const GARDEN = 1500;
export const PARK = 25000;
export const TYPES = ["S+1", "S+2", "S+3", "DU S+2", "DU S+3"];
export const ST = { dispo: "Disponible", reserve: "Réservé", vendu: "Vendu" };
export const LV = { RDC: "Rez-de-chaussée", "Etage 1": "1er étage", "Etage 2": "2e étage" };
// duplex split of the total surface between ground and first floor, used to scale the 3D plans
export const DUP = { "235.96": [93.6, 104.85], "235.84": [93.5, 104.85], "240.89": [91, 111.6], "235.3": [85.5, 112.4], "131.5": [54, 56.6], "236.14": [86.1, 112.5], "219.19": [71.35, 113] };
// units with a furnished, hand-modelled 3D visit
export const REAL = { "A0-1": "real/A0-1.json?v=" + __BUILD__ };

const nfmt = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
const m2fmt = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
export const nf = (n) => nfmt.format(n);
export const m2 = (n) => m2fmt.format(n);
export const dt = (n) => nfmt.format(Math.round(n)) + " DT";
export const isDu = (u) => u.type.startsWith("DU ");
export const typeName = (t) => (t.startsWith("DU ") ? "Duplex " + t.slice(3) : "Appartement " + t);
export const short = (t) => (t.startsWith("DU ") ? "Duplex " + t.slice(3) : t);
export const base = (u) => u.surf * RATES[u.type];
export const gard = (u) => u.garden * GARDEN;
export const price = (u) => base(u) + gard(u);
export const statusOf = (S, u) => (S[u.id] && ST[S[u.id].status] ? S[u.id].status : "dispo");
export const floorArea = (u, src) => {
  if (isDu(u)) { const d = DUP[String(u.surf)] || [u.surf / 2.4, u.surf / 2.4]; return src.includes("-e1") ? d[1] : d[0]; }
  return u.surf / 1.189;
};
export const asset = (p) => import.meta.env.BASE_URL + p;
