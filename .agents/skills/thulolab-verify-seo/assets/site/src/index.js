import retired from "../seo/retired-urls.json";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname.startsWith("www.") || url.protocol === "http:") return Response.redirect("https://example.test" + url.pathname, 301);
    const moved = retired[url.pathname]?.match(/^moved to (\/\S*)/)?.[1];
    if (moved) return Response.redirect("https://example.test" + moved, 301);
    return env.ASSETS.fetch(request);
  },
};
