require("dotenv").config();
const { Client, GatewayIntentBits, Partials, EmbedBuilder, SlashCommandBuilder, Routes, REST } = require("discord.js");
const fs = require("fs");
const fetch = require("node-fetch");

const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const TWITCH_CLIENT_ID = process.env.TWITCH_CLIENT_ID;
const TWITCH_ACCESS_TOKEN = process.env.TWITCH_ACCESS_TOKEN;
const GUILD_ID = process.env.GUILD_ID;

const client = new Client({
    intents: [GatewayIntentBits.Guilds],
    partials: [Partials.Channel]
});

let channelsData = require("./channels.json");

async function fetchStreamInfo(channelName) {
    const res = await fetch(`https://api.twitch.tv/helix/streams?user_login=${channelName}`, {
        headers: {
            "Client-ID": TWITCH_CLIENT_ID,
            "Authorization": `Bearer ${TWITCH_ACCESS_TOKEN}`
        }
    });

    const data = await res.json();
    return data.data[0] || null;
}

async function checkStreams() {
    for (const entry of channelsData) {
        const info = await fetchStreamInfo(entry.twitch);
        if (info && !entry.live) {
            entry.live = true;

            const embed = new EmbedBuilder()
                .setTitle(info.title)
                .setURL(`https://twitch.tv/${entry.twitch}`)
                .setImage(info.thumbnail_url.replace("{width}", "1280").replace("{height}", "720"))
                .addFields(
                    { name: "Streamer", value: info.user_name },
                    { name: "Jeu", value: info.game_name || "Inconnu", inline: true }
                )
                .setColor(0x9146FF)
                .setTimestamp();

            const ch = await client.channels.fetch(entry.channelId);
            ch.send({ content: entry.everyone ? "@everyone" : "", embeds: [embed] });
        } else if (!info) {
            entry.live = false;
        }
    }
    fs.writeFileSync("./channels.json", JSON.stringify(channelsData, null, 2));
}

client.once("ready", () => {
    console.log(`✅ Connecté en tant que ${client.user.tag}`);
    setInterval(checkStreams, 60_000);
});

client.login(DISCORD_TOKEN);