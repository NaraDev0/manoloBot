const { Events } = require('discord.js');
const Level = require('../models/Level');

// Petit système pour éviter le spam (1 message par minute donne de l'XP)
const cooldowns = new Set();

module.exports = {
    name: Events.MessageCreate,
    async execute(message, client) {
        // On ignore les messages des bots et les messages privés
        if (message.author.bot || !message.guild) return;

        // On vérifie le cooldown pour éviter que quelqu'un spam pour xp vite
        if (cooldowns.has(message.author.id)) return;

        try {
            // On cherche le membre dans la base de données
            let userLevel = await Level.findOne({ userId: message.author.id, guildId: message.guild.id });

            // S'il n'existe pas encore, on lui crée un profil
            if (!userLevel) {
                userLevel = new Level({
                    userId: message.author.id,
                    guildId: message.guild.id,
                });
            }

            // On lui donne une quantité aléatoire d'XP (entre 15 et 25)
            const xpAmount = Math.floor(Math.random() * 11) + 15;
            userLevel.xp += xpAmount;

            // On calcule l'XP nécessaire pour le prochain niveau (Niveau actuel * 100)
            const xpNeeded = (userLevel.level + 1) * 100;

            // S'il a assez d'XP pour monter de niveau
            if (userLevel.xp >= xpNeeded) {
                userLevel.level += 1;
                userLevel.xp -= xpNeeded; // On garde le surplus d'XP pour le niveau suivant

                // On envoie un petit message de félicitations dans le salon
                message.reply(`🎉 Félicitations <@${message.author.id}>, tu viens de passer au **Niveau ${userLevel.level}** !`);
            }

            // On sauvegarde dans la base de données
            await userLevel.save();

            // On ajoute l'utilisateur au cooldown pour 60 secondes
            cooldowns.add(message.author.id);
            setTimeout(() => {
                cooldowns.delete(message.author.id);
            }, 60000); // 60000 millisecondes = 1 minute

        } catch (error) {
            console.error("Erreur lors de l'ajout d'XP :", error);
        }
    }
};