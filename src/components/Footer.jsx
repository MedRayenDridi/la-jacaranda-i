export default function Footer({ demo }) {
  return (
    <footer className="foot"><div className="wrap">
      <div><b>LA JACARANDA I</b>Chotrana 1, La Soukra, Ariana
        <small>Promoteur : Société de Promotion Immobilière L'Archipel. Images de synthèse et prix indicatifs, non contractuels.</small>
        {demo && <small>Version de démonstration : les statuts modifiés restent dans ce navigateur.</small>}
      </div>
      <div style={{ alignSelf: "end" }}><small>Modèles 3D : Wayfair, DGG, Khronos Group · CC BY 4.0 / CC0</small></div>
    </div></footer>
  );
}
