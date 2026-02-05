const fetch = global.fetch || require("node-fetch");
const pool = require("../db/db_pool");

const createNotificationFetcher = ({ notificationApiUrl, tokenUrl, intervalMs }) => {
	let cachedToken = null;
	let tokenExpiresAt = 0;

	const isTokenValid = () => {
		return cachedToken && Date.now() < tokenExpiresAt;
	};

	const fetchToken = async () => {
		const clientId = process.env.CLIENT_ID;
		const clientSecret = process.env.CLIENT_SECRET;

		if (!clientId || !clientSecret) {
			throw new Error("CLIENT_ID or CLIENT_SECRET is not set");
		}

		const body = new URLSearchParams({
			grant_type: "client_credentials",
			client_id: clientId,
			client_secret: clientSecret,
		});

		const res = await fetch(tokenUrl, {
			method: "POST",
			headers: {
				"Content-Type": "application/x-www-form-urlencoded",
			},
			body: body.toString(),
		}).catch((err) => {
			console.error("Token request error:", err.message);
			throw err;
		});

		if (!res.ok) {
			const text = await res.text().catch(() => "");
			console.error(`Token request failed: ${res.status} ${text}`);
			throw new Error(`Token request failed: ${res.status} ${text}`);
		}
		console.log(`Token request succeeded with status ${res.status}`);

		const data = await res.json();
		const expiresInSec = Number(data.expires_in || 0);
		if (!data.access_token || !expiresInSec) {
			throw new Error("Token response missing access_token or expires_in");
		}

		cachedToken = data.access_token;
		const safetyWindowMs = 30 * 1000;
		tokenExpiresAt = Date.now() + (expiresInSec * 1000) - safetyWindowMs;
		console.log(`Fetched new token, expires in ${expiresInSec} seconds`);
		return cachedToken;
	};

	const getValidToken = async () => {
		if (isTokenValid()) {
			console.log(`token is valid: ${cachedToken}`);
			return cachedToken;
		}
		console.log("token is invalid, fetching new token");
		return await fetchToken();
	};

	const getWebhookUrlByUserId = async (userId) => {
		if (!userId) {
			return null;
		}
		try {
			const result = await pool.query(
				"select url from webhook_configuration where user_id = ?",
				[userId]
			);
			if (!result || result.length === 0) {
				return null;
			}
			return result[0].url;
		} catch (err) {
			console.error("Webhook configuration lookup error:", err.message);
			return null;
		}
	};

	const sendDiscordWebhook = async (webhookUrl, notification) => {
		if (!webhookUrl) {
			return false;
		}
		const payload = {
			content: notification.notify_detail,
		};
		const res = await fetch(webhookUrl, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify(payload),
		});
		if (!res.ok) {
			const text = await res.text().catch(() => "");
			console.error(
				`Discord webhook failed: ${res.status} ${text}`
			);
			return false;
		}
		return true;
	};

	const updateNotificationNotified = async (notification) => {
		const updateUrl = `${notificationApiUrl}/${notification.id}`;
		const payload = {
			user_id: notification.user_id,
			notify_detail: notification.notify_detail,
			notify_at: notification.notify_at,
			notified: 1,
		};
		const res = await fetch(updateUrl, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify(payload),
		});
		if (!res.ok) {
			const text = await res.text().catch(() => "");
			console.error(
				`Notification update failed: ${res.status} ${text}`
			);
			return false;
		}
		return true;
	};

	const fetchNotifications = async () => {
		const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
		try {
			const token = await getValidToken();
			const url = new URL(notificationApiUrl);

			// console.log(`token: ${token}`);
			url.searchParams.set("notify-at-before", new Date().toISOString());
			url.searchParams.set("notified", "0");

			let res = await fetch(url.toString(), {
				method: "GET",
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});

			if (res.status === 401) {
				await fetchToken();
				res = await fetch(url.toString(), {
					method: "GET",
					headers: {
						Authorization: `Bearer ${cachedToken}`,
					},
				});
			}

			if (!res.ok) {
				const text = await res.text().catch(() => "");
				console.error(`Notification fetch failed: ${res.status} ${text}`);
				return;
			}

			const data = await res.json();
			// console.log("Fetched notifications:", data);

			if (!Array.isArray(data) || data.length === 0) {
				return;
			}

			for (const notification of data) {
				const webhookUrl = await getWebhookUrlByUserId(notification.user_id);
				await sleep(5*1000)
				if (!webhookUrl) {
					console.warn(
						`No webhook configuration for user_id=${notification.user_id}`
					);
					continue;
				}

				const sent = await sendDiscordWebhook(webhookUrl, notification);
				if (!sent) {
					continue;
				}

				const updated = await updateNotificationNotified(notification);
				if (!updated) {
					console.warn(
						`Failed to update notified=1 for notification id=${notification.id}`
					);
				}
			}
		} catch (err) {
			console.error("Notification fetch error:", err.message);
		}
	};

	return {
		fetchNotifications,
		intervalMs,
	};
};

module.exports = {
	createNotificationFetcher,
};
