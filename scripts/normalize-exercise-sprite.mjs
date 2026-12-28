#!/usr/bin/env node
/**
 * Normalizes a 2-pose horizontal exercise illustration (Start on Left, Peak Contraction on Right)
 * into a seamless, auto-aligned 1024x512 (2:1) BurnFit-style WebP sprite under public/exercises/<slug>.webp.
 *
 * Usage:
 *   node scripts/normalize-exercise-sprite.mjs <input-image> <slug>
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const TOP_ALIGN_SLUGS = new Set([
  "pull-up",
  "chin-up",
  "hanging-knee-raise",
  "hanging-straight-leg-raise",
  "toes-to-bar",
  "lat-pulldown",
  "close-grip-lat-pulldown",
  "straight-arm-cable-pulldown",
]);

function findBBox(data, width, height, channels, threshold = 244) {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * channels;
      if (data[idx] < threshold || data[idx + 1] < threshold || data[idx + 2] < threshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) {
    return { minX: 0, minY: 0, maxX: width - 1, maxY: height - 1, w: width, h: height };
  }
  return { minX, minY, maxX, maxY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

function cleanWhiteBackground(data, width, height, channels, cutoff = 246) {
  for (let i = 0; i < width * height; i++) {
    const idx = i * channels;
    if (data[idx] >= cutoff && data[idx + 1] >= cutoff && data[idx + 2] >= cutoff) {
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
    }
  }
}

export async function normalizeExerciseSprite(inputPath, slug) {
  const outputPath = path.resolve("public", "exercises", `${slug}.webp`);
  const meta = await sharp(inputPath).flatten({ background: "#ffffff" }).metadata();
  const W = meta.width;
  const H = meta.height;
  const halfW = Math.floor(W / 2);

  const leftBuf = await sharp(inputPath)
    .flatten({ background: "#ffffff" })
    .extract({ left: 0, top: 0, width: halfW, height: H })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const rightBuf = await sharp(inputPath)
    .flatten({ background: "#ffffff" })
    .extract({ left: halfW, top: 0, width: W - halfW, height: H })
    .raw()
    .toBuffer({ resolveWithObject: true });

  cleanWhiteBackground(leftBuf.data, leftBuf.info.width, leftBuf.info.height, leftBuf.info.channels);
  cleanWhiteBackground(rightBuf.data, rightBuf.info.width, rightBuf.info.height, rightBuf.info.channels);

  const boxL = findBBox(leftBuf.data, leftBuf.info.width, leftBuf.info.height, leftBuf.info.channels);
  const boxR = findBBox(rightBuf.data, rightBuf.info.width, rightBuf.info.height, rightBuf.info.channels);

  const FRAME = 512;
  const PAD = 28;
  const maxInner = FRAME - PAD * 2;
  const sharedMaxW = Math.max(boxL.w, boxR.w);
  const sharedMaxH = Math.max(boxL.h, boxR.h);
  const scale = Math.min(maxInner / sharedMaxW, maxInner / sharedMaxH);
  const alignTop = TOP_ALIGN_SLUGS.has(slug);

  async function renderFrame(rawObj, box) {
    const cropPng = await sharp(rawObj.data, {
      raw: { width: rawObj.info.width, height: rawObj.info.height, channels: rawObj.info.channels },
    })
      .extract({ left: box.minX, top: box.minY, width: box.w, height: box.h })
      .resize({
        width: Math.max(1, Math.round(box.w * scale)),
        height: Math.max(1, Math.round(box.h * scale)),
        fit: "fill",
        kernel: sharp.kernel.lanczos3,
      })
      .png()
      .toBuffer({ resolveWithObject: true });

    const rw = cropPng.info.width;
    const rh = cropPng.info.height;
    const left = Math.round((FRAME - rw) / 2);
    const top = alignTop
      ? Math.round(PAD + (maxInner - Math.round(sharedMaxH * scale)) / 2)
      : Math.round(FRAME - PAD - (maxInner - Math.round(sharedMaxH * scale)) / 2 - rh);

    return sharp({
      create: { width: FRAME, height: FRAME, channels: 3, background: { r: 255, g: 255, b: 255 } },
    })
      .composite([{ input: cropPng.data, left: Math.max(0, left), top: Math.max(0, top) }])
      .png()
      .toBuffer();
  }

  const [frame1, frame2] = await Promise.all([renderFrame(leftBuf, boxL), renderFrame(rightBuf, boxR)]);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  await sharp({
    create: { width: FRAME * 2, height: FRAME, channels: 3, background: { r: 255, g: 255, b: 255 } },
  })
    .composite([
      { input: frame1, left: 0, top: 0 },
      { input: frame2, left: FRAME, top: 0 },
    ])
    .webp({ quality: 84, effort: 5 })
    .toFile(outputPath);

  return { outputPath, sizeKB: (fs.statSync(outputPath).size / 1024).toFixed(1) };
}

const [, , inputPath, slug] = process.argv;
if (inputPath && slug) {
  normalizeExerciseSprite(inputPath, slug)
    .then((r) => console.log(`Saved ${r.outputPath} (${r.sizeKB} KB)`))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
