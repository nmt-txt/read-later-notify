const express = require("express");
const app = express();
const path = require('path');
const { createNotificationFetcher } = require("./webhook-sender/sender");

app.use(express.json())
app.use(express.urlencoded({ extended: true }));

app.all("/*path", (req, res, next) => {
	console.log(`\[${req.method}\] ${req.originalUrl}`);
	next();
});

app.get("/webhook-configurations/generate_204", (req, res) => {
	return res.sendStatus(204);
});


app.use("/", require("./route/api_v1"));

const INTERVAL_MS = 10 * 60 * 1000;

const { fetchNotifications } = createNotificationFetcher({
	notificationApiUrl: process.env.NOTIFICATION_SERVICE_ENDPOINT,
	tokenUrl: process.env.JWT_TOKEN_ENDPOINT,
	intervalMs: INTERVAL_MS,
});

setInterval(fetchNotifications, INTERVAL_MS);


app.all("/*path", (req, res) => {
	return res.sendStatus(404);
});

app.listen(3000,() => {
	console.log("Listening port 3000");
});