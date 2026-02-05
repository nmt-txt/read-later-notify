import { fetchWithAuth } from "./api.js";

const WEBHOOK_CONFIG_URL = `/webhook-configurations`;

export async function loadWebhookConfig() {
	const response = await fetchWithAuth(WEBHOOK_CONFIG_URL, {
		method: "GET",
	});
	if (!response) {
		return null;
	}
	if (response.status === 404) {
		return null;
	}
	if (!response.ok) {
		throw new Error("Webhook URLの取得に失敗しました");
	}
	const data = await response.json();
	return data[0] && data[0].url ? data[0].url : null;
}

export async function saveWebhookConfig(urlValue) {
	const response = await fetchWithAuth(WEBHOOK_CONFIG_URL, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify({ url: urlValue }),
	});
	if (!response) {
		return false;
	}
	if (!response.ok) {
		throw new Error("Webhook URLの保存に失敗しました");
	}
	return true;
}
