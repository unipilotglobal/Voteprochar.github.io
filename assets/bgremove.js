// Vote Prochar — remove a photo's background in the browser (MediaPipe, Apache-2.0). Nothing is uploaded.
const VER = "1.4.0";
const BASE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@" + VER;
const MODEL = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite";
let segP = null;
async function segmenter() {
  if (!segP) segP = (async () => {
    const { ImageSegmenter, FilesetResolver } = await import(BASE + "/vision_bundle.mjs");
    const fs = await FilesetResolver.forVisionTasks(BASE + "/wasm");
    return ImageSegmenter.createFromOptions(fs, {
      baseOptions: { modelAssetPath: MODEL, delegate: "CPU" },
      runningMode: "IMAGE", outputCategoryMask: false, outputConfidenceMasks: true
    });
  })();
  try { return await segP; } catch (e) { segP = null; throw e; }
}
// img: HTMLImageElement. Returns a PNG data URL of the person, cropped to the person.
export async function removeBg(img) {
  const seg = await segmenter();
  const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
  const res = seg.segment(img);
  const m = res.confidenceMasks[0], mw = m.width, mh = m.height, bgc = m.getAsFloat32Array();
  // alpha = 1 - background confidence, with a soft contrast curve for clean edges
  const mc = document.createElement("canvas"); mc.width = mw; mc.height = mh;
  const mx = mc.getContext("2d"), id = mx.createImageData(mw, mh);
  for (let i = 0; i < mw * mh; i++) {
    let a = 1 - bgc[i]; a = Math.min(1, Math.max(0, (a - 0.35) / 0.3));
    id.data[i * 4 + 3] = Math.round(a * 255);
  }
  mx.putImageData(id, 0, 0);
  res.close && res.close();
  const out = document.createElement("canvas"); out.width = W; out.height = H;
  const ox = out.getContext("2d");
  ox.drawImage(img, 0, 0, W, H);
  ox.globalCompositeOperation = "destination-in";
  ox.imageSmoothingEnabled = true; ox.imageSmoothingQuality = "high";
  ox.filter = "blur(" + Math.max(1, Math.round(W / 700)) + "px)";
  ox.drawImage(mc, 0, 0, W, H);
  ox.filter = "none"; ox.globalCompositeOperation = "source-over";
  // crop to the visible person
  const d = ox.getImageData(0, 0, W, H).data;
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 <= x0 || y1 <= y0) throw new Error("no person found");
  const pad = Math.round(Math.max(W, H) * 0.01);
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W, x1 + pad); y1 = Math.min(H, y1 + pad);
  const c = document.createElement("canvas"); c.width = x1 - x0; c.height = y1 - y0;
  c.getContext("2d").drawImage(out, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
  return c.toDataURL("image/png");
}
