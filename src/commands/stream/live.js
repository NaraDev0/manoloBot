const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('live')
        .setDescription('Annonce à ta communauté que tu es en direct !')
        // On réserve cette commande aux modérateurs/streamers
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        
        // 1. Choix de la plateforme
        .addStringOption(option => 
            option.setName('plateforme')
            .setDescription('Sur quelle plateforme diffuses-tu ?')
            .setRequired(true)
            .addChoices(
                { name: '🟪 Twitch', value: 'twitch' },
                { name: '🟩 Kick', value: 'kick' },
                { name: '🟥 YouTube', value: 'youtube' }
            ))
            
        // 2. Le lien du live
        .addStringOption(option => 
            option.setName('lien')
            .setDescription('Le lien vers ton stream (ex: https://kick.com/tonpseudo)')
            .setRequired(true))
            
        // 3. Un petit message personnalisé (optionnel)
        .addStringOption(option => 
            option.setName('message')
            .setDescription('Un petit mot pour tes viewers (ex: On rush le rang max !)')
            .setRequired(false))
            
        // 4. Qui veut-on mentionner ? (optionnel)
        .addStringOption(option => 
            option.setName('mention')
            .setDescription('Veux-tu identifier tout le monde ?')
            .setRequired(false)
            .addChoices(
                { name: 'Aucune mention', value: 'none' },
                { name: '@here (Personnes en ligne)', value: 'here' },
                { name: '@everyone (Tout le serveur)', value: 'everyone' }
            )),

    async execute(interaction, client) {
        // On récupère toutes les options choisies par le streamer
        const plateforme = interaction.options.getString('plateforme');
        const lien = interaction.options.getString('lien');
        const customMessage = interaction.options.getString('message') || 'Venez nombreux, le live vient de commencer !';
        const mentionType = interaction.options.getString('mention') || 'none';

        // On prépare les couleurs et les logos selon la plateforme
        let couleurEmbed = '#000000';
        let nomPlateforme = '';
        let logoUrl = '';

        if (plateforme === 'twitch') {
            couleurEmbed = '#9146FF'; // Violet Twitch
            nomPlateforme = 'Twitch';
            logoUrl = 'https://cdn-icons-png.flaticon.com/512/5968/5968819.png';
        } else if (plateforme === 'kick') {
            couleurEmbed = '#53FC18'; // Vert Kick
            nomPlateforme = 'Kick';
            logoUrl = 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/Kick_logo.svg/1024px-Kick_logo.svg.png';
        } else if (plateforme === 'youtube') {
            couleurEmbed = '#FF0000'; // Rouge YouTube
            nomPlateforme = 'YouTube';
            logoUrl = 'https://cdn-icons-png.flaticon.com/512/1384/1384060.png';
        }

        // Création de l'Embed (le message stylisé)
        const liveEmbed = new EmbedBuilder()
            .setAuthor({ name: `${interaction.user.username} est en direct sur ${nomPlateforme} !`, iconURL: interaction.user.displayAvatarURL() })
            .setTitle('🔴 CLIQUE ICI POUR REJOINDRE LE LIVE !')
            .setURL(lien)
            .setColor(couleurEmbed)
            .setDescription(`**${customMessage}**\n\n📺 **Lien :** ${lien}`)
            .setThumbnail(logoUrl)
            .setFooter({ text: 'Be Focused - Stream', iconURL: client.user.displayAvatarURL() })
            .setTimestamp();

        // Gestion de la mention
        let contentMessage = '';
        if (mentionType === 'here') contentMessage = '@here';
        if (mentionType === 'everyone') contentMessage = '@everyone';

        // On envoie l'annonce dans le salon où la commande a été tapée
        await interaction.reply({ content: contentMessage !== '' ? contentMessage : null, embeds: [liveEmbed] });
    }
};