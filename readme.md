
# 🤖 Manolo Bot

Manolo est un bot Discord multifonction ultra-complet, développé avec Discord.js (v14) et MongoDB. 
Pensé pour la gestion de communautés exigeantes et les réseaux de streamers (comme Be Focused), il intègre des systèmes avancés de modération globale, d'engagement et de support.

## ✨ Fonctionnalités Principales

### 🌐 Modération Globale & Réseau
* **G-Ban Inter-serveurs :** Bannissement synchronisé d'un utilisateur toxique sur tous les serveurs du réseau.
* **Bouclier Anti-Intrusion :** Blocage automatique des membres blacklistés dès leur arrivée.
* **Système de Casier :** Avertissements (warns) enregistrés avec identifiants uniques.
* **Lockdown :** Verrouillage d'urgence (`/lock all`) et purge de messages.

### 🎫 Support & Utilitaire
* **Tickets Avancés :** Création de salons privés de support, ajout/retrait de membres, claim, et génération de transcripts textuels automatiques à la fermeture.
* **Vocaux Temporaires :** Création de salons vocaux sur-mesure dès la connexion à un salon maître, et suppression automatique quand ils sont vides.

### 🌟 Engagement & Stream
* **Système de Niveaux :** Gain d'XP par message (avec cooldown anti-spam), commandes `/rank` et `/leaderboard`.
* **Annonces Live :** Commande générant des embeds personnalisés pour Twitch, Kick et YouTube.

### 👑 Sécurité Super-Admin
* Privilèges stricts réservés au propriétaire du bot (Owner) et à ses Super-Admins désignés.
* Contrôle du statut du bot (Joue, Regarde, Streame) sauvegardé en base de données pour persister aux redémarrages.

## 🛠️ Prérequis

Pour faire tourner Manolo, vous aurez besoin de :
* [Node.js](https://nodejs.org/) (v16.9.0 ou supérieur)
* Un cluster [MongoDB](https://www.mongodb.com/atlas/database) (gratuit)
* Un bot Discord créé sur le [Portail Développeur Discord](https://discord.com/developers/applications)

## 🚀 Installation

1. **Cloner le dépôt :**
   ```
   git clone [https://github.com/ton-pseudo/manoloBot.git](https://github.com/ton-pseudo/manoloBot.git)
   cd manoloBot
    ```

2.  **Installer les dépendances :**

    ```
    npm install
    ```

3.  **Configurer l'environnement :**
    Créez un fichier `.env` à la racine du projet et ajoutez vos identifiants :

    ```
    TOKEN=votre_token_discord
    CLIENT_ID=votre_id_d_application
    MONGO_URI=votre_lien_mongodb
    OWNER_ID=votre_id_discord_personnel
    ```

4.  **Déployer les commandes (Slash Commands) :**

    ```
    node deploy-commands.js
    ```

5.  **Démarrer Manolo :**

    ```
    node index.js
    ```

## 📜 Licence

Ce projet est sous licence MIT. Voir le fichier [LICENSE](https://mit-license.org/) pour plus de détails.

-----

*Créé et développé par Mikaël.*