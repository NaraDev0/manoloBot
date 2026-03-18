const { Events, ChannelType, PermissionFlagsBits } = require('discord.js');
const Guild = require('../models/Guild');

module.exports = {
    // Cet événement se déclenche à chaque fois qu'un membre rejoint, quitte ou se mute dans un salon vocal
    name: Events.VoiceStateUpdate,
    async execute(oldState, newState, client) {
        
        // On récupère la configuration du serveur
        const guildProfile = await Guild.findOne({ guildId: newState.guild.id });
        if (!guildProfile || !guildProfile.masterVoiceChannelId) return;

        // ==========================================
        // 1. CRÉATION D'UN SALON TEMPORAIRE
        // ==========================================
        // Si l'utilisateur rejoint un salon ET que c'est le salon "➕ Créer vocal"
        if (newState.channelId === guildProfile.masterVoiceChannelId) {
            try {
                // On crée un nouveau salon vocal à son nom
                const tempChannel = await newState.guild.channels.create({
                    name: `Salon de ${newState.member.user.username}`,
                    type: ChannelType.GuildVoice,
                    parent: guildProfile.tempVoiceCategoryId,
                    permissionOverwrites: [
                        {
                            id: newState.member.id, // On donne les droits de gestion au créateur
                            allow: [PermissionFlagsBits.ManageChannels, PermissionFlagsBits.MoveMembers],
                        }
                    ],
                });

                // On déplace l'utilisateur dans son nouveau salon
                await newState.setChannel(tempChannel);
            } catch (error) {
                console.error("Erreur lors de la création du salon vocal :", error);
            }
        }

        // ==========================================
        // 2. SUPPRESSION D'UN SALON TEMPORAIRE
        // ==========================================
        // Si l'utilisateur quitte un salon
        if (oldState.channelId && oldState.channelId !== newState.channelId) {
            const oldChannel = oldState.channel;

            // On vérifie que le salon quitté est bien dans la catégorie des vocaux temporaires
            // ET que ce n'est PAS le salon maître "➕ Créer vocal"
            if (oldChannel && oldChannel.parentId === guildProfile.tempVoiceCategoryId && oldChannel.id !== guildProfile.masterVoiceChannelId) {
                
                // Si le salon est vide, on le supprime !
                if (oldChannel.members.size === 0) {
                    try {
                        await oldChannel.delete();
                    } catch (error) {
                        console.error("Erreur lors de la suppression du salon vocal :", error);
                    }
                }
            }
        }
    }
};