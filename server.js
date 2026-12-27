
const express = require("express");

const app = express();
app.use(express.json());

const DISCORD_WEBHOOK = process.env.DISCORD_WEBHOOK;
const API_KEY = process.env.API_KEY;

let MessageId = process.env.MESSAGE_ID || null;

app.post("/records", async (req, res) => {
    if (req.headers["x-api-key"] !== API_KEY) {
        return res.sendStatus(401);
    }

    const { Streak } = req.body;

    if (typeof Streak !== "number") {
        return res.sendStatus(400);
    }

    const Message = {
        content: `🏆 **CURRENT WORLD RECORD**\n\n# ${Streak.toLocaleString()}`
    };

    try {
        let Response;

        if (MessageId) {
            Response = await fetch(
                `${DISCORD_WEBHOOK}/messages/${MessageId}`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(Message)
                }
            );
        } else {
            Response = await fetch(
                `${DISCORD_WEBHOOK}?wait=true`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(Message)
                }
            );

            if (Response.ok) {
                const Data = await Response.json();
                MessageId = Data.id;
                console.log("SAVE THIS MESSAGE_ID:", MessageId);
            }
        }

        if (!Response.ok) {
            console.error(await Response.text());
            return res.sendStatus(502);
        }

        res.sendStatus(200);
    } catch (Error) {
        console.error(Error);
        res.sendStatus(500);
    }
});

app.listen(process.env.PORT || 3000);
