# hackathon

# GlobalStudent — Plan et architecture

**Dossier de conception · Hackathon · Version 1.0**  
Équipe de trois personnes | Pilote proposé : Rennes et Bruz

## 1. Vision et périmètre

GlobalStudent accompagne les étudiants à chaque étape de leur parcours en reliant un besoin concret à des personnes expérimentées, des ressources fiables et des actions personnalisées. Les étudiants internationaux sont la cible initiale, sans exclure les étudiants français. La valeur ajoutée est la continuité entre installation, intégration, stages et départ.

**Parcours de référence :** un nouvel étudiant admis à l'ENSAI renseigne sa situation, reçoit une checklist, ouvre « Trouver un logement », consulte les ressources et contacte un étudiant recommandé. Il peut ensuite publier une annonce ou chercher un stage et retrouver des étudiants ayant effectué un stage comparable.

| Priorité | Fonctionnalités |
|---|---|
| P0 — cœur | Authentification, profil, besoins et compétences d'entraide, recherche, matching contextuel explicable, ressources, checklist personnalisée, demandes de contact |
| P1 — rétention | Expériences de stages, étiquette recherche de stage, annonces d'achat/vente et colocation |
| P2 — évolution | Assistant IA sourcé, messagerie temps réel, notifications, réputation, partenariats institutionnels |

Les annonces sont des mises en relation, sans paiement. La rubrique stages privilégie les retours d'expérience et l'entraide, sans agréger des offres externes pour le MVP. Le prototype HTML associé utilise uniquement des données fictives et un stockage local ; il ne représente pas une implémentation de production.

## 2. Architecture fonctionnelle et technique

