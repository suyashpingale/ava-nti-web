import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const sourceDir = "Assets/images-compresed";
const outputDir = "Assets/images-squoosh-webp";
const maxDimension = 1600;
const webpQuality = 75;
const webpEffort = 6;

const images = [
  "RJ_05282.jpg",
  "RJ_05592.jpg",
  "RJ_04969.jpg",
  "RJ_05607.jpg",
  "DSC09838.jpg",
  "RJ_05831.jpg",
  "RJ_05073.jpg",
  "RJ_05494.jpg",
  "DSC09845.jpg",
];

await fs.rm(outputDir, { recursive: true, force: true });
await fs.mkdir(outputDir, { recursive: true });

for (const image of images) {
  const input = path.join(sourceDir, image);
  const baseName = path.basename(image, ".jpg");
  const pipeline = sharp(input)
    .rotate()
    .resize({
      width: maxDimension,
      height: maxDimension,
      fit: "inside",
      withoutEnlargement: true,
    });

  await pipeline
    .clone()
    .webp({
      quality: webpQuality,
      effort: webpEffort,
      smartSubsample: true,
    })
    .toFile(path.join(outputDir, `${baseName}.webp`));
}

console.log(
  `Optimized ${images.length} WebP images into ${outputDir} at quality ${webpQuality}, effort ${webpEffort}`,
);
