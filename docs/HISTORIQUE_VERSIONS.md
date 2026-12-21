# BPT — Historique des versions (V9.0 → 10.4.153)

Notes de version rédigées avant l'historique Git détaillé, regroupées ici le 21/12/2026 (34 fichiers de docs/ → 1).
Chaque note est reproduite telle quelle, dans l'ordre des versions. Depuis 10.4.154, le détail de chaque version est dans le message de commit Git.
Notes sur l'analyse IA des stacks et le Worker Cloudflare : serveur-ia/docs/.

## Sommaire

- README_V9.0.txt
- README_V10.4.13.txt
- README_V10.4.14.txt
- AUDIT_V10.4.14.txt
- HISTORIQUE_STACK_LIRE.txt
- STACK_JOUEUR_CONNECTE_V10_4_125.txt
- STACK_PAUSE_HISTORIQUE_126.txt
- CHANGEMENTS_V10_4_129.txt
- CHANGEMENTS_V10_4_130.txt
- CHANGEMENTS_V10_4_131.txt
- CHANGEMENTS_V10_4_132.txt
- CHANGEMENTS_V10_4_133.txt
- CHANGEMENTS_V10_4_134.txt
- CHANGEMENTS_V10_4_135.txt
- CHANGEMENTS_V10_4_137.txt
- CHANGEMENTS_V10_4_138.txt
- CHANGEMENTS_V10_4_139.txt
- CHANGEMENTS_V10_4_140.txt
- CHANGEMENTS_V10_4_141.txt
- CHANGEMENTS_V10_4_142.txt
- CHANGEMENTS_V10_4_146.txt
- CHANGEMENTS_V10_4_147.txt
- CHANGEMENTS_V10_4_148.txt
- CHANGEMENTS_V10_4_149.txt
- CHANGEMENTS_V10_4_150.txt
- CHANGEMENTS_V10_4_151.txt
- CHANGEMENTS_V10_4_152.txt
- CHANGEMENTS_V10_4_153.txt

---

## README_V9.0.txt

```text
BPT V10.0.2 — Live joueurs + orientation

BPT V10.0.0 — Pré-Live en 4 étapes

Cette version conserve la logique métier existante et ne modifie pas l'écran de partie en cours.

Étape 1 / 4 — Paramètres réels de la partie : lieu, date, tapis de départ, buy-in, durée, structure.
Étape 2 / 4 — Sélection des joueurs depuis le référentiel existant.
Étape 3 / 4 — Paris existants : vainqueur et/ou 1er éliminé, 0,50 €, ou pas de pari.
Étape 4 / 4 — Révélation du type de bounty, puis lancement.

Aucune fonctionnalité métier supplémentaire n'a été ajoutée.
BPT V9.0.34

Correctif login :
- source unique joueurs : bpt/state/main/data/players
- codes de connexion : 4 chiffres uniquement
- suppression des appels résiduels à reconcileLoginRegistry() qui provoquaient l’erreur d’identification
- même logique de données sur PC et téléphone ; seule la présentation diffère
- distinction fonctionnelle uniquement dans le Live selon le rôle organisateur / spectateur

- V9.0.28 : archives 2020-2021 (46 parties) et 2022-2023 (26 parties) injectées ; 2021-2022 exclue ; 2023-2024 et 2025-2026 préservées.

- V9.0.28 : normalisation globale des identités historiques validées et recalcul transversal des cumuls/statistiques.

- V9.0.28 : le mode « Cumul toutes saisons » n’est plus terminal ; retour direct vers les saisons via précédent/suivant, et conservation générique des archives lors des synchronisations Firebase.

- V9.0.28 : affichage du nombre d’éliminations pour le bourreau principal et du nombre de kills sur la victime principale dans le classement.

- V9.0.28 : purge exacte des sessions de paris orphelines via gameNo ; suppression de la trace d'une partie supprimée (notamment l'ancienne partie 6) et recalcul du ledger joueurs.

- V9.0.30 : diagnostic automatique de cohérence (parties, doublons, places, règles de tablier, sessions de paris orphelines).
- V9.0.30 : nouvel écran Historique des saisons avec accès direct au classement de chaque archive.
- V9.0.30 : cumul carrière enrichi avec taux de victoire, taux de podium, ratio kills/partie et synthèse carrière.

- V9.0.33 : libellé dynamique des records : « Records de la saison XXXX-XXXX » ou « Records toutes saisons » selon le contexte affiché.

- V9.0.33 : ajout d’une tuile « Cumul toutes saisons » dans l’écran Saisons, au même format que les tuiles de saison, avec accès direct au classement cumulé.

- V9.0.34 : écran Saisons trié de la saison la plus récente à la plus ancienne ; tuile « Cumul toutes saisons » placée en dernier.

V10.0.0
- Records & accomplissements : sélecteur autonome Saison actuelle / Saison précédente / Cumul toutes saisons.
- Saisons précédentes : la saison en cours n'est plus affichée dans les archives ; cumul conservé en dernier.
- Classements : un clic sur l'onglet revient toujours à la saison 2026-2027.

V10.0.0 — Correctif affichage Live mobile : actions avant-partie et révélation bounty toujours visibles.


V10.0.0 : Classements regroupe saison en cours, archives et cumul. L'onglet Saisons précédentes est retiré.

V10.0.0 — Référentiel joueur : fusion automatique de l’ancienne entrée « Elen » vers « Elen Miron ». Connexion et Paramètres utilisent toujours db.players comme source unique.

V10.0.0 — Pré-Live mobile : hauteur utile corrigée en portrait/paysage, actions compactes toujours visibles. Diagnostic de cohérence manuel dans Paramètres (plus de lancement automatique).
```

