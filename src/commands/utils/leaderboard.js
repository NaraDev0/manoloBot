const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const Level = require('../../models/Level');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('leaderboard')
        .setDescription('Affiche le Top 10 des membres les plus actifs du serveur.'),

    async execute(interaction, client) {
        // On fait patienter Discord, car récupérer et trier des données peut prendre 1 ou 2 secondes
        await interaction.deferReply();

        // 1. On interroge la base de données : on cherche les membres de ce serveur, on trie (-1 = décroissant) et on garde les 10 premiers
        const leaderboard = await Level.find({ guildId: interaction.guild.id })
            .sort({ level: -1, xp: -1 })
            .limit(10);

        // Si personne n'a d'XP
        if (!leaderboard || leaderboard.length === 0) {
            return interaction.editReply('❌ Le classement est vide. Personne n\'a encore parlé sur ce serveur !');
        }

        // 2. On prépare le message (Embed)
        const embed = new EmbedBuilder()
            .setTitle(`🏆 Top 10 du serveur ${interaction.guild.name}`)
            .setColor('#FFD700') // Couleur Or
            .setThumbnail(interaction.guild.iconURL({ dynamic: true }))
            .setFooter({ text: 'Continuez d\'échanger pour grimper dans le classement !' })
            .setTimestamp();

        let description = '';

        // 3. On fait une boucle pour construire la liste des 10 joueurs
        for (let i = 0; i < leaderboard.length; i++) {
            const userLvl = leaderboard[i];
            let memberName = 'Utilisateur inconnu'; // Au cas où la personne a quitté le serveur

            try {
                // On demande à Discord de nous donner le pseudo actuel de la personne via son ID
                const user = await client.users.fetch(userLvl.userId);
                memberName = user.username;
            } catch (error) {
                // Si l'utilisateur est introuvable, on laisse "Utilisateur inconnu"
            }

            // On attribue des médailles pour le podium
            let medal = '🏅';
            if (i === 0) medal = '🥇';
            if (i === 1) medal = '🥈';
            if (i === 2) medal = '🥉';

            // On ajoute la ligne au texte du classement
            description += `${medal} **#${i + 1}** | **${memberName}** - Niveau ${userLvl.level} *(${userLvl.xp} XP)*\n\n`;
        }

        embed.setDescription(description);

        // 4. On envoie le résultat !
        await interaction.editReply({ embeds: [embed] });
    }
};