const express = require("express");
const app = express();
const path = require('path');

app.use(express.json())
app.use(express.urlencoded({ extended: true }));

app.all("/*path", (req, res, next) => {
	console.log(`\[${req.method}\] ${req.originalUrl}`);
	next();
});

app.get("/notifications/generate_204", (req, res) => {
	return res.sendStatus(204);
});

app.use("/", require("./route/api_v1"));

app.all("/*path", (req, res) => {
	return res.sendStatus(404);
});

app.listen(3000,() => {
	console.log("Listening port 3000");
});
