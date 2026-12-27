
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
        console.error("Missing DISCORD_WEBHOOK or MESSAGE_ID");
        return res.sendStatus(500);
    }

    const WorldRecords = req.body.WorldRecords;

    if (!WorldRecords || typeof WorldRecords !== "object" || Array.isArray(WorldRecords)) {
        return res.sendStatus(400);
    }

    const RecordNames = ["Soul Stealer", "Reaper"];

    for (const Name of RecordNames) {
        const Record = WorldRecords[Name];

        if (
            !Record ||
            typeof Record.Streak !== "number" ||
            !Number.isFinite(Record.Streak) ||
            Record.Streak < 0 ||
            typeof Record.Player !== "string"
        ) {
            return res.status(400).send(`Invalid record: ${Name}`);
        }
    }

    const Description = RecordNames.map(Name => {
        const Record = WorldRecords[Name];

        return `**${Name}** ${Record.Streak.toLocaleString()} Streak By @${Record.Player}`;
    }).join("\n\n");

    const Message = {
        embeds: [{
            title: "Streak Records 🏆",
            description: Description,
            color: 16766720
        }],
        allowed_mentions: {
            parse: []
        }
    };

    try {
        const Response = await fetch(
            `${DISCORD_WEBHOOK}/messages/${MESSAGE_ID}`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(Message)
            }
        );

        if (!Response.ok) {
            const ErrorText = await Response.text();

            console.error("Discord error:", ErrorText);

            return res.status(502).send(ErrorText);
        }

        console.log("Leaderboard edited successfully!");

        return res.sendStatus(200);
    } catch (Error) {
        console.error("Discord request failed:", Error);

        return res.sendStatus(500);
    }
});

app.listen(process.env.PORT || 3000, () => {
    console.log("Roblox Discord bridge started!");
});
