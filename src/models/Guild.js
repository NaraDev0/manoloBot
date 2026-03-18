const { Schema, model } = require('mongoose');

const guildSchema = new Schema({
    guildId: { type: String, required: true, unique: true }, 
    logChannelId: { type: String, default: null },           
    modRoleId: { type: String, default: null },              
    networkName: { type: String, default: null },
    
    // --- TICKETS ---
    ticketCategoryId: { type: String, default: null },     // La catégorie où le ticket va s'ouvrir
    ticketLogChannelId: { type: String, default: null },   // Où envoyer les transcriptions (logs)
    ticketPrefix: { type: String, default: 'ticket' },     // Le nom (ex: "support" pour "support-0001")
    ticketCount: { type: Number, default: 0 },              // Le compteur de tickets
    // --- VOCAUX TEMPORAIRES ---
    tempVoiceCategoryId: { type: String, default: null },   // La catégorie des vocaux
    masterVoiceChannelId: { type: String, default: null },  // Le salon "➕ Créer vocal"

});

    
module.exports = model('Guild', guildSchema);