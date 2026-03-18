const { Schema, model } = require('mongoose');

const warnSchema = new Schema({
    warnId: { type: String, required: true },      // L'identifiant unique de cet avertissement
    userId: { type: String, required: true },      // L'ID du membre averti
    guildId: { type: String, required: true },     // Sur quel serveur il a été averti
    moderatorId: { type: String, required: true }, // Qui l'a averti
    reason: { type: String, default: 'Aucune raison fournie' },
    date: { type: Date, default: Date.now }
});

module.exports = model('Warn', warnSchema);