# Compendium Memoriae

Fiches de lore partagées avec les joueurs, accompagnées d’annotations collectives : lieux, PNJ, factions, cosmogonie, histoire, cultures et savoirs.

**Site : https://kithain.github.io/Compendium-Memoriae/**

## Utilisation

Connectez-vous avec votre nom de joueur et votre mot de passe Dice-Forge : la campagne **Valombre** s’ouvre directement. Une session déjà ouverte donne également accès aux fiches sans étape supplémentaire. Le compte est commun aux deux applications ; la connexion à Compendium est indépendante.

En cas d’erreur pendant l’ouverture, **Réessayer** relance le chargement. **Déconnexion** permet de changer de compte. Les droits restent vérifiés par le serveur pour chaque utilisateur.

Le MJ voit les brouillons, crée et modifie les fiches, puis décide lesquelles publier. Les joueurs voient uniquement les fiches publiées et ajoutent leurs annotations. Chacun peut modifier ou supprimer ses propres annotations ; le texte officiel reste réservé au MJ. Les fiches et notes sont partagées entre les salons rattachés à la même campagne.

L’**Accueil** est l’entrée du wiki : une recherche dans tous les textes, les rubriques, les fiches annotées par le groupe et les dernières mises à jour. Dans une fiche, les noms des autres fiches visibles deviennent des liens, et **Voir aussi** rassemble celles qui sont liées. **Copier le lien** donne l’adresse de la fiche ; elle s’ouvre seulement pour un membre de la campagne qui a le droit de la lire.

Une note peut être une information, une **rumeur**, une **piste** ou une **question**. Cette nature est enregistrée au début du texte de la note, sans changement de la base.

**Réviser les textes**, sur l’accueil du MJ, ouvre un fichier JSON de textes préparés (`format: "compendium-revision"`). Le MJ compare chaque fiche avec sa version en ligne, coche ce qu’il garde et choisit ce qu’il révèle. Une sauvegarde des fiches est téléchargée avant l’application. Ces fichiers contiennent des secrets de campagne : gardez-les dans `.private/`.

L’onglet **Carte** ouvre la maquette 3D de Valombre. Un clic sur un bâtiment ouvre sa fiche, un clic sur une maison ordinaire ouvre son quartier. Les portraits montrent les PNJ rencontrés. **Descendre dans la rue** permet de marcher devant le bâtiment.

Pour chaque fiche, le MJ choisit **Ce que voient les joueurs** :

- **Caché** : les joueurs ne savent pas que la fiche existe.
- **Aperçu** : ils voient seulement le nom connu, et l’illustration si le MJ l’autorise. Sans nom connu, le titre placé après la virgule est retiré : « Ursula, dévote de Nyx » devient « Ursula ».
- **Révélé** : ils lisent la fiche, sans les passages entourés de `[MJ]` et `[/MJ]`. Le cadenas de l’éditeur ajoute ces repères. Un repère oublié cache la suite du texte.

**Placer un lieu** transforme une maison ordinaire de la maquette en lieu : cliquez sur le bouton, puis sur la maison, et remplissez sa fiche. L’apparence du bâtiment ne change pas. Le lieu rejoint la liste **Bâtiment sur la carte** des PNJ. Pour une fiche existante, utilisez **Choisir une maison sur la carte**. Les joueurs voient ce lieu seulement quand sa fiche est en aperçu ou révélée.

**PNJ rencontrés** liste tous les PNJ avec une case à cocher. Un PNJ non coché n’a pas de portrait sur la carte, chez le MJ non plus. Cocher un PNJ caché le passe en aperçu. Les joueurs voient sur la carte uniquement les bâtiments dont la fiche est visible ou qui abritent un PNJ rencontré. **Vue joueurs** affiche la réponse exacte du serveur à un joueur. Le dévoilement est commun à tous les joueurs de la campagne.

**Limite :** les noms et descriptions courtes des lieux de la maquette (`carte/index.html`, `src/lib/carte-lieux.json`) et les illustrations sont dans le dépôt public. L’interface les cache, mais une personne qui fouille les fichiers du site peut les lire. N’y mettez aucun secret.

Les onglets **Lieux**, **PNJ**, **Factions**, **Cosmogonie**, **Histoire**, **Cultures** et **Savoirs** organisent les fiches par thème. Chaque catégorie dispose des mêmes fonctions : création en brouillon, édition, publication, recherche, notes du groupe, illustration, suppression et restauration. Sur un petit écran, la barre d’onglets défile horizontalement pour garder toutes les catégories accessibles ; les libellés restent visibles même lorsque les icônes et les compteurs sont masqués.