---

## README_V10.4.13.txt

```text
BPT V10.4.14 — audit cohérence Live

Corrections principales :
- Suppression du bouton/icône de plein écran dans l'UI Live active (live-ui.js).
- Ajout de « Masquer le Live » dans le menu Outils réellement rendu.
- Outils reste accessible au spectateur, avec uniquement les actions autorisées.
- Le spectateur ne voit plus de commandes organisateur dans Blinds, Rythme ou correction d'élimination.
- Consultation « Paris de la table » autorisée en lecture seule au spectateur.
- Étapes 3/4 : aucune navigation organisateur côté spectateur.
- Compteur des paris validés : inclut le pari du joueur connecté.
- Paramètres > Joueurs confirmé comme référentiel unique : synchronisation de la liste distante sur téléphone spectateur, y compris les données d'authentification/code personnel.
- Cache PWA et version passés en 10.4.14.

Contrôles : syntaxe de tous les fichiers JS validée + assertions statiques des règles ci-dessus.
```

---

## README_V10.4.14.txt

```text
BPT V10.4.14

Version issue de l'audit complet V10.4.13.

Principales corrections :
- Masquer le Live dans Outils actif ;
- suppression/neutralisation des anciens accès plein écran ;
- mode spectateur strictement passif pour le pilotage ;
- liste de connexion basée sur Paramètres > Joueurs ;
- noms complets sur mobile avec retour à la ligne ;
- codes personnels partagés via Firebase ;
- compteur de paris incluant le pari du joueur connecté ;
- correction du calcul du temps écoulé lors des ajustements de chrono/structure ;
- cache PWA V10.4.14.

Voir AUDIT_V10.4.14.txt pour le détail des contrôles.
```

---

## AUDIT_V10.4.14.txt

