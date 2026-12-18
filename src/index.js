import "../data/updates.js";

const CANONICAL_HOST = "theminesa.studio";
const SITE = `https://${CANONICAL_HOST}`;
const PLAY_URL = "https://dungeonblitzr.theminesa.studio/web";
const DISCORD_URL = "https://discord.gg/the-minesa-studios-1295512336353722438";
const ACCENT_COLOR = 7032642;
const GAMEPLAY_IMAGE = `${SITE}/assets/dungeon_blitz_r_view.webp`;

const posts = (globalThis.MINESA_UPDATES || []).slice().sort((a, b) => b.date.localeCompare(a.date));
const dateFormat = new Intl.DateTimeFormat("en-GB", {
	day: "numeric",
	month: "short",
	year: "numeric",
	timeZone: "UTC",
});

function redirectTo(url, pathname) {
	url.pathname = pathname;
	return Response.redirect(url.toString(), 308);
}

function escapeHtml(value) {
	return String(value)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}

function assetUrl(path) {
	if (/^https?:/i.test(path)) return path;
	return `${SITE}/${path.replace(/^\.\//, "").replace(/^\//, "")}`;
}

function linkButton(url, label) {
	return { type: 2, style: 5, url, label };
}

function componentEmbed({ title, description, url, image, imageAlt, eyebrow, primaryLabel, primaryUrl, links }) {
	const components = [
		{
			type: 9,
			components: [{ type: 10, content: `# **[${title}](${url})**\n${description}` }],
			accessory: linkButton(primaryUrl, primaryLabel),
		},
		{
			type: 12,
			items: [{ media: { url: image }, description: imageAlt || title }],
		},
	];
	if (eyebrow) components.push({ type: 10, content: eyebrow });
	components.push(
		{ type: 14, spacing: 1 },
		{ type: 1, components: links.map(([link, label]) => linkButton(link, label)) },
	);
	return {
		component: {
			type: 17,
			accent_color: ACCENT_COLOR,
			components,
		},
	};
}

function discordPreview(input) {
	const payload = componentEmbed(input);
	const json = JSON.stringify(payload).replace(/</g, "\\u003c");
	const embed = new TextEncoder().encode(json).length <= 3000
		? `    <script id="discord:component-embed" type="application/json">${json}</script>\n`
		: "";
	return (
		`    <meta property="og:site_name" content="The Minesa Studios" />\n` +
		`    <meta property="og:title" content="${escapeHtml(input.title)}" />\n` +
		`    <meta property="og:description" content="${escapeHtml(input.description)}" />\n` +
		`    <meta property="og:url" content="${escapeHtml(input.url)}" />\n` +
		`    <meta property="og:type" content="${input.type || "website"}" />\n` +
		`    <meta property="og:image" content="${escapeHtml(input.image)}" />\n` +
		`    <meta name="twitter:card" content="summary_large_image" />\n` +
		`    <meta name="theme-color" content="#6b4f42" />\n` +
		embed
	);
}

function postPreview(post) {
	const version = post.version ? ` ${post.version}` : "";
	const title = `${post.title} · ${post.project}${version}`;
	const url = `${SITE}/update?post=${encodeURIComponent(post.slug)}`;
	return {
		title,
		description: post.summary,
		url,
		image: assetUrl(post.image),
		imageAlt: post.imageAlt,
		eyebrow: `**${post.project}${version}** · ${dateFormat.format(new Date(`${post.date}T00:00:00Z`))}`,
		primaryLabel: "Read update",
		primaryUrl: url,
		links: [
			[`${SITE}/updates`, "All updates"],
			[PLAY_URL, "Play Dungeon Blitz R"],
			[DISCORD_URL, "Discord"],
		],
		type: "article",
	};
}

