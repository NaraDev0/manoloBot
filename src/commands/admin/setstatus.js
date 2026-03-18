const { SlashCommandBuilder, PermissionFlagsBits, ActivityType, MessageFlags } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setstatus')
        .setDescription('Modifie le statut et l\'activité du bot Manolo.')
        // Réservé aux administrateurs
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        
        // 1. Le type d'activité (Menu déroulant)
        .addStringOption(option =>
            option.setName('type')
            .setDescription('Le type d\'activité')
            .setRequired(true)
            .addChoices(
                { name: '🎮 Joue à', value: 'Playing' },
                { name: '📺 Regarde', value: 'Watching' },
                { name: '🎧 Écoute', value: 'Listening' },
                { name: '🏆 Participe à', value: 'Competing' },
                { name: '🔴 Streame', value: 'Streaming' }
            ))
            
        // 2. Le texte qui suit l'activité
        .addStringOption(option =>
            option.setName('texte')
            .setDescription('Le texte affiché (ex: "Be Focused", "vos tickets", etc.)')
            .setRequired(true))
            
        // 3. (Optionnel) L'état de la pastille de couleur
        .addStringOption(option =>
            option.setName('etat')
            .setDescription('La pastille de couleur du bot')
            .setRequired(false)
            .addChoices(
                { name: '🟢 En ligne', value: 'online' },
                { name: '🌙 Inactif', value: 'idle' },
                { name: '⛔ Ne pas déranger', value: 'dnd' },
                { name: '👻 Invisible', value: 'invisible' }
            )),

    async execute(interaction, client) {
        const config = await BotConfig.findOne({ botId: client.user.id }) || new BotConfig({ botId: client.user.id });
        
        // VÉRIFICATION SUPER ADMIN OU OWNER
        if (interaction.user.id !== process.env.OWNER_ID && !config.superAdmins.includes(interaction.user.id)) {
            return interaction.reply({ content: '❌ Seul un Super Admin peut changer le statut.', flags: MessageFlags.Ephemeral });
        }

        const typeChoice = interaction.options.getString('type');
        const text = interaction.options.getString('texte');
        const statusChoice = interaction.options.getString('etat') || 'online';

        let activityType = 0; // Playing par défaut
        if (typeChoice === 'Playing') activityType = 0;
        if (typeChoice === 'Streaming') activityType = 1;
        if (typeChoice === 'Listening') activityType = 2;
        if (typeChoice === 'Watching') activityType = 3;
        if (typeChoice === 'Competing') activityType = 5;

        // On met à jour le bot
        client.user.setPresence({ activities: [{ name: text, type: activityType }], status: statusChoice });

        // On sauvegarde dans la base de données pour le prochain redémarrage !
        config.statusType = activityType;
        config.statusText = text;
        config.statusState = statusChoice;
        await config.save();

        await interaction.reply({ content: `✅ Statut mis à jour et sauvegardé !`, flags: MessageFlags.Ephemeral });
    }
};