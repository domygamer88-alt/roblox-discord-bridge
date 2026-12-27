
const express = require("express");

const app = express();
app.use(express.json());

const DISCORD_WEBHOOK = process.env.DISCORD_WEBHOOK;
const API_KEY = process.env.API_KEY;
const MESSAGE_ID = process.env.MESSAGE_ID;

app.post("/records", async (req, res) => {
    if (!API_KEY || req.headers["x-api-key"] !== API_KEY) {
        return res.sendStatus(401);
    }

    if (!DISCORD_WEBHOOK || !MESSAGE_ID) {
        return res.sendStatus(500);
    }

    const WorldRecords = req.body.WorldRecords;

    if (!WorldRecords || typeof WorldRecords !== "object" || Array.isArray(WorldRecords)) {
        return res.sendStatus(400);
    }

    const Entries = Object.entries(WorldRecords);

    if (Entries.length > 40 || Entries.some(([Name, Record]) =>
        typeof Name !== "string" ||
        !Record ||
        typeof Record.Streak !== "number" ||
        !Number.isFinite(Record.Streak) ||
        Record.Streak < 0 ||
        typeof Record.Player !== "string"
    )) {
        return res.sendStatus(400);
    }

    const Description = Entries
        .sort((A, B) => B[1].Streak - A[1].Streak)
        .map(([Name, Record]) =>
            `**${Name}** ${Record.Streak.toLocaleString()} Streak By @${Record.Player}`
        )
        .join("\n\n");

    try {
        const Response = await fetch(
            `${DISCORD_WEBHOOK}/messages/${MESSAGE_ID}`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    embeds: [{
                        title: "Streak Records 🏆",
                        description: Description || "No records yet.",
                        color: 16766720
                    }],
                    allowed_mentions: { parse: [] }
                })
            }
        );

        if (!Response.ok) {
            console.error(await Response.text());
            return res.sendStatus(502);
        }

        console.log("Leaderboard updated!");
        res.sendStatus(200);
    } catch (Error) {
        console.error(Error);
        res.sendStatus(500);
    }
});

app.listen(process.env.PORT || 3000);