Dans le formulaire MJ, **Catégorie du lore** permet de choisir le thème d’une nouvelle fiche ou de reclasser une fiche existante. Après l’enregistrement, son onglet s’ouvre sur la fiche. Le reclassement conserve son état de publication, ses annotations et son illustration.

La corbeille à côté d’une annotation ouvre une confirmation de suppression. Seul son auteur dispose de cette action, y compris côté serveur : le MJ ne peut pas supprimer les messages des autres joueurs. Le texte est effacé et remplacé par **« Message supprimé par l’utilisateur. »**, avec l’auteur et la date conservés. Cette suppression ne peut pas être annulée ; la trace reste à sa place dans la conversation et ne peut plus être modifiée. Les autres brouillons en cours restent intacts.

La section **Notes du groupe** présente les messages dans une liste compacte : auteur, date discrète et texte complet. Les boutons de modification et de suppression restent à côté des messages de leur auteur. Le champ **Écrire une note…** tient sur deux lignes et conserve la possibilité de s’agrandir.

Toutes les vues de lore disposent de deux défilements indépendants : la liste de navigation et le panneau de fiche, qui contient aussi les annotations. Le défilement reste dans le panneau utilisé, même à sa fin. La fiche sélectionnée reste surlignée ; sélectionner une nouvelle fiche remet uniquement son panneau de lecture en haut. Sur mobile, **Choisir une fiche** ouvre la liste au-dessus du lecteur. Elle se replie après une sélection pour libérer l’espace de lecture, puis retrouve la fiche active à sa réouverture. Les petites fenêtres en paysage conservent les deux colonnes.

La lecture n’est pas interrompue par une actualisation périodique ou au retour sur l’onglet. Le bouton **Actualiser les fiches**, à côté du titre de la liste, récupère les changements des autres membres de la campagne. Vos enregistrements et imports mettent immédiatement à jour les données affichées.

Le bouton **Supprimer**, en bas de la fiche à côté de **Modifier la fiche**, est réservé au MJ. Une confirmation affiche le nom de la fiche avant de la déplacer dans la **Corbeille**. Les joueurs perdent l’accès à la fiche et à ses annotations. Le MJ peut la récupérer avec **Restaurer en brouillon** ; les annotations et la référence de l’image sont conservées, et la fiche doit être republiée explicitement. Les numéros de version protègent aussi la suppression et la restauration contre les modifications concurrentes. Un nouvel import ne recrée pas une fiche encore dans la corbeille. Les illustrations publiées sur GitHub restent accessibles par leur adresse, même quand la fiche est supprimée ou en brouillon.

Les illustrations associées s’affichent dans leur fiche au format 4:3 (400 × 300). Les JPG sont conservés dans le dépôt, dans les dossiers `public/images/lieux/`, `public/images/pnj/` et les dossiers des autres catégories, puis publiés avec le site sur GitHub Pages. La base conserve uniquement leur chemin, par exemple `images/pnj/borin.jpg`. **Ces illustrations sont publiques, y compris celles des fiches en brouillon.** Les textes, les annotations et les pièces jointes conservent leurs contrôles d’accès Supabase.

Dans **Modifier la fiche**, la section **Illustration** affiche l’image enregistrée et son **Chemin de l’image** modifiable. Déposez un nouveau JPG dans le dossier de sa catégorie, lancez `publier.cmd`, puis saisissez son chemin relatif dans la fiche et enregistrez. Utilisez un nom sans espaces ni accents, avec l’extension `.jpg` minuscule. La nouvelle image apparaît après l’enregistrement. Vider ce champ retire l’association sans effacer le fichier du dépôt. Cette action reste réservée au MJ dans les sept catégories. Voir [le guide des illustrations](docs/illustrations.md).

Git et Vite publient uniquement les JPG au format prévu dans les sept dossiers `lieux`, `pnj`, `factions`, `cosmogonie`, `histoire`, `cultures` et `savoirs`. Les anciennes sources de travail et leurs annexes JSON/TXT restent exclues. Les sauvegardes, les correspondances de migration et les exports restent dans `.private/`. Le chargement des anciennes clés Supabase privées reste compatible pendant une transition.

Les informations révélées peuvent contenir des organigrammes éditables au format des callouts Obsidian. Les cadres, les rangées et les flèches se mettent en forme dans le lecteur et dans l’onglet **Visuel** de l’éditeur. Leur structure se modifie dans l’onglet **Texte**. Voir [le modèle et l’outil d’export](docs/organigrammes.md).

Les tableaux Markdown sont pris en charge dans **Informations révélées** et les notes du groupe. **Ajouter un tableau** ajoute un modèle à la fin du texte ; les cellules sont modifiables dans **Visuel**, la structure dans **Texte**. Les tableaux larges défilent dans leur cadre. Voir [le format et les exemples](docs/tableaux.md).

