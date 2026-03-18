const { Events, EmbedBuilder } = require('discord.js');
const Guild = require('../models/Guild'); // Attention au chemin des dossiers (../)
const Blacklist = require('../models/Blacklist');

module.exports = {
    // Cet événement se déclenche à chaque fois qu'un membre rejoint le serveur
    name: Events.GuildMemberAdd,
    
    async execute(member, client) {
        try {
            // 1. On cherche la configuration du serveur dans la base de données
            const guildProfile = await Guild.findOne({ guildId: member.guild.id });
            
            // Si le serveur n'est pas configuré ou n'est pas dans un réseau, on ne fait rien
            if (!guildProfile || !guildProfile.networkName || guildProfile.networkName === 'Aucun (Indépendant)') {
                return;
            }

            const network = guildProfile.networkName;

            // 2. On vérifie si ce nouveau membre est sur la liste noire de ce réseau
            const isBlacklisted = await Blacklist.findOne({ userId: member.id, networkName: network });

            if (isBlacklisted) {
                // 3. Le membre est toxique ! On le bannit instantanément
                await member.guild.members.ban(member.id, { 
                    reason: `[Auto-Ban] Utilisateur blacklisté du réseau ${network}.` 
                });

                // 4. On envoie une alerte dans le salon des logs
                if (guildProfile.logChannelId) {
                    const logChannel = member.guild.channels.cache.get(guildProfile.logChannelId);
                    
                    if (logChannel) {
                        const logEmbed = new EmbedBuilder()
                            .setTitle('🛑 Bouclier G-BAN Activé !')
                            .setColor('#FFA500') // Orange pour différencier du ban manuel
                            .setDescription(`Un utilisateur sur la liste noire a tenté de rejoindre le serveur. Manolo l'a intercepté et banni automatiquement.`)
                            .addFields(
                                { name: '👤 Intrus', value: `${member.user.tag} (${member.id})`, inline: true },
                                { name: '🌐 Réseau', value: `\`${network}\``, inline: true },
                                { name: '📝 Raison originale du G-Ban', value: isBlacklisted.reason, inline: false }
                            )
                            .setFooter({ text: 'Protection Automatique Manolo' })
                            .setTimestamp();

                        await logChannel.send({ embeds: [logEmbed] });
                    }
                }
            }
        } catch (error) {
            console.error("Erreur lors de la vérification Anti-Intrusion :", error);
        }
    }
};