```text
BPT V10.4.14 — AUDIT DE COHERENCE
Date : 16/10/2026

RESULTAT GLOBAL
- 51 contrôles PASS
- 1 WARNING d'architecture
- 0 FAIL après corrections

CORRECTIONS ISSUES DE L'AUDIT
1. Temps écoulé Live
   - conservation de elapsedSec lors d'un +/- 1 minute ;
   - conservation lors d'un changement de durée de blinds ;
   - conservation lors d'une réparation/normalisation de structure.
   Le temps restant reste calculé sur une deadline absolue.

2. Référentiel joueurs / connexion mobile
   - la connexion utilise toute la liste Paramètres > Joueurs ;
   - le statut actif reste un critère de sélection de partie, pas d'identité ;
   - les noms longs peuvent revenir à la ligne sur mobile.

3. Plein écran
   - aucun bouton Plein écran dans l'UI Live active ;
   - ancien bouton legacy supprimé du HTML ;
   - ancien lancement automatique du plein écran neutralisé.

CONTROLES PASS PRINCIPAUX
- Masquer le Live présent dans Outils actif.
- Masquer le Live ne modifie pas l'état du Live.
- Le ticker continue lorsque le Live est masqué.
- Retour via l'onglet Live = rendu de l'état serveur courant.
- Spectateur : chat, cotes, paris, bounty, classement et masquer Live autorisés en lecture.
- Spectateur : pause, sortie joueur, fin Live, timer de réflexion et navigation d'étape interdits.
- Aucun bouton Retour aux paris / Révéler bounty / Lancer partie en spectateur.
- Paris validés : compteur global incluant le joueur connecté.
- Choix des autres joueurs révélés uniquement après validation.
- Validation "pas de pari" autorisée.
- Codes personnels stockés dans la fiche joueur Firebase et création transactionnelle.
- Reconnexion : listener Live recharge l'état serveur.
- Multi-appareils : même référentiel auth Firebase.
- PWA : cache versionné, skipWaiting, clientsClaim, suppression des anciens caches, réseau d'abord.
- Aucun ID HTML dupliqué.
- Aucune ressource locale manquante.
- Tous les JS passent node --check individuellement et concaténés dans l'ordre de chargement.
- Fin de partie : vainqueur unique + classement complet exigés avant publication.
- Règlement des paris effectué à la finalisation.
- Archive ZIP testée sans erreur.

WARNING
- Deux générations de logique Live subsistent dans le projet :
  * Live V3 actif : bpt/live_v3/current
  * ancien moteur : liveState/liveWire
  L'onglet V10 utilise Live V3 et l'ancien chemin est neutralisé dans l'usage courant.
  Recommandation : prévoir plus tard une version de nettoyage dédiée pour supprimer le moteur historique,
  après tests de non-régression ciblés. Ne pas le supprimer au milieu des évolutions fonctionnelles actuelles.

LIMITATION DU TEST NAVIGATEUR
- Chromium headless présent dans l'environnement mais ne termine pas le chargement de cette application
  (dépendances externes/Firebase/DBus de l'environnement). Les contrôles réalisés sont donc des tests
  statiques, syntaxiques, de cohérence et des simulations de logique de timer.
```

---

## HISTORIQUE_STACK_LIRE.txt

```text
BPT Live — 10.4.124 — Historique nominatif du stack
===================================================

Fonctions
- Live > Outils > Compter un stack.
- Choix du joueur participant à la partie en cours.
- Saisie manuelle des 7 couleurs : vert 25, bleu 50, noir 100,
  violet 500, jaune 1 000, rose 5 000, orange 10 000.
- Bouton « Enregistrer ce stack pour le joueur » (organisateur uniquement).
- Enregistrement via transaction Firebase RTDB dans bpt/live_v3, champ stackHistory.
- Chaque entrée contient : joueur, montant, détail des quantités, date/heure,
  temps de jeu écoulé, niveau de blind et identifiant de relevé.
- Historique et graphique de progression par joueur, visible aux spectateurs.
- Saisie préchargée avec les quantités du dernier relevé du joueur.
- Rappel non bloquant, « Saisir / Ignorer », après 60 secondes de JEU
  depuis CHAQUE changement de blind (manuel ou automatique). Pas de rappel
  au niveau initial. Ignoré s'il est déjà affiché sur cet appareil.
- Rappel optionnel, désactivable dans la fenêtre. Pas de saisie obligatoire.
- Aucune modification du tapis moyen, des blinds, du classement ou des scores.

Stockage / confidentialité
- Firebase déjà utilisé par BPT, pas de nouvelle clé ni de service externe.
- Relevés conservés dans les données du Live courant. Ils sont visibles en
  temps réel sur les appareils connectés à ce Live et ne sont pas liés à un
  dossier de saison ni une partie terminée.
- Le Live courant est remplacé à la création d'une nouvelle partie. Pour
  conserver les courbes entre parties il faut prévoir leur archivage distinct.
- Le rappel est mémorisé localement PAR APPAREIL pour éviter les répétitions.
- Les vues spectateurs consultent l'historique mais ne peuvent l'enregistrer.
- Maximum 2 000 relevés par session, avec erreur explicite au-delà.

Installation
- Extraire le ZIP à la racine du dépôt GitHub fracalemou/bpt.
- Conserver les règles Firebase existantes (bpt/live_v3 est déjà autorisé).
- Attendre GitHub Pages puis forcer l'actualisation PWA et vérifier v10.4.124.
- Tester sur une partie de démonstration avant déploiement officiel.

IMPORTANT : l'archive est livrée sans modification du déploiement GitHub.
```

