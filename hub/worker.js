// One Worker serves AIPath and the other SJA Pathway open-source "Path" sites.
// Each site's static build lives in dist/<site>/; the request's hostname picks the folder.
const SITE_BY_HOST = {
  "aipath.sjapathway.com": "aipath",
  "finpath.sjapathway.com": "finpath",
  "datapath.sjapathway.com": "datapath",
  "secpath.sjapathway.com": "secpath",
  "opspath.sjapathway.com": "opspath",
  "designpath.sjapathway.com": "designpath",
  "contentpath.sjapathway.com": "contentpath",
  "growthpath.sjapathway.com": "growthpath",
  "hrpath.sjapathway.com": "hrpath",
  "pmpath.sjapathway.com": "pmpath",
  "qapath.sjapathway.com": "qapath",
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // workers.dev previews: ?site=finpath picks a site; default is AIPath.
    const host = (request.headers.get("host") || url.hostname).split(":")[0].toLowerCase();
    const site = SITE_BY_HOST[host] ?? url.searchParams.get("site") ?? "aipath";
    if (!Object.values(SITE_BY_HOST).includes(site)) return new Response("Unknown site", { status: 404 });
    const assetUrl = new URL(`/${site}${url.pathname}`, url.origin);
    const res = await env.ASSETS.fetch(new Request(assetUrl, request));
    if (res.status === 404) {
      const page = await env.ASSETS.fetch(new Request(new URL(`/${site}/404.html`, url.origin)));
      return new Response(page.body, { status: 404, headers: page.headers });
    }
    // Keep redirects on the public hostname (asset handling adds/removes trailing slashes).
    const loc = res.headers.get("location");
    if (loc && res.status >= 300 && res.status < 400) {
      const target = new URL(loc, assetUrl);
      const path = target.pathname.replace(new RegExp(`^/${site}`), "") || "/";
      return Response.redirect(new URL(path + target.search, url.origin), res.status);
    }
    const out = new Response(res.body, res); out.headers.set("x-path-site", site);  return out;
  },
};
