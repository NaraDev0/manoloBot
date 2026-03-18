const { Events } = require('discord.js');
const BotConfig = require('../models/BotConfig');

module.exports = {
    name: Events.ClientReady,
    once: true,
    async execute(client) {
        console.log(`🤖 Prêt ! Connecté en tant que ${client.user.tag}`);

        // On charge le dernier statut enregistré dans la base de données
        try {
            const config = await BotConfig.findOne({ botId: client.user.id });
            if (config) {
                client.user.setPresence({
                    activities: [{ name: config.statusText, type: config.statusType }],
                    status: config.statusState
                });
            }
        } catch (error) {
            console.error("Erreur de chargement du statut :", error);
        }
    },
};