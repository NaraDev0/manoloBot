const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder } = require('discord.js');
const Lock = require('../../models/Lock');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('lock')
        .setDescription('Verrouille un ou tous les salons.')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
        .addSubcommand(sub => sub.setName('channel').setDescription('Verrouille le salon actuel'))
        .addSubcommand(sub => sub.setName('all').setDescription('Verrouille TOUS les salons texte du serveur')),

    async execute(interaction) {
        await interaction.deferReply();
        const sub = interaction.options.getSubcommand();
        const everyoneRole = interaction.guild.roles.everyone;

        // Fonction locale pour verrouiller un salon et sauvegarder ses perms
        const lockChannel = async (channel) => {
            const currentPerms = channel.permissionOverwrites.cache.get(everyoneRole.id);
            let previous = null;
            if (currentPerms) {
                if (currentPerms.allow.has(PermissionFlagsBits.SendMessages)) previous = true;
                else if (currentPerms.deny.has(PermissionFlagsBits.SendMessages)) previous = false;
            }

            // On sauvegarde l'état précédent
            await Lock.findOneAndUpdate(
                { channelId: channel.id },
                { guildId: interaction.guild.id, previousPerm: previous },
                { upsert: true }
            );

            // On verrouille
            await channel.permissionOverwrites.edit(everyoneRole, { SendMessages: false });
        };

        if (sub === 'channel') {
            await lockChannel(interaction.channel);
            await interaction.editReply('🔒 Ce salon a été verrouillé.');
        } else {
            const channels = interaction.guild.channels.cache.filter(c => c.type === ChannelType.GuildText);
            for (const [id, channel] of channels) {
                await lockChannel(channel);
            }
            await interaction.editReply(`🚨 **ALERTE LOCKDOWN** : ${channels.size} salons ont été verrouillés.`);
        }
    }
};