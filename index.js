const { Client, GatewayIntentBits, Collection } = require('discord.js');
const fs = require('fs');
require('dotenv').config();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildVoiceStates,
    ]
});

client.commands = new Collection();

// Chargement automatique des handlers (gestionnaires)
const handlerFiles = fs.readdirSync('./src/handlers').filter(file => file.endsWith('.js'));
for (const file of handlerFiles) {
    require(`./src/handlers/${file}`)(client);
}

// === CONNEXION À LA BASE DE DONNÉES ===
const mongoose = require('mongoose');

if (!process.env.MONGO_URI) {
    console.error('❌ ERREUR : Aucun lien MONGO_URI trouvé dans le fichier .env !');
} else {
    mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log('✅ Connecté à la base de données MongoDB avec succès !');
    })
    .catch((err) => {
        console.error('❌ Erreur lors de la connexion à MongoDB :', err);
    });
}

client.login(process.env.TOKEN);