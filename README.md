# Vie — mon coffre personnel

Appli web privée (installable sur iPhone et Mac) pour ranger infos de santé,
documents importants et échéances. Même base que `meteo` : **Vite + React + TypeScript + SCSS**,
publiée sur GitHub Pages avec `gh-pages`.

- **Interface** : GitHub Pages → `vie.mathiasvacher.fr`
- **Connexion + fiches** : Supabase (offre gratuite)
- **Documents** : liens vers **Google Drive** (les fichiers restent sur ton Drive),
  ou envoi chiffré dans l'appli pour les plus sensibles
- **Chiffrement de bout en bout** des fiches : titre, rubrique, notes, infos, liens…
  tout est chiffré dans le navigateur (AES-256-GCM) avec ta **phrase secrète**.
  Supabase ne stocke que des données illisibles.

Coût : **0 €**.

---

## Développement

```bash
npm install
npm run dev
```

Sans `.env.local`, l'appli tourne en **mode démo** : tout reste dans le navigateur.

## Mise en ligne (une seule fois)

### 1. Supabase

1. <https://supabase.com> → **New project**, région **Europe (Paris / Frankfurt)**.
2. **SQL Editor → New query** : colle `supabase/schema.sql` → **Run**.
3. **Authentication → Users → Add user → Create new user** : ton email + un mot de passe fort,
   coche « Auto Confirm User ».
4. **Authentication → Sign In / Providers** : **désactive « Allow new users to sign up »**.
   ⚠️ Étape la plus importante.
5. **Project Settings → API Keys** : copie l'URL du projet et la clé **publishable** (ou **anon**).
   **Jamais** la clé `secret` / `service_role`.
6. Crée `.env.local` à partir de `.env.example` :

   ```
   VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
   VITE_SUPABASE_KEY=sb_publishable_...
   ```

   `.env.local` est ignoré par git. La clé publique se retrouve dans le site publié :
   c'est normal, elle ne donne aucun droit sans connexion.

### 2. DNS OVH

Zone DNS de `mathiasvacher.fr` → **Ajouter une entrée** → **CNAME** :

| Sous-domaine | Cible |
|---|---|
| `vie` | `mathiasvacher.github.io.` |

### 3. Publier

```bash
npm run deploy
```

Construit le site et le pousse sur la branche `gh-pages`. Ensuite, sur GitHub :
**Settings → Pages → Source : Deploy from a branch → `gh-pages` / root**,
vérifie le domaine `vie.mathiasvacher.fr` et coche **Enforce HTTPS**.

Pour chaque mise à jour : `npm run deploy`.

### 4. Installer sur iPhone / Mac

- **iPhone** : Safari → `https://vie.mathiasvacher.fr` → Partager → **Sur l'écran d'accueil**.
- **Mac** : Safari → **Fichier → Ajouter au Dock**.

## Documents Google Drive

Dans une fiche → **Lier un fichier Google Drive** : dans Drive, clic droit sur le fichier →
**Partager → Copier le lien**, puis colle-le avec un nom.
Laisse l'accès **« Restreint »** : le lien ne s'ouvre que pour toi, connecté à ton compte Google.

À noter : les fichiers Drive ne sont pas chiffrés de bout en bout (Google y a accès, comme aujourd'hui).
Les fiches, elles, le sont.

## Structure

```
supabase/schema.sql         tables, règles de sécurité (RLS), stockage
src/
  config.ts                 lecture de .env.local
  types.ts                  modèle de données (fiche, documents…)
  data/categories.ts        rubriques (calquées sur le Drive « Documents administratifs »)
  services/crypto.ts        chiffrement (WebCrypto)
  services/backend.ts       Supabase + mode démo
  context/                  état du coffre (connexion, déverrouillage, fiches)
  hooks/                    routage par hash, thème clair/sombre
  components/               barre latérale, onglets mobile, cartes, visionneuse…
  pages/                    accueil, rubriques, échéances, fiche, éditeur, recherche
  scss/                     thème, base, styles par page
public/                     manifest, service worker, icônes (installation comme appli)
CNAME                       vie.mathiasvacher.fr (copié dans dist au build)
```

## Points à connaître

- **Phrase secrète** : irrécupérable. Range-la dans ton gestionnaire de mots de passe.
- **Pause Supabase** : un projet gratuit sans activité pendant 7 jours est mis en pause.
  On le relance en un clic, sans perte.
- **Verrouillage auto** après 10 min d'inactivité (`src/config.ts`).