---

## STACK_JOUEUR_CONNECTE_V10_4_125.txt

```text
BPT 10.4.126 — Compter son stack (profil connecté)

- Aucun choix de joueur dans le compteur. Le profil confirmé à la connexion BPT est affiché.
- Chaque participant inscrit à la partie active peut enregistrer son propre relevé depuis son appareil, même s’il n’est pas organisateur.
- Les relevés sont enregistrés dans bpt/live_v3/stackHistory (Firebase), associés à la session, au joueur, au niveau, à l’heure et au temps de jeu.
- Un compte connecté mais non participant ne peut pas enregistrer.
- Le rappel facultatif 1 min après un changement de blind s’adresse aussi aux joueurs participants, pas seulement à l’organisateur.
- Les autres fonctions du Live, son minuteur et ses règles de blind ne sont pas modifiés.
- Attention : les règles Firebase existantes autorisent largement les clients authentifiés à modifier live_v3 ; la limitation à son propre joueur est contrôlée par le code client, pas par une règle Firebase par joueur. Pour empêcher un client malveillant de falsifier des relevés, une vérification côté serveur / règles affinées est nécessaire.
- La partie #6 (4h45 vs cible 4h) n’est pas modifiée : le calibrage de durée demeure théorique. Pour auditer exactement la partie, il faudra son historique et sa chronologie.
```

---

## STACK_PAUSE_HISTORIQUE_126.txt

```text
BPT Live 10.4.126 — Pause de blinds et historique numerique

1. Chaque fin de blind : passage au niveau suivant, timer mis en pause automatiquement dans Firebase. La pause ne compte pas comme temps de jeu actif. Pas de saut de niveaux meme si le telephone se met en veille.
2. Tous les joueurs voient le bandeau Pause · Actualisation des stacks, et peuvent saisir leur stack sans obligation.
3. Le joueur est celui du profil confirme sur son appareil, aucune selection proposee.
4. Validation uniquement avec le bouton Valider le stack : Firebase enregistre heure, niveau, temps ecoule, quantites et total.
5. Historique chiffre sous le bouton de validation, du plus recent au plus ancien. Courbe accessible en cliquant Afficher la courbe d'evolution.
6. Seul l'organisateur peut relancer les blinds (bouton du bandeau ou commande Pause/Reprendre).
7. Le prochain niveau est deja affiche pendant la pause mais son compte a rebours n'a pas demarre.
8. Les autres commandes du Live et l'historique des parties ne sont pas modifies.
9. Pas de comptage IA ou photo. Les donnees sont transmises a Firebase comme l'ancien historique de stack.
10. Les anciens Live sans champ stackPause restent compatibles. La nouvelle regle s'applique a leur prochain changement de blind.

Verifier sur un Live de demonstration avec au moins deux appareils, dont un organisateur et un joueur. Ne pas deployer en production sans ce test.
```

---

## CHANGEMENTS_V10_4_129.txt

