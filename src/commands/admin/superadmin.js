const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const BotConfig = require('../../models/BotConfig');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('superadmin')
        .setDescription('👑 Gère les Super Administrateurs du bot.')
        .addSubcommand(sub => sub.setName('add').setDescription('Nomme un Super Admin').addUserOption(opt => opt.setName('membre').setDescription('Le membre').setRequired(true)))
        .addSubcommand(sub => sub.setName('remove').setDescription('Retire un Super Admin').addUserOption(opt => opt.setName('membre').setDescription('Le membre').setRequired(true))),

    async execute(interaction, client) {
        // Sécurité absolue : SEUL LE PROPRIÉTAIRE (défini dans le .env) PEUT UTILISER ÇA
        if (interaction.user.id !== process.env.OWNER_ID) {
            return interaction.reply({ content: '❌ Réservé au Créateur du bot.', flags: MessageFlags.Ephemeral });
        }

        const target = interaction.options.getUser('membre');
        const sub = interaction.options.getSubcommand();

        let config = await BotConfig.findOne({ botId: client.user.id });
        if (!config) config = new BotConfig({ botId: client.user.id });

        if (sub === 'add') {
            if (config.superAdmins.includes(target.id)) return interaction.reply({ content: 'Il est déjà Super Admin.', flags: MessageFlags.Ephemeral });
            config.superAdmins.push(target.id);
            await config.save();
            await interaction.reply(`✅ **${target.username}** est maintenant un Super Admin de Manolo !`);
        } else {
            config.superAdmins = config.superAdmins.filter(id => id !== target.id);
            await config.save();
            await interaction.reply(`🗑️ **${target.username}** n'est plus Super Admin.`);
        }
    }
};