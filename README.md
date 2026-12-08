# SuperChef.ai

Le livre de recettes familial qui vit dans **ton** Google Drive. Tu planifies la semaine, tu fais l'épicerie, tu cuisines et tu notes les soupers. (Anciennement 3Bras, 3eBras et Gordon Rams.ai.)

- App : sur un sous-domaine Hostinger (D-G-031, `docs/hostinger-deploiement.md`) ; copie de secours : https://jpdesbiens11.github.io/SuperChef.ai/ (D-G-034)
- Aucune recette ne passe par un serveur. L'app parle directement à Google depuis ton navigateur, au téléphone comme à l'ordinateur.
- Ta semaine planifiée est gardée dans l'onglet « Plans de semaine » de ton classeur Google et revient à chaque connexion.
- Portée Google `drive.file` : SuperChef.ai ne voit que les fichiers qu'il a créés.

## État

Version 1.29.0 : dans Provigo, une seule liste rangée par rayon (les ingrédients des recettes et tes articles ensemble), dans l'ordre de ton parcours au Provigo ; l'Épicerie sèche est scindée en allées (Pâtes et sauces, Barres et céréales, Base de cuisine, Biscuits, chips et chocolat, Boissons, eau et bière…) ; 👥 Compte → « Ordre des rayons » : tiens un rayon 2 secondes et glisse-le, l'ordre est gardé dans ton classeur, à chacun le sien ; le garde-manger est reclassé et groupé par rayon. Depuis 1.28.2 : la semaine en cours reste affichée jusqu'au samedi (un souper de jeudi à samedi ne disparaît plus), et le menu 👥 Compte change de semaine (◀ ▶). Depuis 1.27.1 : « Masquer les achetés » est le même au PC et au téléphone (enregistré dans ton classeur). Depuis 1.27.0 : dans Provigo, « Masquer les achetés » (on/off) retire de la vue ce qui est coché et ce qui est déjà au frigo : la liste s'allège à mesure que le panier se remplit. Depuis 1.26.0 : dans Provigo, « Mes articles » passe sous les recettes, avec « Enregistrer toute la liste dans Google Drive » ; tout ce que tu ajoutes à la main est gardé en mémoire dans ton classeur et revient en tapant quelques lettres ; plus de 400 articles au catalogue, marques comprises. Depuis 1.25.0 : la liste du Provigo (ajouts, cases cochées) est enregistrée dans ton classeur Google, la même au PC et au téléphone, et une semaine pas encore approuvée ne se repige plus au rechargement ; ce que tu ajoutes à la main est gardé au garde-manger, d'où « + Épicerie » le remet sur la liste en un toucher. Depuis 1.24.0 : dans 04 Provigo, ajoute tes propres articles (plus de 220 choix préprogrammés pour le garde-manger et la maison), classés par rayon tout seuls ; au téléphone, 03 Semaine passe en vue compacte (une ligne par soir) et ne se redessine plus en entier à chaque changement. Depuis 1.23.2 : à l'étape du minuteur, le guide ouvre « Autre minuteur » quand la recette n'en a pas, pour qu'un minuteur parte toujours en bas de l'écran. Depuis 1.23.1 : guide en 14 étapes avec « Suivant » sur chacune, sans « Écouter » ni l'étape du téléphone, et une bulle qui ne cache plus ce qu'il faut toucher ni le minuteur. Depuis 1.23.0 : mise en place guidée en 15 étapes dès l'accueil ; un doigt fait le chemin à l'écran (environ 1 seconde par toucher) puis mime le geste, avec fil d'Ariane, « Écouter » et « Plus lent » ; la visite dessinée s'ouvre sur demande ; filtre par cuisine dans le Livre. Depuis 1.22.1 : Créer avec Gemini montre son progrès en direct (et « Arrêter »), et les choix se voient dans tous les thèmes. Depuis 1.22.0 : Compte → « Créer des recettes avec Gemini », sous Claude : Gemini écrit 5 à 20 fiches tout seul, tu coches ce qui entre dans ton livre. Depuis 1.21.0 : mise en place guidée en 10 étapes qui ouvrent elles-mêmes chaque écran, avec ◀ ▶, jusqu'à l'étape 1 du souper de lundi au poêle. Depuis 1.20.1 : « Partager en PDF » visible dans la Semaine, le Livre, Au poêle et la fiche. Depuis 1.20.0 : mise en place guidée après la connexion Google, pas à pas, des kits à la première liste du Provigo (Compte → « Lancer le guide »). Depuis 1.19.0 : au poêle, chaque ingrédient tombe à la bonne étape, une seule fois (plus de doublons entre sauce et marinade), vérifié sur les 100 recettes des kits. Depuis 1.18.0 : déplacer les soupers d'un soir à l'autre (tenir 2 secondes, glisser, déposer ; réapprouver la semaine pour l'enregistrer), et visite guidée à chaque chargement. Depuis 1.17.0 : partager une recette en PDF (feuille de partage du téléphone, ou courriel, Gmail, Outlook, texto, Messenger, WhatsApp, Telegram, Teams, lien Google Drive et code QR), et Carnet imposé une fois comme thème. Depuis 1.16.0 : nouveau thème Carnet par défaut avec le logo SuperChef.ai (toque et éclair), et visite guidée animée à l'ouverture (« Ne plus montrer », Compte → « Revoir la visite »). Depuis 1.15.0 : « Créer avec Gemini » dans + Recette, à partir d'une simple description (et du garde-manger). Depuis 1.14.0 : mode Modifier dans le livre et texte de la fiche modifiable à la main. Depuis 1.13.0 : garde-manger filtrable avec mode Modifier et fusion des doublons, « Au garde-manger » dans Provigo. Depuis 1.12.0 : 10 kits de départ (dont Survie et Mexicain), stock de base à cocher, classeur qui se répare avant d'écrire. Depuis 1.10 : « Adapter avec Gemini » au poêle et dans la fiche ; depuis 1.9.0 : « Créer des recettes avec Claude ». Voir `docs/releases/` et `docs/DECISIONS.md`.

## Développer

HTML, CSS et JavaScript natifs, sans framework ni build. Le site publié, c'est le dossier `dist/`.

```sh
npm ci
npm test                       # tests unitaires, Drive simulé, sans réseau
npx playwright install chromium
npm run test:e2e               # bout en bout au téléphone (S25) et à 1440 px
npm run serve                  # http://localhost:4173/superchef/
```

Règles du dépôt (vérifiées par les tests) : fichiers JS et CSS sous 500 lignes, aucun `innerHTML`, aucune ressource externe sauf Google, CSP dans chaque page, aucun secret.

## Publier une version

1. `node scripts/version.mjs 1.x.y` et une note `docs/releases/1.x.y.json`, dans une branche `version/1.x.y`.
2. PR vers `main` ; les tests tournent sur la PR.
3. Fusionner dès que les tests de la PR passent (Claude le fait lui-même, sans demander : D-G-059) : GitHub Actions crée le tag et la release `v1.x.y` (avec l'archive `superchef-1.x.y.zip`), puis publie `dist/` sur Pages (D-G-014). Vérifier ensuite que Pages sert la nouvelle version.
4. Hostinger : `npm run paquet` produit `paquet/superchef-<version>.zip`, déployé par le connecteur Hostinger (D-G-031) ; marche à suivre dans `docs/hostinger-deploiement.md`.
5. Retour arrière : Actions → « Publier SuperChef.ai » → *Run workflow* avec le tag précédent ; sur Hostinger, redéployer l'archive de la release précédente.

## Donner accès à une autre personne

Si Google affiche « Accès bloqué : jpdesbiens11.github.io n'a pas terminé la procédure de validation de Google » (erreur 403 access_denied), l'écran de consentement OAuth est encore en mode **Test** : seuls les utilisateurs tests y entrent. Dans la console Google Cloud (https://console.cloud.google.com), choisir le projet de l'ID client (numéro 437109324574, le début de `clientId` dans `dist/js/config.js`), puis **Google Auth Platform** (ancien « Écran de consentement OAuth ») → **Audience** :

- **Une personne à la fois** : « Utilisateurs tests » → **+ Add users** → son adresse Gmail → **Enregistrer** (100 au plus). Elle réessaie ensuite la connexion.
- **Tout le monde** (D-G-005) : « État de publication » → **Publier l'application** → Confirmer. Les portées de l'app (openid, email, drive.file) ne sont pas sensibles : Google n'exige pas de vérification.

Chaque personne a son propre livre, créé dans son propre Google Drive.

## Héberger ta propre copie

Forker le dépôt, créer ton ID client OAuth « Application Web » dans Google Cloud et le mettre dans `dist/js/config.js`, puis publier `dist/` (Pages, ou l'archive de `npm run paquet` sur n'importe quel hébergement statique). Le domaine doit être déclaré à Google : voir `docs/firebase-gemini.md`, section « Nouveau domaine ».

## Licence

MIT