```text
BPT 10.4.133 — Modifications du comptage stack

- Outils : « Comptage stack ».
- Plus de bouton « Copier le total » : le joueur valide son stack.
- Pendant l’analyse IA, encart avec animation de progression indéterminée.
- Après l’analyse, montant calculé + nombre de jetons + indice déclaré par le modèle.
- Couleurs de l’encart : vert haute, ambre moyenne, rouge basse, gris si non fournie.
- En cas d’erreur, rouge et pas d’enregistrement automatique.
- Photo réduite à 1280 px maximum, JPEG 80 %, encodage une seule fois.
- Décodage photo et lecture du jeton Firebase en parallèle.
- Historique local : dernière saisie en haut, « Modifier » remplace « Reprendre ».
- Référentiel : vert 25, bleu 50, noir 100, violet 500, jaune 1000, rose 5000, orange 10000.
- Compatibilité des anciennes réponses IA : red/rouge et brown/marron migrent vers leurs valeurs correspondantes.
- Ne modifie pas le Worker IA du club : il faut demander au service Gemini de reconnaître aussi les jetons jaunes.
- Le temps d'analyse du fournisseur est indépendant des performances du navigateur.
- À tester sur GitHub Pages, puis avec le service IA réel du club.
```

---

## CHANGEMENTS_V10_4_130.txt

```text
BPT 10.4.133 — Suivi des stacks des joueurs en lice

- En cliquant sur la tuile Joueurs, chaque joueur encore en lice affiche son dernier stack validé.
- Affiche la durée depuis l'enregistrement synchronisé (ex. « il y a 12 min »).
- Joueur sans relevé : « Stack non renseigné ».
- Éliminés : aucune valeur de stack affichée.
- Écran Comptage stack : aucune sélection de joueur ; profil connecté vérifié.
- Bouton Valider le stack : enregistre dans Firebase sous la session Live, pas dans localStorage.
- Historique personnel ordonné du plus récent au plus ancien, avec Modifier/Supprimer synchronisés.
- Relevés rafraîchis en temps réel sur les autres appareils, et durée actualisée chaque 30 s.
- En cas d'absence réseau, message d'échec ; ne prétend pas que le relevé a été synchronisé.
- Autres modifications v10.4.129 conservées : IA, encart de progression et de fiabilité, couleurs, accélération photo et labels.

SECURITE : les règles Firebase existantes autorisent tout utilisateur authentifié anonymement à écrire sous bpt/live_v3. Le contrôle côté client ne constitue pas une autorisation forte. Renforcer les règles du projet avant usage compétitif.

TESTS REQUIS : synchronisation multi-appareils, reconnexion hors ligne, changement de session, joueur éliminé et sécurité RTDB.
```

---

## CHANGEMENTS_V10_4_131.txt

```text
BPT v10.4.133 — Classement des joueurs par stack

- Dans Live → Joueurs, les joueurs encore en lice sont tries par stack valide decroissant.
- Un joueur sans stack valide se trouve apres les joueurs ayant une valeur connue.
- Les ex aequo gardent l'ordre initial de la liste des joueurs.
- Les joueurs elimines restent apres les joueurs en lice et sans stack affiche.
- Lorsqu'un nouveau stack est valide et synchronise, l'ordre est recalcule immediatement.
- Le montant et la duree ecoulee depuis la derniere saisie restent visibles.
- Les autres fonctions et le comptage IA et manuel de la v10.4.130 sont conserves.

Attention : le classement depend de la derniere saisie de chaque joueur, meme si les
saisies n'ont pas ete faites a la meme minute. Un stack non actualise ne constitue
pas une mesure actuelle fiable.

Sécurité : les règles Firebase de la base doivent restreindre l'écriture aux seuls
joueurs autorisés. Le contrôle par identite dans le navigateur n'est pas suffisant.
```

---

## CHANGEMENTS_V10_4_132.txt

