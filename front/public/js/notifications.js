import { fetchWithAuth } from "./api.js";

const NOTIFICATIONS_URL = `/notifications`;

export async function addNotification({ detail, notifyAt }) {
	const response = await fetchWithAuth(NOTIFICATIONS_URL, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			notify_detail: detail,
			notify_at: notifyAt,
		}),
	});
	if (!response) {
		return false;
	}
	if (!response.ok) {
		throw new Error("通知の登録に失敗しました");
	}
	return true;
}