Cette section présente les choix envisagés lors de la conception. Le prototype actuel et ses commandes de démarrage sont décrits dans [Architecture du prototype](#architecture-du-prototype).

```text
Profil + situation + besoin exprimé
              |
     Personnalisation contextuelle
       /          |          \
  Profils      Ressources   Checklist
       \          |          /
          Tableau de bord
          + Opportunités
```

| Composant | Choix proposé et responsabilité |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS : interface responsive, formulaires, navigation |
| Backend | FastAPI, Python, Pydantic : API REST, validation, règles métier, matching |
| Persistance | PostgreSQL sur Supabase, SQLAlchemy, Alembic : données, requêtes, migrations |
| Authentification | Supabase Auth : inscription et connexion ; FastAPI vérifie les JWT |
| Images | Supabase Storage : avatars et annonces, accès contrôlé |
| Collaboration | GitHub, branches courtes, PR, GitHub Actions, pytest et lint |

Monolithe modulaire en couches : un seul backend, un frontend, une base. Éviter les microservices et les modèles ML entraînés tant qu'aucune donnée d'interaction n'est disponible.

```text
React -> API REST (HTTPS + Bearer JWT)
              |
      Controllers / Routers
              |
          Services métier
              |
      Repositories / DAO
              |
       PostgreSQL / Supabase

React -> Supabase Auth -> JWT
FastAPI -> vérification JWT -> contrôle d'accès
```

Controllers : HTTP, validation, dépendances d'authentification. Services : logique métier et transactions. Repositories : requêtes SQL et persistance. Models : entités SQLAlchemy. Schemas : contrats Pydantic d'entrée/sortie. Le frontend ne reçoit jamais de clé serveur ni de connexion directe privilégiée à PostgreSQL.

## 3. Structure du dépôt

```text
GlobalStudent/
  backend/
    src/
      main.py
      controllers/     # profile, resource, recommendation,
                       # checklist, listing, connection
      services/        # mêmes domaines métier
      repositories/    # accès aux données
      models/          # entités SQLAlchemy
      schemas/         # contrats Pydantic
      core/            # config, database, security
      recommendation/  # scoring.py, matching.py, weights.py
    migrations/
    tests/
    pyproject.toml
    .env.example
  frontend/
    src/
      components/
      pages/
      features/
      hooks/
      api/
      types/
      App.tsx
    package.json
  data/                # ressources, règles, profils fictifs
  scripts/seed_database.py
  docs/                # architecture et contrats API
  .github/workflows/
  .gitignore
  README.md
```

Les modules métier doivent dépendre des repositories, pas des controllers. Injecter les sessions SQLAlchemy et les dépendances de services. Utiliser des transactions courtes par requête et conserver une seule source de vérité pour les schémas et les migrations.

## 4. Modèle relationnel

PK = clé primaire ; FK = clé étrangère ; UQ = contrainte d'unicité. Les UUID des profils correspondent aux comptes Supabase Auth. Les champs privés ne font pas partie des réponses publiques.

| Table | Champs principaux |
|---|---|
| cities | id PK, name, country_code, latitude, longitude |
| schools | id PK, name, city_id FK, website |
| profiles | id PK, first_name, last_name, school_id FK, city_id FK, academic_year, status, arrival_date, country_of_origin (facultatif), bio, avatar_url, available_to_help, created_at |
| profile_context | profile_id PK/FK, destination_country, departure_country, nationality (facultative, privée), residence_status (privé), housing_status, arrival_stage, preferences JSONB |
| tags | id PK, name UQ, category |
| profile_tags | profile_id FK, tag_id FK, intent ; PK composite sur les trois |
| experiences | id PK, profile_id FK, company, job_title, domain, city_id FK, start_date, end_date, description, available_for_questions |
| resources | id PK, title, description, url, category, source_type, country_code, city_id FK nullable, school_id FK nullable, last_verified_at, is_active |
| task_templates | id PK, title, category, description, applicability_rules JSONB, priority, relative_deadline_days |
| user_tasks | id PK, profile_id FK, task_template_id FK, status, due_date, completed_at ; UQ(profile_id, task_template_id) |
| task_resources | task_template_id FK, resource_id FK ; PK composite |
| task_tags | task_template_id FK, tag_id FK ; PK composite |
| listings | id PK, seller_id FK, title, description, category, price, currency, city_id FK, image_url, status, created_at |
| connection_requests | id PK, sender_id FK, receiver_id FK, message, status, created_at, responded_at |
| blocks / reports | id PK, reporter_id FK, target_id FK, reason, status (selon la table) |

Relations : une ville possède plusieurs écoles ; un profil appartient à une école et une ville ; un profil possède plusieurs expériences, annonces et tâches ; profils et tags sont en relation N:N ; tâches et ressources également. Les demandes de contact relient deux profils.

**Contraintes :** prix non négatif, dates cohérentes, statuts contrôlés, interdiction de s'auto-contacter, pas de doublon de demande en attente pour une même paire. Index sur school_id, city_id, tags, catégorie et statut d'annonce. Suppressions en cascade sur les données dépendantes quand approprié ; conserver ou anonymiser les signalements selon la politique de conservation.

Le plan initial prévoyait les intentions CAN_HELP, SEEKING et INTERESTED_IN. Le prototype utilise désormais les XP de quête pour le matching. La même personne peut demander de l'aide sur les stages et proposer de l'aide sur le logement.

## 5. Moteur de recommandation

### 5.1 Matching de personnes

Approche content-based : filtrer les candidats par besoin, disponibilité, consentement et blocages ; exclure l'utilisateur lui-même. Exiger une expérience ou une étiquette CAN_HELP pertinente. Calculer ensuite les similarités entre 0 et 1, puis classer les candidats et retourner des raisons explicables.

Score S(u,v|b) = somme des poids w_k(b) multipliés par les similarités s_k(u,v). Les poids totalisent 1.

| Critère | Logement | Administration | Stage | Scolarité |
|---|---:|---:|---:|---:|
| Établissement | 15 % | 5 % | 25 % | 45 % |
| Localisation | 40 % | 10 % | 5 % | 5 % |
| Parcours | 5 % | 35 % | 10 % | 10 % |
| Expérience du besoin | 30 % | 40 % | 50 % | 30 % |
| Disponibilité | 10 % | 10 % | 10 % | 10 % |

Les poids sont indicatifs, non appris. La proximité peut être calculée par ville dans le MVP, puis par distance géographique si des coordonnées sont disponibles. Le parcours ne doit pas se réduire à la nationalité ; les données facultatives ne doivent pas être révélées dans les explications si elles sont privées.

Pour les critères manquants, renormaliser les poids connus si la couverture pondérée est suffisante (seuil initial proposé : 60 %). Exclure les candidats sans compétence pertinente. Si aucun candidat ne correspond, proposer les ressources et organismes, plutôt que des profils hors sujet.

```python
def score(similarities, weights):
    known = [(weights[k], v) for k, v in similarities.items()
             if k in weights and v is not None]
    coverage = sum(w for w, _ in known)
    if coverage < 0.60:
        return None
    return sum(w * v for w, v in known) / coverage
```

Le score est un classement de pertinence, pas une probabilité de réussite. Évaluer la qualité à l'aide de scénarios annotés, Precision@k, taux de demandes acceptées et retours utilisateurs. Vérifier les effets de biais et diversifier les recommandations en cas d'ex aequo.

### 5.2 Ressources et opportunités

Filtrer les ressources selon catégorie, destination, ville, établissement et conditions d'applicabilité. Favoriser les sources officielles vérifiées, puis organismes et ressources pratiques. Afficher source et date de vérification. Les annonces sont filtrées par disponibilité, catégorie, localisation, prix et besoin. Les stages sont recherchés par domaine, entreprise, poste et école.

### 5.3 Checklist personnalisée

Moteur de règles déterministes, et non génération libre par IA. Exemples : si logement absent, proposer la recherche de logement ; avant une mobilité internationale, proposer de vérifier les conditions d'entrée et de séjour ; si stage recherché, proposer de préparer le CV et de trouver des étudiants expérimentés.

La génération doit être idempotente : créer uniquement les tâches manquantes, conserver le statut et les tâches terminées. Archiver les tâches devenues non pertinentes sans effacer l'historique. Ne pas inventer d'échéances administratives ; distinguer dates indicatives et dates officielles vérifiées. Les informations privées nécessaires à l'éligibilité restent privées.

Chaque tâche retourne ses ressources, les profils recommandés et les organismes utiles. ChecklistService orchestre ResourceService et RecommendationService sans créer de dépendance circulaire.

## 6. Contrats API REST

Toutes les routes privées nécessitent un JWT valide. Les identifiants du compte sont issus du JWT, jamais d'un champ user_id fourni par le client. Pagination, filtres, schémas de réponse et erreurs cohérentes : 400/422, 401, 403, 404, 409.

| Méthode | Route | Responsabilité |
|---|---|---|
| POST | /profiles | Initialiser le profil |
| GET / PATCH | /profiles/me | Lire / modifier son profil |
| GET | /profiles | Recherche multicritère paginée |
| GET | /profiles/{id} | Profil public |
| POST | /profiles/me/experiences | Ajouter un stage |
| GET | /tags | Catalogue des étiquettes |
| PUT | /profiles/me/tags | Actualiser ses intentions |
| GET | /recommendations/people | Classement selon le besoin |
| GET | /recommendations/resources | Ressources contextualisées |
| GET | /resources | Recherche et filtres |
| POST | /checklist/generate | Synchroniser ses tâches |
| GET | /checklist | Lire ses tâches |
| GET | /checklist/{id}/suggestions | Profils et ressources associés |
| PATCH | /checklist/{id} | Changer le statut |
| GET / POST | /listings | Rechercher / publier une annonce |
| PATCH | /listings/{id} | Modifier sa propre annonce |
| GET / POST | /connections | Lister / demander un contact |
| PATCH | /connections/{id} | Accepter, refuser ou annuler |
| POST | /reports | Signaler un contenu ou profil |

Exemple de réponse à GET /recommendations/people?need=housing :

```json
{
  "need": "housing",
  "recommendations": [
    {
      "profile_id": "demo-sarah",
      "score": 0.94,
      "reasons": ["Même école", "Expérience logement"]
    }
  ]
}
```

Le frontend peut commencer avec des mocks JSON respectant ces contrats. Ajouter les schémas OpenAPI et des exemples de réponses au dépôt dès le départ.

## 7. Frontend et parcours utilisateur

Navigation principale : Accueil, Explorer, Ressources, Opportunités, Profil. L'onboarding collecte uniquement les champs utiles et permet de modifier les préférences. L'accueil affiche progression, tâches restantes, besoins et recommandations. Explorer filtre les profils par école, ville, domaine et besoin. La page profil présente l'expérience et les demandes d'entraide. Ressources centralise les liens et organismes. Opportunités affiche les annonces et les expériences de stages. Les demandes de contact sont accessibles depuis le profil ou la navigation.

Exigences UX : mobile-first, clavier accessible, états de chargement, d'erreur et de liste vide, consentement clair, explication du classement. Une personne peut utiliser les ressources même si la communauté est encore vide.

## 8. Plan de réalisation et répartition

| Phase | Livrable / critère de sortie |
|---|---|
| 1. Cadrage | MVP, modèle relationnel, contrats API, scénarios et maquettes validés en équipe |
| 2. Infrastructure | Dépôt, base, migrations, données de démonstration, API et frontend démarrent |
| 3. Profils | Authentification, onboarding, tags, recherche et modification de profil |
| 4. Personnalisation | Matching explicable, règles de tâches, progression persistée |
| 5. Ressources et contact | Ressources contextualisées, suggestions par tâche, demandes de contact |
| 6. Opportunités | Expériences de stage, recherche de stage, publication et filtres d'annonces |
| 7. Validation | Parcours complet testé, autorisations vérifiées, déploiement et pitch prêt |

| Responsable | Missions |
|---|---|
| Membre 1 — Backend | Base, migrations, authentification, profils, annonces, contacts, autorisations, déploiement |
| Membre 2 — Frontend | Design, onboarding, dashboard, profils, ressources, annonces, intégration API |
| Membre 3 — Data / métier | Matching, scoring, règles de checklist, ressources, données de démonstration, tests algorithmiques |

Les trois membres valident le schéma et les contrats API ensemble. Les tâches 3 à 6 peuvent être menées en parallèle. Branches feature courtes, PR fréquentes, intégration continue sur main. Prévoir des points d'intégration réguliers. La durée du hackathon n'étant pas connue, aucun calendrier horaire n'est imposé : réserver une part significative du temps final aux tests et à la démonstration.

## 9. Qualité, sécurité et déploiement

- Auth : vérifier signature JWT, expiration, émetteur et audience attendus ; HTTPS ; aucune clé privilégiée côté client. Vérifier les droits sur chaque objet, notamment tâches, annonces et demandes de contact.
- Confidentialité : minimisation des données, champs sensibles non publics, consentement au matching, suppression du compte, pas de coordonnées privées exposées automatiquement. Définir les durées de conservation.
- Modération : blocage, signalement, prévention du spam, contenus d'annonces contrôlés, aucune transaction financière sur la plateforme MVP.
- Tests unitaires : scoring, données manquantes, changement de besoin, règles, idempotence. Tests API : 401/403, propriété, doublons, filtres et pagination. Tests d'intégration : inscription > checklist > suggestion > contact ; publication > recherche d'annonce ; mise à jour du profil > recommandations.
- CI : lint Ruff, pytest, contrôle TypeScript et build frontend. Déploiement : hébergeur statique pour React, hébergeur Python pour FastAPI, Supabase pour PostgreSQL/Auth/Storage. Variables d'environnement, CORS limité aux origines attendues, migrations et seed séparés. Environnement de démonstration isolé des données réelles.

## 10. Démonstration et validation produit

Scénario jury : (1) modifier le profil d'un étudiant en mobilité ; (2) afficher les tâches personnalisées ; (3) ouvrir la tâche logement ; (4) consulter les raisons d'un matching et les ressources ; (5) envoyer une demande de contact ; (6) découvrir et publier une annonce ; (7) activer la recherche de stage, consulter une expérience et constater le changement des recommandations. Terminer sur la transmission d'expérience aux futurs étudiants.

Indicateurs à mesurer lors d'un pilote : temps pour trouver une ressource, taux de réponse aux demandes, taux de tâches terminées, taux de recommandations jugées utiles, rétention par étape du parcours. Ne pas présenter ces indicateurs comme des résultats acquis avant une expérimentation.

## 11. Risques et décisions à valider

| Risque | Réponse proposée |
|---|---|
| Masse critique insuffisante | Pilote école/ville, ambassadeurs, ressources utilisables sans communauté |
| Conseils obsolètes | Distinguer officiel, organisme et témoignage ; vérifier les sources régulièrement |
| Manque de motivation des anciens | Stages, annonces, entraide réciproque, disponibilité configurable |
| Recommandations trop homogènes | Expérience et besoin prioritaires, diversité, origine facultative |
| Dispersion du MVP | P0 avant P1 ; P2 seulement si capacité restante |
| Faux profils et arnaques | Vérification du statut si possible, blocage, signalement, aucun paiement |

Décisions proposées à confirmer : stack, ville pilote, liste de catégories, pondérations, hébergement, règles de confidentialité et partage des responsabilités. Les ressources administratives doivent être vérifiées sur leurs sites officiels avant une mise en production. L'assistant IA sourcé est un prolongement facultatif, pas une dépendance du MVP.

---

# Prototype — lancer le projet

Réseau social construit autour du parcours étudiant : profil passé / présent / futur, roadmap personnalisée,
matching explicable, carte des écoles, forum Q&R, guides pratiques et base de données collaborative.

Démo : une communauté **fictive** d'étudiants à Rennes (Alex arrive de Montréal pour intégrer l'ENSAI).