```text
BPT v10.4.133 — retour au Live après validation du stack

- Cliquer sur « Valider le stack » déclenche l’enregistrement Firebase.
- Après succès confirmé, la fenêtre du compteur se ferme automatiquement et le Live redevient visible.
- Si la sauvegarde échoue, si le stack est vide ou si l’analyse est en cours, la fenêtre reste ouverte.
- L’historique, les 7 valeurs, l’IA, la synchronisation et le classement sont inchangés.
- Versions des ressources et du cache PWA mises à jour vers 10.4.133.

Déploiement : extraire le contenu à la racine du dépôt GitHub fracalemou/bpt.
Ne pas ajouter le dossier parent, mais bien son contenu.
```

---

## CHANGEMENTS_V10_4_133.txt

```text
BPT Live v10.4.133 — optimisation du délai d’analyse IA (sans modification des stacks)

1. Une seule requête IA par photo : suppression de la deuxième analyse automatique après JSON malformé.
2. Délai maximal de la requête réduit à 35 secondes ; en cas d’échec, le comptage manuel reste disponible.
3. Compression JPEG asynchrone à 73 % (résolution maximale 1 280 px conservée pour garder les détails des tranches).
4. Authentification Firebase et préparation photo en parallèle.
5. Affichage de la durée réelle dans l’encart : préparation et serveur séparés ; diagnostic local sans enregistrer ni transmettre les photos.
6. Annulation de la requête en cours lors d'un retour ou d'un changement de mode.

IMPORTANT : le temps d'inférence Gemini dépend du Cloudflare Worker du club.
Pour améliorer réellement le serveur, imposer un JSON structuré, limiter le nombre de tokens de sortie et éventuellement réduire le raisonnement (si le modèle le supporte).
Voir OPTIMISATION_CLOUDFLARE_GEMINI.md.

Le comptage manuel, les valeurs de jetons, l’historique, la tuile Joueurs et la validation sont inchangés.
```

---

## CHANGEMENTS_V10_4_134.txt

```text
BPT 10.4.134 — Live continu + rappels facultatifs

- AUCUNE pause automatique au changement de blind. Le Live ne s’arrête que par la commande Pause de l’organisateur.
- Le chronomètre continue durant la veille ; au réveil, l’application rattrape automatiquement les niveaux écoulés sur la base des échéances absolues.
- Rappel non bloquant « Compter mon stack / Ignorer » une fois par niveau de blind pour les joueurs connectés encore en lice. Aucun relevé n’est enregistré sans validation.
- En mode adaptatif, analyse du retard ou de l’avance pendant le niveau, modification des durées uniquement à partir du niveau suivant.
- Si plusieurs niveaux ont passé pendant la veille, adaptation appliquée aux niveaux successifs au moment de leur rattrapage.
- Le comptage manuel/IA, l’historique Firebase, le classement par stack et les autres fonctions Live sont conservés.

Vérification réelle multi-appareils et Firebase à effectuer avant tournoi.
```

---

## CHANGEMENTS_V10_4_135.txt

```text
BPT 10.4.135 — analyse IA plus rapide

Navigateur : le serveur IA est "réveillé" (connexion + démarrage du Worker) dès l'ouverture du scanner.
Serveur (à faire dans Cloudflare) : coller worker-rapide.js dans le Worker (Edit code > Deploy).
  - réponse structurée : 7 entiers + certitude (plus de liste de jetons ni de coordonnées) ;
  - consigne courte, maxOutputTokens 200 ;
  - réflexion du modèle réduite au minimum (essai automatique thinkingLevel minimal, puis thinkingBudget 0, puis sans) ;
  - cache du preflight CORS 24 h ;
  - la réponse contient timing.geminiMs / totalMs pour mesurer.
Comparer l'affichage « Durée : X s (préparation … ; serveur …) » avant/après sur 5 mêmes photos.
Les variables du Worker (GEMINI_API_KEY en Secret, ALLOWED_ORIGINS) restent inchangées.

Reconnaissance du jeu : l'IA identifie d'abord « Chips Palace » ou « East River Poker » (Moon/River) puis applique la bonne correspondance couleur → valeur
(Palace : marron=5000, rouge=10000 ; East River : rose=5000, orange=10000, rouge=5). Le jeu reconnu est affiché sous le résultat.
Les jetons de 5 (East River) ne sont pas dans le tableau : ils sont signalés mais non comptés.
Il faut recoller worker-rapide.js dans Cloudflare pour activer cette reconnaissance.

10.4.136 — Erreur HTTP 502 : le message précis du serveur (ex. « Gemini 403 : API key not valid ») s'affiche maintenant dans l'appli.
Worker : plafond de sortie relevé à 1500 jetons (la réflexion compte dans ce plafond), repli automatique sans schéma si Gemini refuse le schéma,
lecture tolérante d'un JSON entouré de texte, messages d'erreur détaillés et journal Cloudflare (Workers > Logs).
```

