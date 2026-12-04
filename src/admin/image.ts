/**
 * Prepares a photo in the browser before it is uploaded: straightens it, crops it to the
 * shape the site uses, resizes it (never enlarges), and saves it as a light WebP file.
 */
import { PHOTO_RULES, type PhotoExt } from "@/content/schema";

export type PhotoKind = "product" | "art" | "journal";
/** Which part of the photo to keep when it has to be cropped. */
export type CropFocus = "start" | "center" | "end";

export interface PreparedPhoto {
  blob: Blob;
  url: string;
  width: number;
  height: number;
  kb: number;
  ext: PhotoExt;
  sourceName: string;
  sourceWidth: number;
  sourceHeight: number;
  /** Which way the crop removed edges, so the focus buttons can be labelled top/bottom or left/right. */
  cropAxis: "none" | "vertical" | "horizontal";
  notes: string[];
}

export class PhotoError extends Error {}

export const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif";

const MAX_SOURCE_MB = 40;

interface Target {
  ratio: number | null;
  width: number;
  height: number;
  longSide?: number;
  minShortSide: number;
  maxKb: number;
}

const TARGETS: Record<PhotoKind, Target> = {
  product: {
    ratio: 4 / 5,
    width: PHOTO_RULES.product.width,
    height: PHOTO_RULES.product.height,
    minShortSide: PHOTO_RULES.product.minShortSide,
    maxKb: PHOTO_RULES.product.maxKb,
  },
  art: {
    ratio: null,
    width: 0,
    height: 0,
    longSide: PHOTO_RULES.art.longSide,
    minShortSide: PHOTO_RULES.art.minShortSide,
    maxKb: PHOTO_RULES.art.maxKb,
  },
  journal: {
    ratio: 16 / 9,
    width: PHOTO_RULES.journal.width,
    height: PHOTO_RULES.journal.height,
    minShortSide: PHOTO_RULES.journal.minShortSide,
    maxKb: PHOTO_RULES.journal.maxKb,
  },
};

const isHeic = (file: File) => /\.(heic|heif)$/i.test(file.name) || /heic|heif/i.test(file.type);

async function decode(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; done: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, done: () => bitmap.close() };
    } catch {
      // Fall through to the <img> route, which some browsers handle better.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, done: () => URL.revokeObjectURL(url) };
  } catch {
    URL.revokeObjectURL(url);
    if (isHeic(file)) {
      throw new PhotoError(
        "This is an iPhone HEIC photo and this browser cannot open it. Either upload from Safari, or on the iPhone go to Settings › Camera › Formats › Most Compatible so new photos are saved as JPEG.",
      );
    }
    throw new PhotoError("This file could not be opened as a photo. Use a JPEG, PNG or WebP photo.");
  }
}

function cropBox(width: number, height: number, ratio: number | null, focus: CropFocus) {
  if (!ratio) return { sx: 0, sy: 0, sw: width, sh: height, axis: "none" as const };
  const current = width / height;
  if (Math.abs(current - ratio) < 0.005) return { sx: 0, sy: 0, sw: width, sh: height, axis: "none" as const };
  if (current > ratio) {
    const sw = Math.round(height * ratio);
    const free = width - sw;
    const sx = focus === "start" ? 0 : focus === "end" ? free : Math.round(free / 2);
    return { sx, sy: 0, sw, sh: height, axis: "horizontal" as const };
  }
  const sh = Math.round(width / ratio);
  const free = height - sh;
  const sy = focus === "start" ? 0 : focus === "end" ? free : Math.round(free / 2);
  return { sx: 0, sy, sw: width, sh, axis: "vertical" as const };
}

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new PhotoError("This browser could not prepare the photo. Try Chrome, Edge, Firefox or Safari.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return { canvas, ctx };
}

/** Two-step downscale: big phone photos are first halved toward the target, which keeps stitches crisp. */
function resample(
  source: CanvasImageSource,
  box: { sx: number; sy: number; sw: number; sh: number },
  outW: number,
  outH: number,
) {
  let stage: HTMLCanvasElement | null = null;
  if (box.sw > outW * 2.2) {
    const midW = outW * 2;
    const midH = Math.round((box.sh / box.sw) * midW);
    const mid = makeCanvas(midW, midH);
    mid.ctx.drawImage(source, box.sx, box.sy, box.sw, box.sh, 0, 0, midW, midH);
    stage = mid.canvas;
  }
  const out = makeCanvas(outW, outH);
  out.ctx.fillStyle = "#ffffff"; // transparent PNGs get a white background instead of black
  out.ctx.fillRect(0, 0, outW, outH);
  if (stage) out.ctx.drawImage(stage, 0, 0, stage.width, stage.height, 0, 0, outW, outH);
  else out.ctx.drawImage(source, box.sx, box.sy, box.sw, box.sh, 0, 0, outW, outH);
  return out.canvas;
}

