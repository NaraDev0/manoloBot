const { Schema, model } = require('mongoose');

const blacklistSchema = new Schema({
    userId: { type: String, required: true },        // L'ID du membre toxique
    reason: { type: String, default: 'Non spécifiée' }, // Pourquoi il est banni
    networkName: { type: String, required: true },   // De quel réseau il est banni (ex: Be Focused)
    moderatorId: { type: String, required: true },   // Qui l'a banni
    date: { type: Date, default: Date.now }          // Quand il a été banni
});

module.exports = model('Blacklist', blacklistSchema);