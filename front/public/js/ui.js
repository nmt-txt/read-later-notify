export function showAlert(message, type = "info") {
	const alertArea = document.getElementById("alertArea");
	if (!alertArea) {
		return;
	}
	alertArea.innerHTML = `
		<div class="alert alert-${type} alert-dismissible" role="alert">
			${message}
			<button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
		</div>
	`;
}
