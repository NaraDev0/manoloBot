const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const Level = require('../../models/Level');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('rank')
        .setDescription('Affiche ton niveau et ton XP actuels.')
        .addUserOption(option => 
            option.setName('membre')
            .setDescription('Le membre dont tu veux voir le niveau (optionnel)')
            .setRequired(false)),

    async execute(interaction, client) {
        // Si on ne précise personne, on prend l'utilisateur qui a tapé la commande
        const target = interaction.options.getUser('membre') || interaction.user;

        if (target.bot) {
            return interaction.reply("❌ Les bots ne gagnent pas d'XP !");
        }

        // On cherche le profil dans la base de données
        const userLevel = await Level.findOne({ userId: target.id, guildId: interaction.guild.id });

        if (!userLevel) {
            return interaction.reply(`⚠️ **${target.username}** n'a pas encore envoyé de message pour gagner de l'XP.`);
        }

        const xpNeeded = (userLevel.level + 1) * 100;

        // On crée une jolie carte d'affichage
        const rankEmbed = new EmbedBuilder()
            .setAuthor({ name: `Carte de niveau de ${target.username}`, iconURL: target.displayAvatarURL() })
            .setColor('#00FFFF')
            .addFields(
                { name: '🌟 Niveau', value: `**${userLevel.level}**`, inline: true },
                { name: '✨ XP', value: `**${userLevel.xp} / ${xpNeeded}**`, inline: true }
            )
            .setFooter({ text: 'Continue de discuter pour monter de niveau !' });

        await interaction.reply({ embeds: [rankEmbed] });
    }
};