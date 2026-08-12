import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";

async function main() {
  const manifestPath = resolve("public/figures/manifest.json");
  const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as Array<{ file: string; transparent: boolean }>;
  if (manifest.length < 30) throw new Error(`Expected at least 30 figure assets; found ${manifest.length}.`);
  for (const item of manifest) {
    if (!item.transparent) throw new Error(`${item.file} does not have transparency.`);
    await access(resolve("public", item.file.replace(/^\//, "")));
  }
  await access(resolve("public/brand/lumina-mark.svg"));
  await access(resolve("public/brand/lumina-logo.svg"));
  await Promise.all([
    access(resolve("public/brand/lumina-white-dove.webp")),
    access(resolve("public/brand/lumina-growth-tree.webp")),
    access(resolve("public/brand/lumina-paddy-growth.webp")),
  ]);
  console.log(
    `Verified ${manifest.length} transparent Journey Figure assets, three separated landing illustrations, and both Lumina SVG marks.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