> 📘 **Nouveau dans l'équipe ?** Lis le guide complet : [docs/ONBOARDING.md](docs/ONBOARDING.md)
> (installation, architecture, modèle de données, matching, roadmap, API, frontend, recettes, dépannage).

> Le nom n'est pas encore choisi : il se change à **un seul endroit** côté frontend
> (`frontend/src/config.ts`) et via la variable d'environnement `APP_NAME` côté API.

## Lancer le projet

Prérequis : Python 3.11+ et Node.js 20+.

```powershell
# 1. Backend (FastAPI) — http://localhost:8000/docs
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
```

```powershell
# 2. Frontend (React + Vite) — http://localhost:5173
cd frontend
npm install
npm run dev
```

Au premier démarrage, FastAPI crée les tables dans `backend/globalstudent.db` (SQLite par défaut),
puis charge les scripts de `backend/database/demo/` si la table des profils est vide.
Les démarrages suivants conservent les comptes et leur progression.

| Commande | Effet |
| --- | --- |
| `.venv\Scripts\python -m app.seed` (depuis `backend/`) | Supprime et recrée les tables de l’application dans la base configurée, puis charge la démo |
| `.venv\Scripts\python -m pytest` (depuis `backend/`) | Tests API (matching, roadmap, droits, forum, modération) |
| `npm run build` (depuis `frontend/`) | Build de prod : FastAPI sert alors aussi le site sur http://localhost:8000 |

