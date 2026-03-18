const { Schema, model } = require('mongoose');

const botConfigSchema = new Schema({
    botId: { type: String, required: true, unique: true },
    superAdmins: { type: [String], default: [] }, // Liste des ID des Super Admins
    statusType: { type: Number, default: 0 },     // 0 = Joue, 3 = Regarde, etc.
    statusText: { type: String, default: 'Be Focused' },
    statusState: { type: String, default: 'online' }
});

module.exports = model('BotConfig', botConfigSchema);