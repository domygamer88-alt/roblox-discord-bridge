
const express = require("express");
const axios = require("axios");

const app = express();

app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_KEY;
const DISCORD_WEBHOOK = process.env.DISCORD_WEBHOOK;
const MESSAGE_ID = process.env.MESSAGE_ID;

app.post("/records", async (req, res) => {
    try {
        const RequestKey = req.headers["x-api-key"];

        if (!API_KEY || RequestKey !== API_KEY) {
            return res.status(401).json({
                error: "Invalid API key"
            });
        }

        if (!DISCORD_WEBHOOK || !MESSAGE_ID) {
            console.error("Missing DISCORD_WEBHOOK or MESSAGE_ID");

            return res.status(500).json({
                error: "Missing Discord configuration"
            });
        }

        const WorldRecords = req.body?.WorldRecords;

        if (!WorldRecords || typeof WorldRecords !== "object" || Array.isArray(WorldRecords)) {
            return res.status(400).json({
                error: "Invalid WorldRecords"
            });
        }

        const Fields = Object.entries(WorldRecords)
            .filter(([GloveName, Record]) => {
                return typeof GloveName === "string"
                    && Record
                    && typeof Record === "object"
                    && Number.isFinite(Number(Record.Streak))
                    && Number(Record.Streak) > 0;
            })
            .sort((A, B) => Number(B[1].Streak) - Number(A[1].Streak))
            .map(([GloveName, Record]) => ({
                name: `🏆 ${GloveName}`,
                value: `**${Number(Record.Streak).toLocaleString()} Streak**\nBy **${String(Record.Player || "Unknown").slice(0, 100)}**`,
                inline: false
            }));

        const Embed = {
            title: "Streak Records 🏆",
            color: 0xFFD700,
            fields: Fields.length > 0
                ? Fields
                : [{
                    name: "No Records Yet",
                    value: "No records have been achieved yet.",
                    inline: false
                }],
            footer: {
                text: "Global World Records"
            },
            timestamp: new Date().toISOString()
        };

        const WebhookURL = new URL(DISCORD_WEBHOOK);
        WebhookURL.pathname += `/messages/${MESSAGE_ID}`;
        WebhookURL.searchParams.set("wait", "true");

        const Response = await axios.patch(
            WebhookURL.toString(),
            {
                embeds: [Embed]
            },
            {
                headers: {
                    "Content-Type": "application/json"
                },
                timeout: 15000
            }
        );

        console.log("Discord leaderboard updated successfully!");

        return res.status(200).json({
            success: true,
            message: "Leaderboard updated"
        });

    } catch (Error) {
        console.error("Leaderboard update failed:");

        if (Error.response) {
            console.error("Discord status:", Error.response.status);
            console.error("Discord response:", Error.response.data);
        } else {
            console.error(Error.message);
        }

        return res.status(500).json({
            error: "Leaderboard update failed"
        });
    }
});

app.get("/", (req, res) => {
    res.send("Roblox Discord Bridge is running!");
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