Réserve la commande de remise à zéro à une base de démonstration.

Pour utiliser PostgreSQL / Supabase : définir `DATABASE_URL` (ex. `postgresql+psycopg://…`) et installer le driver.

## Comptes de démo

Mot de passe commun : `rennes2026` (cartes cliquables sur la page de connexion).

| Compte | Rôle dans la démo |
| --- | --- |
| `alex@demo.student` | Personnage principal : arrive à Rennes, cherche un logement, visa en cours |
| `mateo@demo.student` | Erasmus à l'INSA, cherche un stage (montre un matching différent) |
| `sarah@demo.student` | ENSAI 2e année, a trouvé un logement à Rennes (meilleur match logement) |
| `camille@demo.student` | Modératrice : file de validation des contributions |

## Parcours de démonstration (3 min)

**Branche `handover` — démo principale : la passation.** Chaque semestre, des étudiants quittent la ville au
moment où d'autres arrivent ; ceux qui partent ont exactement ce dont les nouveaux ont besoin (chambre, vélo,
meubles, astuces, contacts). Sarah quitte Rennes 2 jours avant l'arrivée d'Alex, dans la même école : Alex
demande à reprendre sa chambre, Sarah accepte, une conversation s'ouvre. Scénario complet et architecture :
[docs/HANDOVER.md](docs/HANDOVER.md).


