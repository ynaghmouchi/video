# Rapport de rendu

Machine : 4 cœurs, **aucune carte graphique** ; WebGL 2 émulé par logiciel (SwiftShader).

| Étape | Temps mesuré |
|---|---|
| Test WebGL de 2 s (géométrie, caméra, ombre ; 1080×1920) | 26,5 s |
| Rendu final, 4 324 images à 60 i/s | 5 680 s (1 h 35), soit 1,3 s par image |
| Segment le plus rapide / le plus lent (6 s de film) | 304 s (globe) / 654 s (parchemin et cire) |
| Voix, plusieurs prises par phrase | environ 3 min 30 |

Fichier final : 1080×1920, 60 i/s, 72,07 s, H.264 et AAC, −14,5 LUFS, crête −1,4 dBTP.

## Refaire un rendu

    npx remotion bundle --out-dir /tmp/bundle
    scripts/morocco-1777/render.sh /tmp/bundle /tmp/segments

Avec une carte graphique, essayer `GL=angle` (non testé ici).
Pour refaire une seule partie, supprimer le segment concerné et relancer : les autres sont conservés.
Chaque scène est aussi une composition Remotion : `Morocco1777-Scene1` à `Morocco1777-Scene7`.

## Remplacer le son

Remplacer `public/morocco-1777/bruitages.wav` ou `voix.wav` **sans changer leur durée**, puis relancer `render.sh` :
seul l'assemblage est refait. Une voix de durée différente demande de mettre à jour `timing.json`, donc un nouveau rendu.

## Limites

- La phrase « Le 20 décembre 1777 » a été refaite après le premier montage : « 1777 » pouvait s'entendre « 1767 ». Elle est montée dans `voix.wav` à la même place ; relancer `voice.py` produirait une voix et une durée légèrement différentes.
- Voix de synthèse (Supertonic 3), contrôlée par reconnaissance vocale mais jamais écoutée par un humain.
- Bruitages entièrement synthétisés (bruit filtré et résonances), sans enregistrement réel. Pas de musique.
- Profondeur de champ et halo calculés en demi et quart de résolution pour tenir le temps de calcul.
- Lumière volumétrique simulée par des plans translucides.
- Textures peintes par le code, pas de matériaux photographiés : le rendu est celui d'une maquette.
