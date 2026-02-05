const BASE_HOST = `${window.location.protocol}//${window.location.host}`;
const AUTH_URL =
	`/auth/realms/read_later_notify/protocol/openid-connect/auth?client_id=read_later_notify&response_type=code&scope=openid&redirect_uri=${BASE_HOST}/index.html`;
const TOKEN_URL =
	`/auth/realms/read_later_notify/protocol/openid-connect/token`;
const LOGOUT_URL =
	`/auth/realms/read_later_notify/protocol/openid-connect/logout`;
const ACCESS_TOKEN_KEY = "rln_access_token";
const ID_TOKEN_KEY = "rln_id_token";

export function redirectToLogin() {
	window.location.href = AUTH_URL;
}

export function getStoredToken() {
	return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function setStoredToken(token) {
	localStorage.setItem(ACCESS_TOKEN_KEY, token);
}

export function clearStoredToken() {
	localStorage.removeItem(ACCESS_TOKEN_KEY);
	localStorage.removeItem(ID_TOKEN_KEY);
}

function decodeJwtPayload(token) {
	try {
		const payload = token.split(".")[1];
		if (!payload) {
			return null;
		}
		const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
		const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
		const json = atob(padded);
		return JSON.parse(json);
	} catch {
		return null;
	}
}

export function getUsernameFromToken(token) {
	if (!token) {
		return null;
	}
	const payload = decodeJwtPayload(token);
	return payload && payload.preferred_username ? payload.preferred_username : null;
}

export function hasAuthCallbackParams() {
	const params = new URLSearchParams(window.location.search);
	return params.has("code") || params.has("session_state");
}

export async function exchangeCodeForToken() {
	const params = new URLSearchParams(window.location.search);
	const code = params.get("code");
	if (!code) {
		return null;
	}

	const body = new URLSearchParams({
		grant_type: "authorization_code",
		client_id: "read_later_notify",
		code,
		redirect_uri: `${BASE_HOST}/index.html`,
	});

	const response = await fetch(TOKEN_URL, {
		method: "POST",
		headers: {
			"Content-Type": "application/x-www-form-urlencoded",
		},
		body: body.toString(),
	});

	if (!response.ok) {
		console.error("Token exchange failed:", response.status, response.statusText);
		throw new Error("トークンの取得に失敗しました");
	}

	const data = await response.json();
	if (!data.access_token) {
		throw new Error("トークンが返却されませんでした");
	}
	if (data.id_token) {
		localStorage.setItem(ID_TOKEN_KEY, data.id_token);
	}
	return data.access_token;
}

export function stripAuthParamsFromUrl() {
	const url = new URL(window.location.href);
	url.searchParams.delete("code");
	url.searchParams.delete("session_state");
	url.searchParams.delete("state");
	window.history.replaceState({}, document.title, url.pathname);
}

export function logout() {
	const idToken = localStorage.getItem(ID_TOKEN_KEY);
	clearStoredToken();
	const url = new URL(LOGOUT_URL, window.location.origin);
	if (idToken) {
		url.searchParams.set("id_token_hint", idToken);
	}
	url.searchParams.set(
		"post_logout_redirect_uri",
		`${BASE_HOST}/index.html`
	);
	window.location.href = url.toString();
}
