const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, MessageFlags } = require('discord.js');
const Guild = require('../../models/Guild');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('voice')
        .setDescription('Gère le système de salons vocaux temporaires.')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        
        .addSubcommand(subcommand =>
            subcommand.setName('setup')
            .setDescription('Installe le système de vocaux temporaires.')
            // Voici la nouvelle option pour choisir la catégorie !
            .addChannelOption(option => 
                option.setName('categorie')
                .setDescription('La catégorie où l\'installer (laisse vide pour créer auto)')
                .addChannelTypes(ChannelType.GuildCategory)
                .setRequired(false)
            )),

    async execute(interaction, client) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        // On regarde si tu as choisi une catégorie
        let category = interaction.options.getChannel('categorie');

        // Si tu n'as rien choisi, Manolo en crée une nouvelle tout seul
        if (!category) {
            category = await interaction.guild.channels.create({
                name: '🔊 SALONS TEMPORAIRES',
                type: ChannelType.GuildCategory,
            });
        }

        // On crée le salon maître à l'intérieur de la catégorie (choisie ou créée)
        const masterChannel = await interaction.guild.channels.create({
            name: '➕ Créer vocal',
            type: ChannelType.GuildVoice,
            parent: category.id,
        });

        // On sauvegarde dans la base de données
        let guildProfile = await Guild.findOne({ guildId: interaction.guild.id });
        if (!guildProfile) guildProfile = new Guild({ guildId: interaction.guild.id });

        guildProfile.tempVoiceCategoryId = category.id;
        guildProfile.masterVoiceChannelId = masterChannel.id;
        await guildProfile.save();

        await interaction.editReply(`✅ Le système de vocaux temporaires a été installé avec succès dans la catégorie **${category.name}** !`);
    }
};