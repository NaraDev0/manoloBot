const { Schema, model } = require('mongoose');

const lockSchema = new Schema({
    channelId: { type: String, required: true },
    guildId: { type: String, required: true },
    previousPerm: { type: Boolean, default: null } // Retient si @everyone avait le droit de parler (true), pas le droit (false), ou par défaut (null)
});

module.exports = model('Lock', lockSchema);