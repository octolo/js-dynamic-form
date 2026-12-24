import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spliceMarkedCss } from "@octolo/js-ui/prefix-css.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const uiRoot = resolve(root, "node_modules/@octolo/js-ui");
const builderRoot = resolve(root, "node_modules/@octolo/js-builder");

function token(css, name) {
  const match = css.match(new RegExp(`--jsu-${name}:\\s*([^;]+);`));
  if (!match) throw new Error(`Missing js-ui token ${name}`);
  return match[1].trim();
}

const glassSource = await readFile(resolve(uiRoot, "src/themes/glass.css"), "utf8");
const glassPath = resolve(root, "packages/core/src/themes/glass.css");
const demoPath = resolve(root, "packages/builder/presets/demo-shell.css");
const radius = token(glassSource, "radius");
const blur = token(glassSource, "bg-blur");
const saturate = token(glassSource, "bg-saturate");
const bgAlpha = token(glassSource, "glass-bg-alpha");
const borderAlpha = token(glassSource, "glass-border-alpha");
const hoverAlpha = token(glassSource, "glass-hover-alpha");

let glass = await readFile(glassPath, "utf8");
glass = spliceMarkedCss(glass, "js-ui:glass-tokens", [
  `  --jdf-radius: var(--jdf-custom-radius, ${radius});`,
  `  --jdf-glass-bg-alpha: ${bgAlpha};`,
  `  --jdf-glass-border-alpha: ${borderAlpha};`,
  `  --jdf-glass-hover-alpha: ${hoverAlpha};`,
  `  --jdf-glass-blur: blur(${blur}) saturate(${saturate});`
].join("\n"));
await writeFile(glassPath, glass);

function prefixBuilderCss(css, builder, demoClass) {
  return css.replaceAll("__DEMO__", demoClass).replaceAll("__B__", builder);
}

let demo = await readFile(demoPath, "utf8");
demo = spliceMarkedCss(
  demo,
  "js-builder:demo-shell",
  await readFile(resolve(builderRoot, "src/demo-shell.css"), "utf8")
);
demo = spliceMarkedCss(
  demo,
  "js-builder:demo-workspace",
  prefixBuilderCss(
    await readFile(resolve(builderRoot, "src/demo-workspace.css"), "utf8"),
    "jdfb",
    "jdf-demo"
  )
);
await writeFile(demoPath, demo);

const builderStylePath = resolve(root, "packages/builder/src/style.css");
let builderStyle = await readFile(builderStylePath, "utf8");
builderStyle = spliceMarkedCss(
  builderStyle,
  "js-builder:builder-chrome",
  await readFile(resolve(builderRoot, "src/builder-chrome.css"), "utf8")
);
builderStyle = spliceMarkedCss(
  builderStyle,
  "js-builder:builder-tree",
  prefixBuilderCss(
    await readFile(resolve(builderRoot, "src/builder-tree.css"), "utf8"),
    "jdfb",
    "jdf-demo"
  )
);
await writeFile(builderStylePath, builderStyle);
