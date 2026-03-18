const { Events, MessageFlags, ChannelType, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const Guild = require('../models/Guild'); // On importe la base de données pour lire le compteur de tickets

module.exports = {
    name: Events.InteractionCreate,
    async execute(interaction, client) {
        
        // ==========================================
        // 1. GESTION DES COMMANDES SLASH (/)
        // ==========================================
        if (interaction.isChatInputCommand()) {
            const command = client.commands.get(interaction.commandName);
            if (!command) return;

            try {
                await command.execute(interaction, client);
            } catch (error) {
                console.error(error);
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp({ content: 'Il y a eu une erreur lors de l\'exécution de cette commande !', flags: MessageFlags.Ephemeral });
                } else {
                    await interaction.reply({ content: 'Il y a eu une erreur lors de l\'exécution de cette commande !', flags: MessageFlags.Ephemeral });
                }
            }
        }
        
        // ==========================================
        // 2. GESTION DES BOUTONS INTERACTIFS
        // ==========================================
        else if (interaction.isButton()) {
            // Si le bouton cliqué est celui pour ouvrir un ticket
            if (interaction.customId === 'create_ticket') {
                
                try {
                    // On cherche la configuration du serveur dans la base de données
                    let guildProfile = await Guild.findOne({ guildId: interaction.guild.id });
                    
                    if (!guildProfile) {
                        return interaction.reply({ content: '❌ Erreur : Le système de tickets n\'est pas encore configuré sur ce serveur.', flags: MessageFlags.Ephemeral });
                    }

                    // 1. On incrémente le compteur de tickets pour ce serveur
                    guildProfile.ticketCount += 1;
                    await guildProfile.save();

                    // 2. On formate le nom (ex: support-0001) avec .padStart pour avoir toujours 4 chiffres
                    const prefix = guildProfile.ticketPrefix || 'ticket';
                    const ticketNumber = String(guildProfile.ticketCount).padStart(4, '0');
                    const ticketName = `${prefix}-${ticketNumber}`;

                    // 3. On prépare les paramètres du salon
                    const channelOptions = {
                        name: ticketName,
                        type: ChannelType.GuildText,
                        permissionOverwrites: [
                            {
                                id: interaction.guild.id, // @everyone
                                deny: [PermissionFlagsBits.ViewChannel], // On cache le salon à tout le monde
                            },
                            {
                                id: interaction.user.id, // L'utilisateur qui a cliqué
                                allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory], // Il peut voir et écrire
                            }
                        ],
                    };

                    // 4. Si une catégorie a été définie dans le /ticket setup, on range le salon dedans !
                    if (guildProfile.ticketCategoryId) {
                        channelOptions.parent = guildProfile.ticketCategoryId;
                    }

                    // 5. Création du salon sur le serveur
                    const ticketChannel = await interaction.guild.channels.create(channelOptions);

                    // 6. On répond discrètement à l'utilisateur que le ticket est prêt
                    await interaction.reply({ content: `✅ Votre ticket a été créé avec succès : <#${ticketChannel.id}>`, flags: MessageFlags.Ephemeral });

                    // 7. Manolo envoie le joli message d'accueil dans le nouveau ticket
                    const welcomeEmbed = new EmbedBuilder()
                        .setTitle('🎫 Nouveau Ticket')
                        .setDescription(`Bienvenue <@${interaction.user.id}>.\n\nUn membre de l'équipe va bientôt utiliser \`/ticket claim\` pour prendre en charge votre demande.\nVous pouvez déjà expliquer votre problème !\n\n*Utilisez \`/ticket add\` si vous souhaitez inviter quelqu'un d'autre.*`)
                        .setColor('#00FF00')
                        .setFooter({ text: 'Support Manolo Bot' })
                        .setTimestamp();

                    await ticketChannel.send({ content: `<@${interaction.user.id}>`, embeds: [welcomeEmbed] });

                } catch (error) {
                    console.error("Erreur lors de la création du ticket :", error);
                    await interaction.reply({ content: '❌ Une erreur est survenue lors de la création du ticket. Vérifiez que Manolo a bien les permissions d\'administrateur.', flags: MessageFlags.Ephemeral });
                }
            }
        }
    }
};