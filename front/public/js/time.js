export function formatIsoWithTimezone(date) {
	const pad = (num) => String(num).padStart(2, "0");
	const year = date.getFullYear();
	const month = pad(date.getMonth() + 1);
	const day = pad(date.getDate());
	const hours = pad(date.getHours());
	const minutes = pad(date.getMinutes());
	const seconds = pad(date.getSeconds());
	const offset = -date.getTimezoneOffset();
	const sign = offset >= 0 ? "+" : "-";
	const offsetHours = pad(Math.floor(Math.abs(offset) / 60));
	const offsetMinutes = pad(Math.abs(offset) % 60);
	return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}${sign}${offsetHours}:${offsetMinutes}`;
}

export function buildNotifyAtFromHours(hoursAfter) {
	const notifyAt = new Date(Date.now() + hoursAfter * 60 * 60 * 1000);
	notifyAt.setSeconds(0, 0);
	return formatIsoWithTimezone(notifyAt);
}
