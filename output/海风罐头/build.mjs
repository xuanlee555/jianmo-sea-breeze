import { build, transform } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import path from "node:path";

const root = path.dirname(fileURLToPath(import.meta.url));
const read = (name) => readFile(path.join(root, name), "utf8");
const resolve = createRequire(import.meta.url).resolve;
const [template, rawCss, license, bundle] = await Promise.all([
  read("src/page.html"),
  read("src/style.css"),
  readFile(path.resolve(path.dirname(resolve("three")), "../LICENSE"), "utf8"),
  build({
    entryPoints: [path.join(root, "src/app.js")],
    bundle: true,
    format: "iife",
    target: "es2021",
    minify: true,
    legalComments: "inline",
    write: false,
  }),
]);
const { code: css } = await transform(rawCss, { loader: "css", minify: true });
const js = ("/* " + license + " */\n" + bundle.outputFiles[0].text).replace(
  /<\/script/gi,
  "<\\/script",
);
const html = template
  .replace("/*__CSS__*/", () => css.trim())
  .replace("/*__JS__*/", () => js);

await Promise.all([
  writeFile(path.join(root, "风物商店.html"), html),
  writeFile(path.join(root, "海风罐头.html"), html),
]);
