export default function Footer({ demo }) {
  const year = new Date().getFullYear();
  return (
    <footer className="foot"><div className="wrap">
      <div>
        <b>La Jacaranda <em>I</em></b>
        Résidence à Chotrana 1, La Soukra, Ariana.
        <small>Promoteur : Société de Promotion Immobilière L'Archipel. Images de synthèse et prix indicatifs, non contractuels.</small>
        {demo && <small>Version de démonstration : les statuts modifiés restent dans ce navigateur.</small>}
      </div>
      <div>
        <h4>Le site</h4>
        <a href="#accueil">La résidence</a><a href="#logements">Les logements</a><a href="#blocs">Disponibilités</a>
      </div>
      <div>
        <h4>Bureau de vente</h4>
        Sur le chantier, à Chotrana 1.<br />Venez voir l'avancement des travaux.
      </div>
      <div className="base"><span>© {year} La Jacaranda I</span><span>Modèles 3D : Wayfair, DGG, Khronos Group · CC BY 4.0 / CC0</span></div>
    </div></footer>
  );
}