Les fiches MJ et les notes des joueurs utilisent une barre de rédaction avec titres, gras, italique, listes, liens, tableaux et historique. Le trombone et le glisser-déposer acceptent les images PNG/JPEG/GIF/WebP/BMP/AVIF, les PDF, les fichiers `.md` et `.txt`, avec **2 Mo maximum par fichier** (2 000 000 octets) et dix pièces jointes par contenu. Les fichiers restent dans le bucket privé `compendium-attachments` ; leur accès suit la visibilité de la fiche et la présence du message. Les fichiers déposés avant l’enregistrement sont réservés à leur auteur. Voir [le guide de l’éditeur](docs/editeur.md).

## Données et accès

Le site est un frontend statique hébergé sur GitHub Pages. Les textes des fiches et les annotations sont stockés dans le projet Supabase de Dice-Forge, dans le schéma privé `compendium`, et ne sont pas livrés dans le dépôt. Les illustrations sont des fichiers publics du site ; les pièces jointes restent dans le stockage privé Supabase.

Les fonctions `cm_*` vérifient l’utilisateur et ses droits côté PostgreSQL. Le MJ est le propriétaire de la campagne présent dans `diceforge_v2.mj_users`. Les joueurs doivent déjà appartenir à un salon de cette campagne dans Dice-Forge. Connaître un code de salon ou un identifiant de fiche ne donne pas accès aux brouillons. Les écritures utilisent un numéro de version pour éviter de remplacer une modification concurrente.

La configuration du navigateur contient uniquement l’URL Supabase et une clé publique. N’y ajoutez jamais de clé `service_role`, de jeton administrateur ou de mot de passe. Les mots de passe sont traités par Supabase Auth ; cette application ne les conserve pas. Supabase conserve la session de connexion dans le navigateur.

## Développement

Node.js 24 est utilisé dans GitHub Actions.

```sh
npm ci
npm run dev
npm test
npm run build
```

Vite utilise le chemin `/Compendium-Memoriae/`, adapté au dépôt GitHub Pages. Les variables facultatives `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` permettent d’utiliser un autre environnement (voir `.env.example`). `VITE_CAMPAIGN_ROOM` définit le salon utilisé automatiquement pour retrouver la campagne, avec `4SSU` par défaut. Ce code ne remplace pas les contrôles d’accès : les joueurs doivent déjà appartenir à un salon de la campagne dans Dice-Forge.

La maquette `carte/index.html` et la liste `src/lib/carte-lieux.json` sont générées par `output/valombre-3d/js/assembler.mjs`, hors de ce dépôt. Ne les modifiez pas à la main.

Les tests PostgreSQL tournent localement avec PGlite et des campagnes fictives. Ils vérifient les accès, la séparation des campagnes, les brouillons, l’auteur des notes, les conflits de version, la suppression des annotations et l’import transactionnel. Les vérifications des petits écrans sont décrites dans [docs/verification-interface.md](docs/verification-interface.md).

## Installation sur un autre projet

Le schéma Dice-Forge (`diceforge_v2.campaigns`, `campaign_rooms`, `mj_users`, `public.room_members` et Supabase Auth) doit déjà être installé. Appliquez ensuite `supabase/schema.sql` : il ajoute uniquement les tables et fonctions Compendium. Il ne recrée pas les tables Dice-Forge.

Pour les illustrations, appliquez ensuite `supabase/images.sql` une fois. Ce complément ajoute la référence d’image et le bucket privé avec sa politique de lecture. Les imports de fichiers sont réalisés par l’administrateur ; les clients du site disposent uniquement du droit de lecture des images autorisées. Utilisez une clé d’objet distincte pour chaque campagne et fiche. Une modification du texte conserve la référence d’image existante.

Appliquez ensuite `supabase/deletion.sql` pour la corbeille, après les deux scripts précédents. Ce complément ajoute `deleted_at`, les fonctions de suppression/restauration et le filtrage des fiches supprimées dans toutes les lectures, écritures et autorisations d’images. Les fiches utilisent une suppression récupérable ; aucun bouton ne les purge définitivement.

Appliquez ensuite `supabase/annotations.sql` pour permettre à l’auteur d’effacer le texte de ses propres messages tout en conservant une trace. Ce script ajoute `annotations.deleted_at`, la fonction `cm_delete_annotation` et les protections contre la modification d’un message déjà supprimé. Le numéro de version protège aussi cette action des modifications concurrentes.

Appliquez ensuite `supabase/lore-types.sql`, après `supabase/annotations.sql`, pour autoriser les sept catégories de lore. Ce complément met à jour la contrainte des types ainsi que leur validation lors de l’enregistrement et de l’import. Il est nécessaire sur un projet existant pour créer ou importer les nouvelles catégories ; les fiches de lieux et de PNJ conservent leur type.

