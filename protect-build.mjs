import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { minify } from "html-minifier-terser";
import JavaScriptObfuscator from "javascript-obfuscator";

const root = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(root, "dist");
const ignored = new Set([".git", "node_modules", "dist", ".wrangler"]);
const textExt = new Set([".html", ".htm", ".js", ".css"]);
const obfuscatorOptions = {
  compact: true,
  simplify: true,
  stringArray: true,
  stringArrayThreshold: 0.65,
  stringArrayRotate: true,
  stringArrayShuffle: true,
  stringArrayIndexShift: true,
  stringArrayWrappersCount: 1,
  stringArrayWrappersType: "variable",
  stringArrayEncoding: [],
  controlFlowFlattening: false,
  deadCodeInjection: false,
  debugProtection: false,
  disableConsoleOutput: false,
  renameGlobals: false,
  renameProperties: false,
  selfDefending: false,
  unicodeEscapeSequence: false
};

async function walk(dir, rel = "") {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (ignored.has(entry.name)) continue;
    const src = path.join(dir, entry.name);
    const name = path.posix.join(rel, entry.name);
    if (entry.isDirectory()) {
      await walk(src, name);
      continue;
    }
    if (!entry.isFile() || name === "protect-build.mjs") continue;
    const dest = path.join(out, name);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    const ext = path.extname(name).toLowerCase();
    if (!textExt.has(ext)) {
      await fs.copyFile(src, dest);
      continue;
    }
    const source = await fs.readFile(src, "utf8");
    let result = source;
    if (ext === ".html" || ext === ".htm") {
      result = await minify(source, {
        collapseWhitespace: true,
        removeComments: true,
        removeRedundantAttributes: true,
        removeScriptTypeAttributes: true,
        removeStyleLinkTypeAttributes: true,
        minifyCSS: true,
        minifyJS: false,
        keepClosingSlash: true,
        sortAttributes: false,
        sortClassName: false
      });
    } else if (ext === ".css") {
      result = (await minify("<style>" + source + "</style>", { minifyCSS: true }))
        .replace(/^<style>|<\/style>$/g, "");
    } else if (ext === ".js" && path.basename(name) !== "worker.js") {
      result = JavaScriptObfuscator.obfuscate(source, obfuscatorOptions).getObfuscatedCode();
    }
    await fs.writeFile(dest, result, "utf8");
  }
}

await fs.rm(out, { recursive: true, force: true });
await fs.mkdir(out, { recursive: true });
await walk(root);
console.log("Protected production files written to dist/. Cloudflare Pages output directory: dist");
