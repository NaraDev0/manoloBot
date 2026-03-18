const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, MessageFlags } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('purge')
        .setDescription('Supprime un grand nombre de messages dans ce salon.')
        // Réservé aux modérateurs (ceux qui ont la perm de gérer les messages)
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        
        // 1. Le nombre de messages à analyser/supprimer
        .addIntegerOption(option => 
            option.setName('nombre')
            .setDescription('Le nombre de messages à vérifier (entre 1 et 100)')
            .setMinValue(1)
            .setMaxValue(100)
            .setRequired(true))
            
        // 2. Optionnel : Cibler un seul utilisateur
        .addUserOption(option => 
            option.setName('utilisateur')
            .setDescription('Supprimer UNIQUEMENT les messages de cette personne')
            .setRequired(false)),

    async execute(interaction) {
        const amount = interaction.options.getInteger('nombre');
        const target = interaction.options.getUser('utilisateur');

        // On récupère les X derniers messages du salon
        const messages = await interaction.channel.messages.fetch({ limit: amount });

        // Si on a ciblé un utilisateur, on filtre la liste pour ne garder que ses messages
        let filteredMessages = messages;
        if (target) {
            filteredMessages = messages.filter(m => m.author.id === target.id);
        }

        try {
            // Discord a une règle stricte : on ne peut pas supprimer en masse des messages qui ont plus de 14 jours.
            // Le "true" à la fin de bulkDelete dit au bot d'ignorer automatiquement les vieux messages pour ne pas planter.
            const deletedMessages = await interaction.channel.bulkDelete(filteredMessages, true);

            // On crée un petit message de confirmation invisible pour les autres (Ephemeral) pour ne pas polluer le salon qu'on vient de nettoyer
            const embed = new EmbedBuilder()
                .setColor('#00FF00')
                .setDescription(`🧹 **${deletedMessages.size}** message(s) ${target ? `de **${target.tag}** ` : ''}ont été nettoyés avec succès.`);

            await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });

        } catch (error) {
            console.error("Erreur lors de la purge :", error);
            await interaction.reply({ content: '❌ Une erreur est survenue lors de la suppression des messages.', flags: MessageFlags.Ephemeral });
        }
    }
};