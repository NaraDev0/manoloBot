const { REST, Routes } = require('discord.js');
const fs = require('fs');
require('dotenv').config();

const commands = [];
const commandFolders = fs.readdirSync('./src/commands');

for (const folder of commandFolders) {
    const commandFiles = fs.readdirSync(`./src/commands/${folder}`).filter(file => file.endsWith('.js'));
    for (const file of commandFiles) {
        const command = require(`./src/commands/${folder}/${file}`);
        if ('data' in command && 'execute' in command) {
            commands.push(command.data.toJSON());
        } else {
            console.log(`[ATTENTION] La commande ${file} manque une propriété "data" ou "execute".`);
        }
    }
}

const rest = new REST().setToken(process.env.TOKEN);

(async () => {
    try {
        console.log(`Début du rafraîchissement de ${commands.length} commandes d'application (/)`);

        // La route Routes.applicationCommands(CLIENT_ID) déploie les commandes globalement sur tous les serveurs
        const data = await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands },
        );

        console.log(`Succès ! ${data.length} commandes d'application (/) rechargées.`);
    } catch (error) {
        console.error(error);
    }
})();