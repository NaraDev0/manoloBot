const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder } = require('discord.js');
const Guild = require('../../models/Guild'); // On importe notre modèle de base de données

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setup')
        .setDescription('Configure le bot Manolo pour ce serveur.')
        // Seuls les administrateurs verront cette commande
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        
        // Option 1 : Choisir un salon pour les logs
        .addChannelOption(option => 
            option.setName('salon_logs')
            .setDescription('Le salon où Manolo enverra les logs de modération.')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true))
            
        // Option 2 : Choisir le rôle modérateur
        .addRoleOption(option =>
            option.setName('role_mod')
            .setDescription('Le rôle qui a la permission de modérer.')
            .setRequired(true))
            
        // Option 3 : Le nom du réseau global (optionnel)
        .addStringOption(option =>
            option.setName('reseau')
            .setDescription('Nom du réseau global (ex: Be Focused). Laisse vide si serveur indépendant.')
            .setRequired(false)),

    async execute(interaction, client) {
        // On récupère les choix de l'utilisateur
        const logChannel = interaction.options.getChannel('salon_logs');
        const modRole = interaction.options.getRole('role_mod');
        const networkName = interaction.options.getString('reseau') || 'Aucun (Indépendant)';

        // On cherche si ce serveur existe déjà dans la base de données
        let guildProfile = await Guild.findOne({ guildId: interaction.guild.id });

        if (!guildProfile) {
            // S'il n'existe pas, on le crée
            guildProfile = new Guild({
                guildId: interaction.guild.id,
                logChannelId: logChannel.id,
                modRoleId: modRole.id,
                networkName: networkName,
            });
        } else {
            // S'il existe, on met à jour les informations
            guildProfile.logChannelId = logChannel.id;
            guildProfile.modRoleId = modRole.id;
            guildProfile.networkName = networkName;
        }

        // On sauvegarde dans MongoDB
        await guildProfile.save();

        // On crée un joli message de confirmation (Embed)
        const embed = new EmbedBuilder()
            .setTitle('✅ Configuration Terminée !')
            .setColor('#00FF00')
            .setDescription('Manolo est maintenant prêt à protéger ce serveur.')
            .addFields(
                { name: '📝 Salon des Logs', value: `<#${logChannel.id}>`, inline: true },
                { name: '🛡️ Rôle Modérateur', value: `<@&${modRole.id}>`, inline: true },
                { name: '🌐 Réseau Global', value: `\`${networkName}\``, inline: false }
            )
            .setFooter({ text: 'Manolo Bot - Open Source' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },
};