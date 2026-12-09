# La Jacaranda I — catalogue de vente

Application de présentation et de gestion des 68 logements de la résidence **La Jacaranda I**
(Chotrana 1, La Soukra, Ariana — promoteur : Société de Promotion Immobilière L'Archipel).

- **La résidence** : présentation, typologies, galerie.
- **Les logements** : catalogue filtrable, fiche avec plans, détail du prix (logement, jardin, parking) et message WhatsApp.
- **Disponibilités** : plan des 8 blocs par étage, statut de chaque logement.
- **Mode Gestion** : statut (disponible / réservé / vendu), client, téléphone, notes ; plans manquants ; grille tarifaire.
- **3D** : maquette de la résidence (jour / nuit, quartier, parc), plans en 3D, visite du duplex A0-1 meublé.

## Lancer en local

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # version de production dans dist/
```

## Où sont enregistrés les statuts ?

- Ouvert depuis Claude : base de données partagée, les mêmes statuts sur tous les appareils.
- Ailleurs (GitHub Pages, local) : **mode démo**, les modifications restent dans le navigateur du visiteur.

## Mise en ligne gratuite (GitHub Pages)

Le workflow `.github/workflows/pages.yml` publie le site à chaque `push` sur `main`.
Dans le dépôt GitHub : **Settings › Pages › Source : GitHub Actions**. L'adresse sera
`https://<votre-compte>.github.io/<nom-du-depot>/`.

## Structure

```
src/
  App.jsx               routes (#accueil, #logements, #blocs, #manquantes, #tarifs), état global
  pages/                Home, Units, Availability, Missing, Rates
  components/           Header, Footer, UnitDialog, Lightbox, Viewer3D
  lib/format.js         tarifs, libellés, calcul des prix
  lib/store.js          statuts (base Claude ou démo navigateur)
  three/viewer.js       visionneuse 3D (three.js)
  data.json             les 68 logements (surfaces, jardins, plans)
public/
  img/                  plans, vignettes, perspectives
  site3d.js, real3d.js  modèles 3D de la résidence et du duplex meublé
  lib/                  three.js r147
  models/               meubles et voiture glTF (CC0 / CC BY 4.0)
```

## Tarifs

| Type | Prix au m² |
|---|---|
| S+1 | 4 300 DT |
| S+2 | 4 200 DT |
| Duplex S+2 | 4 150 DT |
| S+3 | 4 100 DT |
| Duplex S+3 | 4 000 DT |

Jardin : 1 500 DT/m² · Parking sous-sol : 25 000 DT la place.

Images de synthèse et prix indicatifs, non contractuels. Modèles 3D : Wayfair, DGG, Khronos Group (CC BY 4.0 / CC0).

## Instagram reel

`reel/` is a recording page that films the home-page 3D scene frame by frame (virtual clock) with Derja captions and an end card.
Build it with `npx vite build -c vite.reel.config.js` (output in /tmp/reeldist), then capture 1080×1920 frames at 30 fps with Playwright.
