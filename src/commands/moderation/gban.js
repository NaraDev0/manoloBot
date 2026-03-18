const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const Guild = require('../../models/Guild');
const Blacklist = require('../../models/Blacklist');
if (interaction.user.id !== process.env.OWNER_ID && !config.superAdmins.includes(interaction.user.id))

module.exports = {
    data: new SlashCommandBuilder()
        .setName('gban')
        .setDescription('Bannit un utilisateur de TOUS les serveurs de votre réseau.')
        .addUserOption(option => 
            option.setName('cible')
            .setDescription('L\'utilisateur à bannir globalement.')
            .setRequired(true))
        .addStringOption(option => 
            option.setName('raison')
            .setDescription('La raison du bannissement.')
            .setRequired(false)),

    async execute(interaction, client) {
        // On fait patienter Discord car bannir sur plusieurs serveurs peut prendre quelques secondes
        await interaction.deferReply();

        const target = interaction.options.getUser('cible');
        const reason = interaction.options.getString('raison') || 'Aucune raison fournie';

        // 1. On vérifie si le serveur fait partie d'un réseau
        const currentGuildDB = await Guild.findOne({ guildId: interaction.guild.id });
        
        if (!currentGuildDB || !currentGuildDB.networkName || currentGuildDB.networkName === 'Aucun (Indépendant)') {
            return interaction.editReply('❌ Ce serveur n\'est lié à aucun réseau. Faites `/setup` d\'abord.');
        }

        const network = currentGuildDB.networkName;

        // 2. On vérifie si la personne qui tape la commande a le rôle modérateur défini dans le setup (ou est Admin)
        const hasModRole = currentGuildDB.modRoleId && interaction.member.roles.cache.has(currentGuildDB.modRoleId);
        const isAdmin = interaction.member.permissions.has(PermissionFlagsBits.Administrator);

        if (!hasModRole && !isAdmin) {
            return interaction.editReply('❌ Vous n\'avez pas la permission d\'utiliser le G-BAN.');
        }

        // 3. On vérifie si l'utilisateur n'est pas déjà dans la liste noire
        let blacklistedUser = await Blacklist.findOne({ userId: target.id, networkName: network });
        if (blacklistedUser) {
            return interaction.editReply(`⚠️ **${target.tag}** est déjà sur la liste noire du réseau **${network}**.`);
        }

        // 4. On l'ajoute à la base de données
        blacklistedUser = new Blacklist({
            userId: target.id,
            reason: reason,
            networkName: network,
            moderatorId: interaction.user.id
        });
        await blacklistedUser.save();

        // 5. L'ACTION GLOBALE : On cherche tous les serveurs du réseau
        const networkGuilds = await Guild.find({ networkName: network });
        let successCount = 0;
        let failCount = 0;

        for (const dbGuild of networkGuilds) {
            // On récupère le serveur sur Discord
            const discordGuild = client.guilds.cache.get(dbGuild.guildId);
            
            if (discordGuild) {
                try {
                    // On le bannit du serveur
                    await discordGuild.members.ban(target.id, { reason: `[GBAN Réseau ${network}] ${reason}` });
                    successCount++;

                    // Bonus : On envoie un log dans le salon configuré lors du /setup
                    if (dbGuild.logChannelId) {
                        const logChannel = discordGuild.channels.cache.get(dbGuild.logChannelId);
                        if (logChannel) {
                            const logEmbed = new EmbedBuilder()
                                .setTitle('🛡️ Alerte : Bannissement Global (G-BAN)')
                                .setColor('#FF0000')
                                .setDescription(`Un utilisateur toxique a été banni de tout le réseau **${network}**.`)
                                .addFields(
                                    { name: '👤 Cible', value: `${target.tag} (${target.id})`, inline: true },
                                    { name: '👮 Modérateur', value: interaction.user.tag, inline: true },
                                    { name: '📝 Raison', value: reason, inline: false }
                                )
                                .setTimestamp();
                            await logChannel.send({ embeds: [logEmbed] });
                        }
                    }
                } catch (error) {
                    // Si le bot n'a pas les perms de le bannir sur un serveur précis, on compte un échec
                    failCount++;
                }
            }
        }

        // 6. On affiche le résultat final à celui qui a tapé la commande
        const resultEmbed = new EmbedBuilder()
            .setTitle('🌐 G-BAN Exécuté avec succès !')
            .setColor('#2B2D31')
            .setDescription(`**${target.tag}** a été blacklisté du réseau **${network}**.`)
            .addFields(
                { name: '✅ Serveurs purgés', value: `${successCount} serveur(s)`, inline: true },
                { name: '❌ Échecs (Manque de perms)', value: `${failCount} serveur(s)`, inline: true }
            );

        await interaction.editReply({ embeds: [resultEmbed] });
    }
};