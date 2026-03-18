const { SlashCommandBuilder } = require('discord.js');

module.exports = {
    // La définition de la commande (nom et description)
    data: new SlashCommandBuilder()
        .setName('ping')
        .setDescription('Répond avec Pong et affiche la latence du bot !'),
    
    // Ce que le bot fait quand on tape la commande
    async execute(interaction, client) {
        const sent = await interaction.reply({ content: 'Calcul en cours...', fetchReply: true });
        const ping = sent.createdTimestamp - interaction.createdTimestamp;
        
        await interaction.editReply(`🏓 Pong ! \nLatence : **${ping}ms**`);
    },
};