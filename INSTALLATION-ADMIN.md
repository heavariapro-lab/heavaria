# Configuration de l'administration HEAVARIA

L'espace d'administration utilise Supabase (offre gratuite possible) pour l'authentification, la base de données et le stockage des photos.

1. Crée un projet sur https://supabase.com/ et note son URL et sa clé **anon/publishable** (ne partage jamais la clé service_role).
2. Dans Supabase > Authentication > Users, crée ton compte propriétaire avec ton adresse e-mail et un mot de passe solide.
3. Dans Supabase > SQL Editor, ouvre et exécute le fichier `supabase-setup.sql` après avoir remplacé les deux occurrences de `OWNER_EMAIL` par ton adresse e-mail exacte.
4. Dans `supabase-config.js`, renseigne `url` et `anonKey`.
5. Publie les fichiers sur la branche principale GitHub Pages.
6. Ouvre `/admin.html` et connecte-toi.

Les visiteurs lisent uniquement les œuvres publiées. Seule l'adresse e-mail propriétaire définie dans les politiques SQL peut gérer les œuvres et photos. Les photos sont redimensionnées et converties en WebP. « Retirer du site » masque une œuvre sans effacer sa fiche ; « Supprimer » l'efface définitivement.

Ne mets jamais une clé `service_role` dans le site, GitHub ou une conversation. Seule la clé publique anon/publishable est prévue dans `supabase-config.js`.


## Extensions HEAVARIA (fiches détaillées et newsletter)

Après la mise à jour du site, exécute aussi `supabase-growth-features.sql` dans Supabase > SQL Editor. Ce complément ajoute les dimensions des œuvres et la table sécurisée des inscriptions à la newsletter. Les favoris sont enregistrés localement dans le navigateur du visiteur ; l'archive des œuvres vendues et les statistiques admin se remplissent à partir des données existantes.
