export default {
	async fetch(request, env) {
		const url = new URL(request.url);
		if (url.protocol === "http:" && url.hostname === "theminesa.studio") {
			url.protocol = "https:";
			url.port = "";
			return Response.redirect(url.toString(), 308);
		}
		return env.ASSETS.fetch(request);
	},
};