let webpSupport: boolean | null = null;
function canMakeWebp() {
  if (webpSupport === null) {
    const probe = document.createElement("canvas");
    probe.width = probe.height = 2;
    webpSupport = probe.toDataURL("image/webp").startsWith("data:image/webp");
  }
  return webpSupport;
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new PhotoError("Could not save the photo."))), type, quality),
  );

async function encode(canvas: HTMLCanvasElement, maxKb: number) {
  const webp = canMakeWebp();
  const type = webp ? "image/webp" : "image/jpeg";
  let last: Blob | null = null;
  for (const quality of [0.86, 0.8, 0.74, 0.68, 0.62, 0.56]) {
    last = await toBlob(canvas, type, quality);
    if (last.size <= maxKb * 1024) return { blob: last, ext: (webp ? "webp" : "jpg") as PhotoExt, fits: true };
  }
  return { blob: last as Blob, ext: (webp ? "webp" : "jpg") as PhotoExt, fits: false };
}

export function blobToBase64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new PhotoError("Could not read the prepared photo."));
    reader.readAsDataURL(blob);
  });
}

export async function preparePhoto(file: File, kind: PhotoKind, focus: CropFocus = "center"): Promise<PreparedPhoto> {
  if (file.size > MAX_SOURCE_MB * 1024 * 1024) {
    throw new PhotoError(`That file is over ${MAX_SOURCE_MB} MB. Export a smaller copy (a normal phone photo is 2–6 MB).`);
  }
  if (file.type && !file.type.startsWith("image/") && !isHeic(file)) {
    throw new PhotoError("That is not a photo. Use a JPEG, PNG or WebP file.");
  }

  const target = TARGETS[kind];
  const decoded = await decode(file);
  try {
    const box = cropBox(decoded.width, decoded.height, target.ratio, focus);
    const shortSide = Math.min(box.sw, box.sh);
    if (shortSide < target.minShortSide) {
      throw new PhotoError(
        `This photo is too small (${decoded.width} × ${decoded.height} px). After cropping, its short side must be at least ${target.minShortSide} px. Use the original photo, not a screenshot or a WhatsApp copy.`,
      );
    }

    let outW: number;
    let outH: number;
    if (target.ratio) {
      outW = Math.min(target.width, box.sw);
      outH = Math.round(outW / target.ratio);
    } else {
      const scale = Math.min(1, (target.longSide ?? 2000) / Math.max(box.sw, box.sh));
      outW = Math.round(box.sw * scale);
      outH = Math.round(box.sh * scale);
    }

    let canvas = resample(decoded.source, box, outW, outH);
    let encoded = await encode(canvas, target.maxKb);
    // Very detailed photos can still be heavy: shrink a little until they fit.
    for (let attempt = 0; !encoded.fits && attempt < 3; attempt += 1) {
      outW = Math.round(outW * 0.85);
      outH = Math.round(outH * 0.85);
      canvas = resample(decoded.source, box, outW, outH);
      encoded = await encode(canvas, target.maxKb);
    }
    if (!encoded.fits) {
      throw new PhotoError("This photo stays too heavy even after shrinking. Try a photo with a plainer background.");
    }

    const notes: string[] = [];
    if (box.axis === "vertical") notes.push(`Cropped to ${target.ratio === 4 / 5 ? "4:5" : "16:9"} (trimmed top and bottom).`);
    if (box.axis === "horizontal") notes.push(`Cropped to ${target.ratio === 4 / 5 ? "4:5" : "16:9"} (trimmed the sides).`);
    if (outW < decoded.width) notes.push(`Resized from ${decoded.width} × ${decoded.height} to ${outW} × ${outH} px.`);
    if (target.ratio && outW < target.width) {
      notes.push(`Smaller than ideal (${target.width} px wide). Fine on phones, slightly soft on large screens.`);
    }
    if (encoded.ext === "jpg") notes.push("This browser cannot make WebP, so it was saved as JPEG. That is fine.");

    return {
      blob: encoded.blob,
      url: URL.createObjectURL(encoded.blob),
      width: outW,
      height: outH,
      kb: Math.round(encoded.blob.size / 1024),
      ext: encoded.ext,
      sourceName: file.name,
      sourceWidth: decoded.width,
      sourceHeight: decoded.height,
      cropAxis: box.axis,
      notes,
    };
  } finally {
    decoded.done();
  }
}