---

## CHANGEMENTS_V10_4_137.txt

```text
BPT 10.4.137 — correction diagnostic HTTP 502 du scanner IA

- Statut HTTP traité avant le décodage JSON, y compris erreur HTML Cloudflare.
- Codes 502 / 503 / 504 présentés comme indisponibilité du service.
- Nouvelle tentative facultative sur la même photo, sans deuxième appel automatique.
- Diagnostic minimal dans la console, sans image ni jeton.
- Le serveur Cloudflare nécessite une vérification distincte de ses journaux.
- Autres fonctionnalités issues de 10.4.136 inchangées.
```

---

## CHANGEMENTS_V10_4_138.txt

```text
- Suppression du titre visible « Comptage stack » dans la fenêtre de comptage.
- Suppression du bouton croix de fermeture dans cette fenêtre.
- La fermeture reste possible par clic hors fenêtre, touche Échap, ou après validation du stack.
```

---

## CHANGEMENTS_V10_4_139.txt

```text
BPT 10.4.139 — Retour automatique au Live

- Après confirmation de l'écriture du stack dans Firebase, le compteur se ferme automatiquement et le Live s'affiche.
- La fermeture n'utilise plus la croix supprimée en 10.4.138.
- Si la synchronisation échoue, la fenêtre et la saisie restent ouvertes.
- Mise à jour des références de ressources et du cache PWA vers 10.4.139 (PC et téléphone).
- Archive ZIP à fichiers racine : décompresser puis copier directement dans la racine du dépôt GitHub Pages.
```

---

## CHANGEMENTS_V10_4_140.txt

```text
BPT 10.4.140 — Choix du jeu de jetons à la création du Live

- Étape 1 « Paramètres de la partie » : choix Moon River (par défaut) / Chips Palace.
- Enregistrement du champ chipSet = moonriver ou palace dans bpt/live_v3/current (Firebase).
- Valeur conservée si l’organisateur retourne à l’étape de configuration avant lancement.
- Jeu affiché dans les informations du Live ; tous les appareils utilisent la donnée de la partie.
- Comptage IA : envoie chipSet au Worker Cloudflare. Aucun jeton de 5 points.
- Mise à jour cache PWA, scripts et version affichée.

IMPORTANT : mettre également à jour le Worker Cloudflare fourni séparément,
sinon l’ancienne version du Worker ignore le champ chipSet.
```

---

## CHANGEMENTS_V10_4_141.txt

```text
BPT 10.4.141 — Correction du choix des jetons et indication du jeu détecté

- Étape 1 « Paramètres de la partie » : jeu de jetons tout en haut, rendu plus visible et sélectionné sur Moon River par défaut.
- Formulaire mobile verticalement défilable pour éviter que les champs soient coupés ; bouton Continuer toujours accessible.
- Le scanner affiche « Jeu détecté : Moon River / Chips Palace / Indéterminé » d'après la réponse IA.
- Une divergence avec le jeu annoncé réduit la fiabilité affichée et déclenche un avertissement.
- Le Worker 10.4.141 fourni à part lit d'abord la valeur imprimée sur une face visible avant d'associer l'apparence aux autres jetons ; les 10 000 Moon River peuvent être bleu clair.
- Aucun jeton de 5 points.
- BPT et Worker à publier séparément ; le moteur Live, chrono et validations restent inchangés.
```

---

## CHANGEMENTS_V10_4_142.txt

