// iPhone/Safari only plays a video if the server can send it in pieces (HTTP 206).
// Cloudflare Pages sends whole files, so this adds that for the videos in /v/.
export async function onRequestGet({ request, env }) {
  const range = request.headers.get("Range");
  const isVideo = new URL(request.url).pathname.endsWith(".mp4");
  if (!isVideo) return env.ASSETS.fetch(request);

  const headers = new Headers(request.headers);
  headers.delete("Range");
  if (range) { headers.delete("If-None-Match"); headers.delete("If-Modified-Since"); }
  const asset = await env.ASSETS.fetch(new Request(request.url, { headers }));
  const out = new Headers(asset.headers);
  if (asset.status !== 200 || !(out.get("Content-Type") || "").startsWith("video/")) return asset;
  out.set("Accept-Ranges", "bytes");

  const m = /^bytes=(\d*)-(\d*)$/.exec(range || "");
  if (!m || (!m[1] && !m[2])) return new Response(asset.body, { status: 200, headers: out });

  const data = await asset.arrayBuffer();
  const size = data.byteLength;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (start > end || start >= size) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }
  out.set("Content-Range", `bytes ${start}-${end}/${size}`);
  out.set("Content-Length", String(end - start + 1));
  return new Response(data.slice(start, end + 1), { status: 206, headers: out });
}
