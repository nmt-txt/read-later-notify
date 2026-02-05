const router = require("express").Router();
const pool = require("../db/db_pool");
const verifyToken = require("../jwt/verify");

router.get("/", async(req, res) => {
	res.sendStatus(200);
});

router.get("/notifications/:id", verifyToken, async(req, res) => {
	const id = req.params.id;

	try {
		const result = await pool.query("select * from db_notification where id = ? order by notify_at asc", [id])
		if (result.length === 0){
			return res.status(404).send(`no notification found for this id(${id})`)
		}
		return res.status(200).json(result)
	} catch (err) {
		return res.status(400).send(err)
	}
});

router.post("/notifications/:id", async(req, res) => {
	const id = req.params.id;
	const data = req.body

	if (!("user_id" in data)
			|| !("notify_detail" in data)
			|| !("notify_at"    in data)
			|| !("notified"     in data)
	){
		return res.status(400).send("missing property. required: user_id, notify_detail, notify_at, notified")
	}

	const date = new Date(req.body.notify_at)
	if (date.toString() === "Invalid Date"){
		return res.status(400).send("bad datetime format. use ISO8601")
	}
	const date_query = `${date.getFullYear()}-${date.getMonth()+1}-${date.getDate()} ${date.getHours()}:${date.getMinutes()}:${date.getSeconds()}`

	try {
		const result = await pool.query("update db_notification set user_id = ?, notify_detail = ?, notify_at = ?, notified = ? where id = ?", [
			data.user_id,
			data.notify_detail,
			date_query,
			data.notified,
			id
		])
		if (result.length === 0){
			return res.status(404).send(`no notification found for this id(${id})`)
		}
		// console.log(result)
		return res.status(200)//.json(result)
	} catch (err) {
		console.error(`POST /notifications/${id} error: ${err}`)
		return res.status(400).send(err)
	}
});

router.get("/notifications", verifyToken, async(req, res) => {

	const queryParams = [];
	const queryValues = [];

	if(!req.user.roles.includes("view-all-users")){
		const userId = req.user && req.user.id;
		if (!userId) {
			return res.status(401).json({ message: "Missing user id in bearer token" });
		}
		queryParams.push("user_id = ?");
		queryValues.push(userId);
	}

	if (req.query["user-id"]){
		if (req.query["user-id"] !== req.user.id && !req.user.roles.includes("view-all-users")){
			return res.status(403).send("forbidden: you don't have permission to access other user's notifications")
		}
		queryParams.push("user_id = ?");
		queryValues.push(req.query["user-id"]);
	}

	if (req.query.notified){
		queryParams.push("notified = ?");
		queryValues.push(req.query.notified);
	}

	if (req.query["notify-at-before"]){
		const date = new Date(req.query["notify-at-before"])
		if (date.toString() === "Invalid Date"){
			return res.status(400).send("bad datetime format. use ISO8601")
		}
		const date_query = `${date.getFullYear()}-${date.getMonth()+1}-${date.getDate()} ${date.getHours()}:${date.getMinutes()}:${date.getSeconds()}`
		queryParams.push("notify_at <= ?");
		queryValues.push(date_query);
	}

	try {
		const result =  await pool.query(`select * from db_notification ${queryParams.length > 0 ? "where" : ""} ${queryParams.join(" and ")} order by notify_at asc`, queryValues)
		if (result.length === 0){
			return res.status(404).send(`no notification found  with the given query parameters`)
		}
		return res.status(200).json(result)
	} catch (err) {
		return res.status(400).send(err)
	}
});

router.post("/notifications", verifyToken, async(req, res) => {
	const data = req.body

	if ( !("notify_detail" in data)
			|| !("notify_at"    in data)
	){
		return res.status(400).send("missing property. required: notify_detail, notify_at")
	}

	const date = new Date(req.body.notify_at)
	if (date.toString() === "Invalid Date"){
		return res.status(400).send("bad datetime format. use ISO8601")
	}


	const date_query = `${date.getFullYear()}-${date.getMonth()+1}-${date.getDate()} ${date.getHours()}:${date.getMinutes()}:${date.getSeconds()}`

	try {
		const insertData = [
			req.user.id,
			data.notify_detail,
			date_query
		]
		const result = await pool.query("insert into db_notification(user_id, notify_detail, notify_at) values(?,?,?)", insertData)
		console.log(`inserted: ${result.insertId}`)
		const checkResult = await pool.query("select * from db_notification where id=?", [result.insertId])
		return res.status(201).send(checkResult[0])
	} catch (err) {
		console.error(err)
		return res.status(400).send(err)
	}
})




module.exports = router;