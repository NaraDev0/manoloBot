const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, MessageFlags } = require('discord.js');
const Warn = require('../../models/Warn');

// Petite fonction pour générer un ID court aléatoire (ex: "x7y9z2")
const generateWarnId = () => Math.random().toString(36).substring(2, 8);

module.exports = {
    data: new SlashCommandBuilder()
        .setName('warn')
        .setDescription('Gère le casier judiciaire (avertissements) des membres.')
        // La permission par défaut est "Exclure des membres" (Modérateurs)
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        
        // 1. SOUS-COMMANDE : ADD
        .addSubcommand(subcommand =>
            subcommand.setName('add')
            .setDescription('Donne un avertissement à un membre.')
            .addUserOption(option => option.setName('membre').setDescription('Le membre à avertir').setRequired(true))
            .addStringOption(option => option.setName('raison').setDescription('La raison de l\'avertissement').setRequired(false)))
            
        // 2. SOUS-COMMANDE : LIST
        .addSubcommand(subcommand =>
            subcommand.setName('list')
            .setDescription('Affiche le casier (historique) d\'un membre.')
            .addUserOption(option => option.setName('membre').setDescription('Le membre à inspecter').setRequired(true)))
            
        // 3. SOUS-COMMANDE : REMOVE
        .addSubcommand(subcommand =>
            subcommand.setName('remove')
            .setDescription('Retire un avertissement spécifique du casier.')
            .addUserOption(option => option.setName('membre').setDescription('Le membre concerné').setRequired(true))
            .addStringOption(option => option.setName('warn_id').setDescription('L\'ID de l\'avertissement (visible dans /warn list)').setRequired(true))),

    async execute(interaction, client) {
        const subcommand = interaction.options.getSubcommand();
        const target = interaction.options.getUser('membre');

        // Ne pas s'avertir soi-même ou avertir le bot
        if (target.id === interaction.user.id) return interaction.reply({ content: '❌ Vous ne pouvez pas vous avertir vous-même.', flags: MessageFlags.Ephemeral });
        if (target.bot) return interaction.reply({ content: '❌ Vous ne pouvez pas avertir un bot.', flags: MessageFlags.Ephemeral });

        // ======= ADD =======
        if (subcommand === 'add') {
            const reason = interaction.options.getString('raison') || 'Comportement inapproprié';
            const warnId = generateWarnId();

            // Enregistrement dans la base de données
            const newWarn = new Warn({
                warnId: warnId,
                userId: target.id,
                guildId: interaction.guild.id,
                moderatorId: interaction.user.id,
                reason: reason
            });
            await newWarn.save();

            // Création de l'alerte
            const embed = new EmbedBuilder()
                .setTitle('⚠️ Nouvel Avertissement')
                .setColor('#FFA500')
                .setDescription(`**${target.tag}** a reçu un avertissement.`)
                .addFields(
                    { name: '📝 Raison', value: reason, inline: true },
                    { name: '🆔 ID de l\'avertissement', value: `\`${warnId}\``, inline: true }
                )
                .setFooter({ text: `Modérateur: ${interaction.user.tag}` })
                .setTimestamp();

            await interaction.reply({ embeds: [embed] });

            // Bonus : On essaie d'envoyer un message privé au membre pour le prévenir !
            try {
                await target.send(`⚠️ Vous avez reçu un avertissement sur le serveur **${interaction.guild.name}**.\n**Raison :** ${reason}`);
            } catch (error) {
                // S'il a bloqué ses messages privés, on ignore l'erreur
            }
        }

        // ======= LIST =======
        else if (subcommand === 'list') {
            // On cherche tous les warns de ce membre sur CE serveur
            const warns = await Warn.find({ userId: target.id, guildId: interaction.guild.id });

            if (warns.length === 0) {
                return interaction.reply({ content: `✅ Le casier de **${target.tag}** est totalement vierge.`, flags: MessageFlags.Ephemeral });
            }

            const embed = new EmbedBuilder()
                .setTitle(`📂 Casier de ${target.tag}`)
                .setColor('#2B2D31')
                .setDescription(`Ce membre possède **${warns.length}** avertissement(s).`);

            // On ajoute un champ (field) pour chaque avertissement trouvé
            warns.forEach((w, index) => {
                // On utilise la date de Discord (<t:TIMESTAMP:d>) pour un affichage parfait
                const dateDiscord = `<t:${Math.floor(w.date.getTime() / 1000)}:d>`;
                embed.addFields({
                    name: `Avertissement #${index + 1} | ID: ${w.warnId}`,
                    value: `**Modérateur:** <@${w.moderatorId}>\n**Date:** ${dateDiscord}\n**Raison:** ${w.reason}`
                });
            });

            await interaction.reply({ embeds: [embed] });
        }

        // ======= REMOVE =======
        else if (subcommand === 'remove') {
            const warnId = interaction.options.getString('warn_id');

            // On cherche l'avertissement et on le supprime
            const deletedWarn = await Warn.findOneAndDelete({ warnId: warnId, userId: target.id, guildId: interaction.guild.id });

            if (!deletedWarn) {
                return interaction.reply({ content: `❌ Aucun avertissement trouvé avec l'ID \`${warnId}\` pour ce membre. Vérifiez avec \`/warn list\`.`, flags: MessageFlags.Ephemeral });
            }

            await interaction.reply(`✅ L'avertissement \`${warnId}\` de **${target.tag}** a été supprimé avec succès.`);
        }
    }
};