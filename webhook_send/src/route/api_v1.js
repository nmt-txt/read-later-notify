const router = require("express").Router();
const pool = require("../db/db_pool");
const verifyToken = require("../jwt/verify");

router.get("/webhook-configurations", verifyToken, async (req, res) => {
	const userId = req.user && req.user.id;

	if (!userId) {
		return res.status(401).json({ message: "Missing user id" });
	}

	try {
		const result = await pool.query(
			"select * from webhook_configuration where user_id = ?",
			[userId]
		);

        if (!result || result.length === 0) {
            return res.status(404).send(`no webhook configurations found for user id(${userId})`);
        }
		return res.status(200).json(result);
	} catch (err) {
		return res.status(400).send(err);
	}
});

router.post("/webhook-configurations", verifyToken, async (req, res) => {
	const userId = req.user && req.user.id;
	const data = req.body || {};

	if (!userId) {
		return res.status(401).json({ message: "Missing user id" });
	}

	if (!("url" in data)) {
		return res.status(400).send("missing property. required: url");
	}

	try {
		await pool.query(
			"insert into webhook_configuration(user_id, url) values(?, ?) on duplicate key update url = values(url)",
			[userId, data.url]
		);
		const rows = await pool.query(
			"select * from webhook_configuration where user_id = ?",
			[userId]
		);
		return res.status(200).json(rows[0]);
	} catch (err) {
		return res.status(400).send(err);
	}
});

module.exports = router;
