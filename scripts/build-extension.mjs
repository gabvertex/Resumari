// Genera extension/panel.js e extension/panel.css da src/extension.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import tailwind from "@tailwindcss/postcss";
import { build } from "esbuild";
import postcss from "postcss";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export async function buildExtension() {
  const cssFile = path.join(root, "src/extension/panel.css");
  const [js, css] = await Promise.all([
    build({
      absWorkingDir: root,
      entryPoints: ["src/extension/panel.tsx"],
      bundle: true,
      write: false,
      minify: true,
      format: "iife",
      target: "chrome116",
      charset: "utf8",
      define: { "process.env.NODE_ENV": '"production"' },
    }),
    readFile(cssFile, "utf8").then((source) =>
      postcss([tailwind({ base: root, optimize: { minify: true } })]).process(source, { from: cssFile }),
    ),
  ]);
  return { "panel.js": js.outputFiles[0].text, "panel.css": css.css };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [name, text] of Object.entries(await buildExtension())) {
    await writeFile(path.join(root, "extension", name), text);
    console.log(`extension/${name}  ${Math.round(text.length / 1024)} KB`);
  }
}
