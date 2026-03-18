const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const Lock = require('../../models/Lock');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('unlock')
        .setDescription('Déverrouille un ou tous les salons et restaure les permissions.')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
        .addSubcommand(sub => sub.setName('channel').setDescription('Déverrouille le salon actuel'))
        .addSubcommand(sub => sub.setName('all').setDescription('Déverrouille TOUS les salons du serveur')),

    async execute(interaction) {
        await interaction.deferReply();
        const sub = interaction.options.getSubcommand();
        const everyoneRole = interaction.guild.roles.everyone;

        const unlockChannel = async (channel) => {
            const lockData = await Lock.findOne({ channelId: channel.id });
            if (!lockData) return; // Si pas de sauvegarde, on ne touche à rien

            // On restaure la permission exacte (true, false, ou null pour effacer la restriction)
            await channel.permissionOverwrites.edit(everyoneRole, { SendMessages: lockData.previousPerm });
            
            // On supprime la sauvegarde
            await Lock.deleteOne({ channelId: channel.id });
        };

        if (sub === 'channel') {
            await unlockChannel(interaction.channel);
            await interaction.editReply('🔓 Ce salon a été déverrouillé et ses permissions ont été restaurées.');
        } else {
            const channels = interaction.guild.channels.cache.filter(c => c.type === ChannelType.GuildText);
            for (const [id, channel] of channels) {
                await unlockChannel(channel);
            }
            await interaction.editReply(`✅ **FIN DU LOCKDOWN** : Les permissions de tous les salons ont été restaurées.`);
        }
    }
};