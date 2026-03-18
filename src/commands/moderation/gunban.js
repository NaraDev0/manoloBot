const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const Guild = require('../../models/Guild');
const Blacklist = require('../../models/Blacklist');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('gunban')
        .setDescription('Retire un utilisateur de la liste noire globale et le débannit des serveurs.')
        // On demande l'ID au lieu de l'utilisateur, car il n'est plus sur le serveur
        .addStringOption(option => 
            option.setName('id_utilisateur')
            .setDescription('L\'ID Discord (les chiffres) de l\'utilisateur à pardonner.')
            .setRequired(true)),

    async execute(interaction, client) {
        await interaction.deferReply();

        const targetId = interaction.options.getString('id_utilisateur');

        // 1. On vérifie le réseau du serveur
        const currentGuildDB = await Guild.findOne({ guildId: interaction.guild.id });
        if (!currentGuildDB || !currentGuildDB.networkName || currentGuildDB.networkName === 'Aucun (Indépendant)') {
            return interaction.editReply('❌ Ce serveur n\'est lié à aucun réseau.');
        }

        const network = currentGuildDB.networkName;

        // 2. On vérifie les permissions
        const hasModRole = currentGuildDB.modRoleId && interaction.member.roles.cache.has(currentGuildDB.modRoleId);
        const isAdmin = interaction.member.permissions.has(PermissionFlagsBits.Administrator);

        if (!hasModRole && !isAdmin) {
            return interaction.editReply('❌ Vous n\'avez pas la permission d\'utiliser le G-UNBAN.');
        }

        // 3. On vérifie si l'utilisateur est bien dans la base de données
        const blacklistedUser = await Blacklist.findOne({ userId: targetId, networkName: network });
        if (!blacklistedUser) {
            return interaction.editReply(`⚠️ L'utilisateur avec l'ID **${targetId}** n'est pas sur la liste noire du réseau **${network}**.`);
        }

        // 4. On le supprime de la base de données (Il est officiellement pardonné)
        await Blacklist.deleteOne({ userId: targetId, networkName: network });

        // 5. On retire le bannissement sur tous les serveurs du réseau
        const networkGuilds = await Guild.find({ networkName: network });
        let successCount = 0;
        let failCount = 0;

        for (const dbGuild of networkGuilds) {
            const discordGuild = client.guilds.cache.get(dbGuild.guildId);
            if (discordGuild) {
                try {
                    // On retire le ban Discord
                    await discordGuild.members.unban(targetId, `[GUNBAN Réseau ${network}] Pardonné par ${interaction.user.tag}`);
                    successCount++;

                    // On envoie le log de pardon
                    if (dbGuild.logChannelId) {
                        const logChannel = discordGuild.channels.cache.get(dbGuild.logChannelId);
                        if (logChannel) {
                            const logEmbed = new EmbedBuilder()
                                .setTitle('🕊️ Alerte : Pardon Global (G-UNBAN)')
                                .setColor('#00FF00')
                                .setDescription(`Un utilisateur a été retiré de la liste noire du réseau **${network}**.`)
                                .addFields(
                                    { name: '🆔 ID Cible', value: targetId, inline: true },
                                    { name: '👮 Modérateur', value: interaction.user.tag, inline: true }
                                )
                                .setTimestamp();
                            await logChannel.send({ embeds: [logEmbed] });
                        }
                    }
                } catch (error) {
                    failCount++;
                }
            }
        }

        // 6. Message de confirmation
        const resultEmbed = new EmbedBuilder()
            .setTitle('🌐 G-UNBAN Exécuté !')
            .setColor('#2B2D31')
            .setDescription(`L'utilisateur **${targetId}** a été retiré de la liste noire du réseau **${network}**.`)
            .addFields(
                { name: '✅ Serveurs mis à jour', value: `${successCount} serveur(s)`, inline: true },
                { name: '❌ Échecs', value: `${failCount} serveur(s)`, inline: true }
            );

        await interaction.editReply({ embeds: [resultEmbed] });
    }
};