**Démo principale : le parcours** (scénario détaillé dans [docs/QUESTS.md](docs/QUESTS.md#6-demo-scenario-spec-121)).
La roadmap est la page d'accueil ; chaque étape contient les quêtes, les étudiants, les guides et un bouton
« Ask the community ». Depuis l'étape *Find accommodation*, Alex publie une quête logement → Sarah la rejoint → Alex la marque terminée → Sarah confirme (+60 XP) →
Alex rédige une fiche de connaissance → rejoint le café d'accueil de la chaîne « Your first month in Rennes » →
échange ses Campus Coins contre un café. Quand la quête est terminée, l'étape est cochée sur son parcours.
**Switch demo account** (menu du compte, en haut à droite) change de compte en un clic.

Extensions possibles :

1. **Profil** — `/profile/1` : parcours passé → présent → futur d'Alex ; `/home` : roadmap (1/10 faite, 1 en cours).
2. **Matching** — *People* → *Housing* : les XP de quête de Sarah et ses raisons de matching → *Connect*.
3. **Explore** — `/explore` : carte de Rennes, fiche ENSAI avec ses étudiants.
   **Community** — question « What associations are available at ENSAI? » : Alex accepte la réponse de Sarah.
4. **Contribution** — `/contribute` : proposer *ESIR* (clic sur la carte + source), puis se connecter en
   Camille → `/admin` → *Approve* → l'école apparaît dans Explore. La file contient aussi « INSA de Rennes »,
   détecté comme doublon.
5. Extension : `/resources` (guide de Rennes, visa, CAF), reliés aux tâches de la roadmap.

## Publier une quête et comprendre les XP

Sur mobile, touche **Post** au centre de la barre de navigation. Sur ordinateur, clique sur **Post a quest** dans l’en-tête. Choisis une catégorie, remplis les détails, puis vérifie l’affiche et sa visibilité avant de publier. Tu retrouveras ta quête sous **Quests → Mine**.

Dans **Community → People**, chaque profil recommandé affiche ses XP de quête et son pourcentage de correspondance avec ton besoin. Les XP proviennent des récompenses de participation aux quêtes terminées. Pour le logement, 60 XP apportent 18 points au score sur 100 si le profil remplit aussi un autre critère, par exemple habiter dans la ville recherchée. À partir de 100 XP, cette contribution atteint son maximum de 30 points. [Détail des règles de matching](docs/ONBOARDING.md#72-contextual-matching--servicesmatchingpy)

## Architecture du prototype

GlobalStudent reste un monolithe modulaire avec un frontend React, une API FastAPI et une base SQL.

```mermaid
flowchart LR
    UI[React] --> HTTP[Routeurs FastAPI]
    HTTP --> Services[Services applicatifs et métier]
    Services --> DAO[DAO SQLAlchemy]
    DAO --> DB[(SQLite ou PostgreSQL)]
    SQL[Scripts SQL de démonstration] --> Bootstrap[Initialisation]
    Bootstrap --> DAO
    Bootstrap --> Services
```

| Emplacement | Responsabilité |
| --- | --- |
| `frontend/src/` | Pages React, composants et client API |
| `backend/app/main.py`, `routers/`, `security.py` | Démarrage, routes HTTP et dépendances d’authentification |
| `backend/app/schemas.py`, `serializers.py` | Validation Pydantic et projection des champs retournés par l’API |
| `backend/app/services/` | Cas d’usage, règles de propriété, calcul du matching, roadmap, modération et transactions |
| `backend/app/dao/` | Requêtes et opérations de persistance par domaine, sous la transaction du service appelant |
| `backend/app/models.py`, `database.py` | Tables et relations SQLAlchemy, moteur et session par requête |
| `backend/app/bootstrap.py`, `backend/database/demo/` | Création du schéma et chargement transactionnel du jeu de démonstration |

Pour modifier la démo, édite le fichier SQL du domaine concerné. Par exemple, `03_roadmap_and_resources.sql`
contient les règles de checklist et les guides. Le moteur de roadmap calcule les tâches à partir des profils
et des règles, puis `05_roadmap_progress.sql` applique la progression initiale d’Alex.
Le [guide d’onboarding](docs/ONBOARDING.md#10-demo-data) détaille les paramètres SQL et les étapes de modification.

## À faire avant la présentation

- **Vérifier les guides administratifs** (`backend/database/demo/03_roadmap_and_resources.sql`) : liens officiels et étapes.
  `last_verified` est volontairement vide (affiché « not verified yet ») : renseigner une date une fois vérifié.
- Les noms de programmes et coordonnées des écoles sont simplifiés/approximatifs ; étudiants, entreprises,
  questions et messages sont fictifs.
- Mettre le vrai lien de don dans `frontend/src/pages/Support.tsx` (`DONATION_URL`).
- Auth de démo (tokens en base) : à remplacer par Supabase Auth pour une vraie mise en ligne.