function previewFor(url) {
	if (url.pathname === "/update") {
		const post = posts.find((candidate) => candidate.slug === url.searchParams.get("post"));
		return post ? postPreview(post) : null;
	}
	if (url.pathname === "/updates") {
		const latest = posts[0];
		return {
			title: "Dungeon Blitz R updates",
			description: "Patch notes and news from The Minesa Studios, update by update.",
			url: `${SITE}/updates`,
			image: latest ? assetUrl(latest.image) : `${SITE}/assets/og-home.jpg`,
			imageAlt: latest?.imageAlt,
			eyebrow: latest
				? `Latest: **[${latest.title}](${SITE}/update?post=${encodeURIComponent(latest.slug)})** · ${dateFormat.format(new Date(`${latest.date}T00:00:00Z`))}`
				: "",
			primaryLabel: latest ? "Read latest" : "Read updates",
			primaryUrl: latest ? `${SITE}/update?post=${encodeURIComponent(latest.slug)}` : `${SITE}/updates`,
			links: [
				[`${SITE}/dungeon-blitz-r`, "Dungeon Blitz R"],
				[PLAY_URL, "Play now"],
				[DISCORD_URL, "Discord"],
			],
		};
	}
	if (url.pathname === "/dungeon-blitz-r/compare") {
		return {
			title: "Which Dungeon Blitz revival should you play?",
			description: "Compare DBR, Dungeon Blitz: Revival, Dungeon Blitz Online and DB Revamped by platforms, party size, gameplay changes, cost and content.",
			url: `${SITE}/dungeon-blitz-r/compare`,
			image: `${SITE}/assets/dungeon-blitz-r/og.jpg`,
			imageAlt: "Dungeon Blitz R characters in a side-scrolling dungeon landscape",
			eyebrow: "**Server comparison** · DBR, Revival, DBO and DB Revamped",
			primaryLabel: "Read comparison",
			primaryUrl: `${SITE}/dungeon-blitz-r/compare`,
			links: [
				[`${SITE}/dungeon-blitz-r`, "DBR overview"],
				[PLAY_URL, "Play DBR"],
				[DISCORD_URL, "Discord"],
			],
			type: "article",
		};
	}
	if (url.pathname === "/dungeon-blitz-r") {
		return {
			title: "Dungeon Blitz R: play Dungeon Blitz again",
			description: "DBR: the free fan-made Dungeon Blitz revival, with browser and touch play, quality-of-life progression changes and active patches.",
			url: `${SITE}/dungeon-blitz-r`,
			image: GAMEPLAY_IMAGE,
			imageAlt: "A rogue facing goblins in a Dungeon Blitz forest",
			eyebrow: "**Browser multiplayer** · Paladin, Rogue and Mage · Dungeons, pets, crafting and guilds",
			primaryLabel: "Play now",
			primaryUrl: PLAY_URL,
			links: [
				[PLAY_URL, "Play now"],
				[`${SITE}/updates`, "Updates"],
				[DISCORD_URL, "Discord"],
			],
		};
	}
	if (url.pathname === "/") {
		return {
			title: "The Minesa Studios",
			description: "Bringing fun back to apps and your computer: Dungeon Blitz R, mini-interactions and Kaeru.",
			url: `${SITE}/`,
			image: `${SITE}/assets/og-home.jpg`,
			imageAlt: "The Minesa Studios projects",
			eyebrow: "**Dungeon Blitz R** · Play the free browser revival, then catch up on the latest updates.",
			primaryLabel: "Play Dungeon Blitz R",
			primaryUrl: PLAY_URL,
			links: [
				[PLAY_URL, "Play now"],
				[`${SITE}/updates`, "Updates"],
				[DISCORD_URL, "Discord"],
			],
		};
	}
	return null;
}

async function withDiscordPreview(response, input) {
	if (!input || !(response.headers.get("content-type") || "").includes("text/html")) return response;
	const html = await response.text();
	const openingHead = /<head\b[^>]*>/i.exec(html);
	if (!openingHead) return response;
	const afterHead = openingHead.index + openingHead[0].length;
	const viewport = /<meta\s+name=["']viewport["'][^>]*>/i.exec(html.slice(afterHead));
	const insertAt = viewport ? afterHead + viewport.index + viewport[0].length : afterHead;
	const body = `${html.slice(0, insertAt)}\n${discordPreview(input)}${html.slice(insertAt)}`;
	const headers = new Headers(response.headers);
	headers.delete("content-length");
	headers.delete("etag");
	return new Response(body, { status: response.status, statusText: response.statusText, headers });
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
		if (url.pathname === "/dungeon-blitz-r/compare/") return redirectTo(url, "/dungeon-blitz-r/compare");
		let assetRequest = request;
		if (url.pathname === "/dungeon-blitz-r/compare") {
			const assetUrl = new URL(request.url);
			assetUrl.pathname = "/dungeon-blitz-r/compare/";
			assetRequest = new Request(assetUrl.toString(), request);
		}
		const response = await env.ASSETS.fetch(assetRequest);
		if (request.method !== "GET") return response;
		return withDiscordPreview(response, previewFor(url));
	},
};