Appliquez `supabase/attachments.sql` pour activer les pièces jointes. Le script ajoute les réservations, les fonctions de sauvegarde avec fichiers, le bucket privé limité à 2 Mo et ses droits de dépôt/lecture/nettoyage. Il peut être réexécuté. Les anciens appels sans fichiers restent compatibles. Ces pièces jointes ne sont pas livrées dans le frontend ; les téléchargements passent par la session et un Blob local, sans URL publique.

Appliquez `supabase/illustrations.sql` après les scripts précédents pour enregistrer le chemin de l’illustration depuis le formulaire MJ. Les pièces jointes sont facultatives pour ce complément. Les chemins publics utilisent `images/<catégorie>/<nom>.jpg` et n’exigent pas d’objet Supabase Storage. Les anciennes clés privées au format `<campagne>_<fiche>.jpg` ou `<campagne>/...` restent compatibles et gardent leurs contrôles de campagne et d’existence dans Storage. Les anciens clients qui omettent `imagePath` conservent l’image associée. Le script ne téléverse ni ne supprime de fichier Storage et peut être réexécuté.

Appliquez `supabase/effacement-mj.sql` pour que le MJ puisse effacer définitivement un message, le sien ou celui d’un joueur. Le message disparaît sans trace. Un joueur garde la suppression ordinaire, avec la mention « Message supprimé par l’utilisateur ». Les fichiers joints ne sont plus accessibles aux autres membres, mais restent dans le stockage privé.

Appliquez enfin `supabase/devoilement.sql` pour les trois niveaux de dévoilement, les passages réservés, les PNJ et les lieux placés sur la carte. Il peut être réexécuté. Les fiches déjà publiées restent révélées, les brouillons restent cachés. Le filtrage est fait par le serveur dans `cm_list_fiches` et `cm_get_fiche`. Si vous réexécutez un autre script, relancez ensuite celui-ci : `deletion.sql` et `images.sql` remplacent les mêmes fonctions. Tant qu’il n’est pas installé, le site garde l’ancien fonctionnement et aucun PNJ n’apparaît sur la carte.

Le MJ peut importer un export JSON privé depuis le bouton « Importer des fiches en brouillon » en bas de l’écran, qui ouvre une fenêtre dédiée. Chaque objet contient `id` (UUID), `type`, `name`, `subtitle`, `location`, `summary` et `description`. Le champ `type` accepte les valeurs suivantes :

| Onglet | Valeur JSON de `type` |
| --- | --- |
| Lieux | `place` |
| PNJ | `npc` |
| Factions | `faction` |
| Cosmogonie | `cosmogony` |
| Histoire | `history` |
| Cultures | `culture` |
| Savoirs | `knowledge` |

Un même fichier peut mélanger ces catégories. Toutes les fiches importées démarrent privées. Un nouvel import ignore les identifiants déjà présents et préserve leurs modifications et annotations. Les exports restent hors du dépôt, dans `.private/` par exemple.

## Publication

Pour envoyer manuellement vos modifications locales sous Windows, double-cliquez sur **publier.cmd** à la racine du projet. Le script affiche les fichiers concernés et la destination, demande le message du commit puis une confirmation. Il ajoute les créations, modifications et suppressions non ignorées par Git, crée le commit et l’envoie sur `origin/main`. S’il reste un commit local à envoyer après un précédent échec, vous pouvez simplement relancer le script.

Le script vérifie d’abord la branche distante. Si GitHub contient de nouveaux commits, il s’arrête pour vous laisser récupérer les changements. Il ne lance pas de pull automatique et n’utilise pas de push forcé. Une erreur d’envoi conserve le commit local.

Pour consulter les fichiers concernés sans modifier Git ni contacter GitHub :

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\commit-push.ps1 -Preview
```

Le lanceur utilise une autorisation d’exécution limitée à son processus PowerShell ; il ne modifie pas la politique Windows enregistrée. Les scripts sont également utilisables depuis PowerShell, avec le paramètre facultatif `-Message "Description des changements"`.

Cette publication concerne les fichiers du site, dont les JPG autorisés dans les sept dossiers d’illustrations. Les fiches et annotations enregistrées en ligne sont déjà dans Supabase. Les dossiers `.private/`, `node_modules/`, `dist/`, les fichiers `.env` et les anciennes sources d’images hors de ces dossiers restent ignorés. Déposer un fichier puis publier le site ne l’associe pas automatiquement à une fiche : renseignez ensuite son chemin dans le formulaire MJ.

Dans GitHub, choisissez **Settings → Pages → Source → GitHub Actions**. Chaque push sur `main` lance les tests et la compilation, puis publie le dossier `dist`. Le workflow se trouve dans `.github/workflows/pages.yml`.
