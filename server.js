
const express = require("express");

const app = express();

app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_KEY;
const DISCORD_WEBHOOK = process.env.DISCORD_WEBHOOK;
const MESSAGE_ID = process.env.MESSAGE_ID;

app.post("/records", async (req, res) => {
    try {
        if (!API_KEY || req.headers["x-api-key"] !== API_KEY) {
            return res.status(401).json({ error: "Invalid API key" });
        }

        if (!DISCORD_WEBHOOK || !MESSAGE_ID) {
            return res.status(500).json({ error: "Missing Discord configuration" });
        }

        const WorldRecords = req.body?.WorldRecords;

        if (!WorldRecords || typeof WorldRecords !== "object" || Array.isArray(WorldRecords)) {
            return res.status(400).json({ error: "Invalid WorldRecords" });
        }

        const Fields = Object.entries(WorldRecords)
            .filter(([GloveName, Record]) =>
                typeof GloveName === "string" &&
                Record &&
                typeof Record === "object" &&
                Number.isFinite(Number(Record.Streak)) &&
                Number(Record.Streak) > 0
            )
            .sort((A, B) => Number(B[1].Streak) - Number(A[1].Streak))
            .map(([GloveName, Record]) => ({
                name: `🏆 ${GloveName}`,
                value: `**${Number(Record.Streak).toLocaleString()} Streak**\nBy **${String(Record.Player || "Unknown").slice(0, 100)}**`,
                inline: false
            }));

        const Embed = {
            title: "Streak Records 🏆",
            color: 0xFFD700,
            fields: Fields.length > 0 ? Fields : [{
                name: "No Records Yet",
                value: "No records have been achieved yet."
            }],
            footer: {
                text: "Global World Records"
            },
            timestamp: new Date().toISOString()
        };

        const WebhookURL = new URL(DISCORD_WEBHOOK);
        WebhookURL.pathname = WebhookURL.pathname.replace(/\/$/, "") + `/messages/${MESSAGE_ID}`;
        WebhookURL.searchParams.set("wait", "true");

        const Response = await fetch(WebhookURL, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                embeds: [Embed]
            }),
            signal: AbortSignal.timeout(15000)
        });

        const ResponseBody = await Response.text();

        if (!Response.ok) {
            console.error("Discord status:", Response.status);
            console.error("Discord response:", ResponseBody);

            return res.status(502).json({
                error: "Discord rejected the update",
                status: Response.status
            });
        }

        console.log("Discord leaderboard updated!");

        return res.status(200).json({ success: true });

    } catch (Error) {
        console.error("Leaderboard update failed:", Error);

        return res.status(500).json({
            error: "Internal server error"
        });
    }
});

app.get("/", (req, res) => {
    res.send("Roblox Discord Bridge is running!");
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
