const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, MessageFlags, AttachmentBuilder } = require('discord.js');
const Guild = require('../../models/Guild');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ticket')
        .setDescription('Système de tickets de support complet')
        
        // 1. SETUP AVANCÉ
        .addSubcommand(subcommand =>
            subcommand.setName('setup').setDescription('Installe le système de tickets.')
                .addChannelOption(option => option.setName('salon_panel').setDescription('Où afficher le bouton').addChannelTypes(ChannelType.GuildText).setRequired(true))
                .addChannelOption(option => option.setName('categorie').setDescription('Catégorie où s\'ouvriront les tickets').addChannelTypes(ChannelType.GuildCategory).setRequired(true))
                .addChannelOption(option => option.setName('salon_logs').setDescription('Où envoyer les historiques (transcripts)').addChannelTypes(ChannelType.GuildText).setRequired(true))
                .addStringOption(option => option.setName('prefixe').setDescription('Nom du ticket (ex: "support" donnera support-0001)').setRequired(false)))
                
        // 2. CLOSE (Fermer et sauvegarder)
        .addSubcommand(subcommand =>
            subcommand.setName('close').setDescription('Ferme le ticket et génère un historique.'))
            
        // 3. ADD (Ajouter un membre)
        .addSubcommand(subcommand =>
            subcommand.setName('add').setDescription('Ajoute un utilisateur à ce ticket.')
                .addUserOption(option => option.setName('utilisateur').setDescription('Le membre à ajouter').setRequired(true)))
                
        // 4. REMOVE (Retirer un membre)
        .addSubcommand(subcommand =>
            subcommand.setName('remove').setDescription('Retire un utilisateur de ce ticket.')
                .addUserOption(option => option.setName('utilisateur').setDescription('Le membre à retirer').setRequired(true)))
                
        // 5. CLAIM (Prendre en charge)
        .addSubcommand(subcommand =>
            subcommand.setName('claim').setDescription('Un modérateur prend en charge ce ticket.')),

    async execute(interaction, client) {
        const subcommand = interaction.options.getSubcommand();

        // ======= SETUP =======
        if (subcommand === 'setup') {
            if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) return interaction.reply({ content: '❌ Réservé aux admins.', flags: MessageFlags.Ephemeral });

            const panelChannel = interaction.options.getChannel('salon_panel');
            const category = interaction.options.getChannel('categorie');
            const logsChannel = interaction.options.getChannel('salon_logs');
            const prefix = interaction.options.getString('prefixe') || 'ticket';

            // Sauvegarde dans la base de données
            let guildProfile = await Guild.findOne({ guildId: interaction.guild.id });
            if (!guildProfile) guildProfile = new Guild({ guildId: interaction.guild.id });
            
            guildProfile.ticketCategoryId = category.id;
            guildProfile.ticketLogChannelId = logsChannel.id;
            guildProfile.ticketPrefix = prefix;
            await guildProfile.save();

            const embed = new EmbedBuilder()
                .setTitle('📩 Centre de Support')
                .setDescription('Cliquez sur le bouton ci-dessous pour ouvrir un ticket.')
                .setColor('#2B2D31');

            const button = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('create_ticket').setLabel('Ouvrir un ticket').setStyle(ButtonStyle.Primary)
            );

            await panelChannel.send({ embeds: [embed], components: [button] });
            await interaction.reply({ content: `✅ Système configuré avec le préfixe \`${prefix}-\``, flags: MessageFlags.Ephemeral });
        }

        // ======= VÉRIFICATION SI ON EST DANS UN TICKET =======
        // Pour toutes les commandes suivantes, on vérifie d'abord qu'on est bien dans un salon ticket
        if (subcommand !== 'setup') {
            const guildProfile = await Guild.findOne({ guildId: interaction.guild.id });
            const prefix = guildProfile ? guildProfile.ticketPrefix : 'ticket';
            if (!interaction.channel.name.startsWith(prefix)) {
                return interaction.reply({ content: '❌ Cette commande ne s\'utilise que dans un ticket.', flags: MessageFlags.Ephemeral });
            }
        }

        // ======= CLOSE (Fermeture + Transcript) =======
        if (subcommand === 'close') {
            await interaction.reply('🔒 Génération de l\'historique et fermeture dans 5 secondes...');
            
            // 1. On récupère les 100 derniers messages du ticket
            const messages = await interaction.channel.messages.fetch({ limit: 100 });
            
            // 2. On les formate en texte (du plus vieux au plus récent)
            const transcriptText = messages.reverse().map(m => `[${m.createdAt.toLocaleString('fr-FR')}] ${m.author.tag}: ${m.content}`).join('\n');
            
            // 3. On crée un fichier .txt avec ces messages
            const attachment = new AttachmentBuilder(Buffer.from(transcriptText, 'utf-8'), { name: `${interaction.channel.name}.txt` });

            // 4. On envoie le fichier dans le salon des logs
            const guildProfile = await Guild.findOne({ guildId: interaction.guild.id });
            if (guildProfile && guildProfile.ticketLogChannelId) {
                const logChannel = interaction.guild.channels.cache.get(guildProfile.ticketLogChannelId);
                if (logChannel) {
                    const logEmbed = new EmbedBuilder()
                        .setTitle('📁 Ticket Fermé')
                        .addFields(
                            { name: 'Ticket', value: interaction.channel.name, inline: true },
                            { name: 'Fermé par', value: interaction.user.tag, inline: true }
                        )
                        .setColor('#FF0000')
                        .setTimestamp();
                    
                    await logChannel.send({ embeds: [logEmbed], files: [attachment] });
                }
            }

            // 5. On supprime le salon
            setTimeout(() => interaction.channel.delete().catch(() => {}), 5000);
        }

        // ======= ADD =======
        if (subcommand === 'add') {
            const target = interaction.options.getUser('utilisateur');
            await interaction.channel.permissionOverwrites.edit(target.id, { ViewChannel: true, SendMessages: true });
            await interaction.reply(`✅ <@${target.id}> a été ajouté au ticket.`);
        }

        // ======= REMOVE =======
        if (subcommand === 'remove') {
            const target = interaction.options.getUser('utilisateur');
            await interaction.channel.permissionOverwrites.edit(target.id, { ViewChannel: false });
            await interaction.reply(`👋 <@${target.id}> a été retiré du ticket.`);
        }

        // ======= CLAIM =======
        if (subcommand === 'claim') {
            const embed = new EmbedBuilder()
                .setTitle('👋 Ticket pris en charge')
                .setDescription(`Ce ticket est maintenant géré par <@${interaction.user.id}>. Il s'occupera de vous dans un instant !`)
                .setColor('#FFA500');
            await interaction.reply({ embeds: [embed] });
        }
    }
};