```text
- Echec reseau/CORS du service IA : message utilisateur explicite, sans "Failed to fetch" brut.
- Aucun changement du moteur de comptage des jetons.
- Correspondance Moon River et Chips Palace conservee.
- Cache PWA et references versionnes 10.4.142.
- Pour un diagnostic complet, deployer aussi le Worker Cloudflare 10.4.142 avec /health.
```

---

## CHANGEMENTS_V10_4_146.txt

```text
Création de partie Live → étape 1 : deux boutons radio bien visibles Moon River (par défaut) et Chips Palace, hors de la grille compactée. La valeur enregistrée dans Firebase et envoyée au scanner reste chipSet. Cache PWA version 10.4.146.
```

---

## CHANGEMENTS_V10_4_147.txt

```text
Ajout des photos de référence dans Paramètres > Référentiel photographique. Jusqu’à 4 variantes par valeur et par jeu (Moon River/Chips Palace). Données compactées dans Firebase Realtime Database. Transmission des références au Worker via referenceImages.
```

---

## CHANGEMENTS_V10_4_148.txt

```text
Correction du formulaire de création Live mobile : le sélecteur Moon River / Chips Palace ne peut plus être écrasé par la grille à 2 lignes. Défilement vertical de l’étape 1, commandes conservées accessibles. Photos de référence conservées.
```

---

## CHANGEMENTS_V10_4_149.txt

```text
Le scanner transmet uniquement la photo du stack et le jeu choisi. Les photos de reference restent stockees dans les parametres, mais ne sont pas transmises a chaque analyse.
```

---

## CHANGEMENTS_V10_4_150.txt

```text
V10.4.150
- Worker (serveur-ia/worker-bpt-10.4.150.js) : invite dédiée Moon River (bleu 50 sombre vs bleu clair 10 000 -> orange), valeur imprimée prioritaire.
- Planche de référence : 1 image (une vignette étiquetée par valeur, issue de vos photos des Paramètres), mise en cache 12 h, envoyée avec la photo. Pas d'attente ajoutée (limite 1,5 s). Cache vidé à l'ajout/suppression d'une photo.
- HTTP 502 : le message exact (Gemini 4xx/5xx, secret absent, etc.) s'affiche dans l'appli. /health du Worker donne un diagnostic.
- Le choix Moon River (défaut) / Chips Palace à la création de partie existait déjà.
```

---

## CHANGEMENTS_V10_4_151.txt

```text
V10.4.151
- Le choix du jeu de jetons n'est plus demandé à la création de la partie (champ masqué, plus affiché dans le détail de la partie).
- Il se choisit sur l'écran d'analyse IA : Moon River (par défaut) / Chips Palace, mémorisé sur l'appareil.
- Changer de jeu pendant l'affichage d'un résultat relance l'analyse de la même photo avec la bonne consigne.
- Le Worker 10.4.150 reste valable sans changement.
```

---

## CHANGEMENTS_V10_4_152.txt

```text
V10.4.152
- Worker 10.4.152 : l'IA recense les jetons UN PAR UN (couleur + position) ; c'est le Worker qui additionne. Fini les totaux inventés (ex. 10 au lieu de 8).
- Photo envoyée en 1600 px (au lieu de 1280) pour mieux voir les tranches et les teintes.
- La photo affichée est annotée : un rond numéroté et coloré sur chaque jeton compté. Un jeton oublié, compté deux fois ou un rond sur un objet qui n'est pas un jeton se voit tout de suite.
- Il faut redéployer le Worker (serveur-ia/worker-bpt-10.4.152.js).
```

---

## CHANGEMENTS_V10_4_153.txt

```text
V10.4.153
- Plus aucune notion de type de jetons dans l'appli : pas de choix, pas d'avertissement « jeu différent ».
- Le Worker 10.4.153 reconnaît seul Moon River / Chips Palace, jeton par jeton, avec une consigne unique.
- Les planches de référence (si vous avez enregistré des photos) des deux jeux sont envoyées, étiquetées au nom du jeu.
- Redéployer le Worker : serveur-ia/worker-bpt-10.4.153.js.
```
