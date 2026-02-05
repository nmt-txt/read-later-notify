import { clearStoredToken, getStoredToken, redirectToLogin } from "./auth.js";

export async function fetchWithAuth(url, options = {}) {
	const token = getStoredToken();
	const headers = {
		...(options.headers || {}),
		Authorization: `Bearer ${token}`,
	};
	const response = await fetch(url, { ...options, headers });
	if (response.status === 401) {
		clearStoredToken();
		redirectToLogin();
		return null;
	}
	return response;
}
