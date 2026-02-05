import {
	exchangeCodeForToken,
	getStoredToken,
	getUsernameFromToken,
	hasAuthCallbackParams,
	logout,
	redirectToLogin,
	setStoredToken,
	stripAuthParamsFromUrl,
} from "./js/auth.js";
import { showAlert } from "./js/ui.js";
import { buildNotifyAtFromHours } from "./js/time.js";
import { loadWebhookConfig, saveWebhookConfig } from "./js/webhook.js";
import { addNotification } from "./js/notifications.js";

const webhookUrlInput = document.getElementById("webhookUrl");
const saveWebhookButton = document.getElementById("saveWebhook");
const notifyDetailInput = document.getElementById("notifyDetail");
const notifyAfterSelect = document.getElementById("notifyAfter");
const notifyAtInput = document.getElementById("notifyAtInput");
const addNotificationButton = document.getElementById("addNotification");
const logoutButton = document.getElementById("logoutButton");

function updateLogoutLabel() {
	const token = getStoredToken();
	if (!token) {
		logoutButton.textContent = "ログアウト";
		return;
	}
	const username = getUsernameFromToken(token);
	logoutButton.textContent = username ? `ログアウト(${username})` : "ログアウト";
}

function updateNotifyAtFromSelect() {
	const hoursAfter = Number(notifyAfterSelect.value || "1");
	notifyAtInput.value = buildNotifyAtFromHours(hoursAfter);
}

async function initialize() {
	try {
		if (!getStoredToken()) {
			if (hasAuthCallbackParams()) {
				const token = await exchangeCodeForToken();
				if (token) {
					setStoredToken(token);
					stripAuthParamsFromUrl();
					updateLogoutLabel();
				} else {
					redirectToLogin();
					return;
				}
			} else {
				redirectToLogin();
				return;
			}
		}

		updateLogoutLabel();

		const storedWebhookUrl = await loadWebhookConfig();
		if (storedWebhookUrl) {
			webhookUrlInput.value = storedWebhookUrl;
		}
		updateNotifyAtFromSelect();
	} catch (error) {
		showAlert(error.message, "danger");
	}
}

saveWebhookButton.addEventListener("click", async () => {
	try {
		const urlValue = webhookUrlInput.value.trim();
		if (!urlValue) {
			ui.showAlert("Webhook URLを入力してください", "warning");
			return;
		}
		const saved = await saveWebhookConfig(urlValue);
		if (saved) {
			showAlert("Webhook URLを保存しました", "success");
		}
	} catch (error) {
		showAlert(error.message, "danger");
	}
});

addNotificationButton.addEventListener("click", async () => {
	try {
		const webhookUrl = webhookUrlInput.value.trim();
		if (!webhookUrl) {
			showAlert("先にWebhook URLを設定してください", "warning");
			webhookUrlInput.focus();
			return;
		}
		const detail = notifyDetailInput.value.trim();
		if (!detail) {
			showAlert("通知内容を入力してください", "warning");
			return;
		}
		const notifyAtValue = notifyAtInput.value.trim();
		if (!notifyAtValue) {
			showAlert("通知時刻を入力してください", "warning");
			notifyAtInput.focus();
			return;
		}

		const added = await addNotification({
			detail,
			notifyAt: notifyAtValue,
		});
		if (added) {
			showAlert("通知を登録しました", "success");
			notifyDetailInput.value = "";
		}
	} catch (error) {
		showAlert(error.message, "danger");
	}
});

notifyAfterSelect.addEventListener("change", () => {
	updateNotifyAtFromSelect();
});

logoutButton.addEventListener("click", () => {
	logout();
});

initialize();
