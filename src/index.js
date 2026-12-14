const CANONICAL_HOST = "theminesa.studio";

function redirectTo(url, pathname) {
	url.pathname = pathname;
	return Response.redirect(url.toString(), 308);
}

export default {
	async fetch(request, env) {
		const url = new URL(request.url);
		if (url.protocol === "http:" && url.hostname === CANONICAL_HOST) {
			url.protocol = "https:";
			url.port = "";
			return Response.redirect(url.toString(), 308);
		}
		if (url.pathname === "/dungeon-blitz") return redirectTo(url, "/dungeon-blitz-r");
		if (url.pathname.endsWith("/index.html")) return redirectTo(url, url.pathname.slice(0, -10));
		if (url.pathname.endsWith(".html")) return redirectTo(url, url.pathname.slice(0, -5));
		if (url.pathname === "/dungeon-blitz-r/") return redirectTo(url, "/dungeon-blitz-r");
		return env.ASSETS.fetch(request);
	},
};
