// Builds index.html: app.html with its styles and scripts inside, minified.
// The data to learn (data/toeic-data.json) is NOT part of the page: the page fetches it from a gist, with a code only the user knows.
// Usage: node viewer/build.js [output]
const { readFileSync, writeFileSync } = require("fs");
const { execSync } = require("child_process");
const { join } = require("path");
const assert = require("assert");

const read = path => readFileSync(join(__dirname, path), "utf8");
const html = read("app.html")
  .replace(/<link rel="stylesheet" href="([\w/]+\.css)">/g, (_, path) => `<style>${read(path)}</style>`)
  .replace(/<script src="([\w/]+\.js)"><\/script>/g, (_, path) => `<script>${read(path)}</script>`);
const page = execSync("npx --yes html-minifier-terser@7.2.0 --collapse-whitespace --remove-comments --minify-css true --minify-js true",
  { input: html, encoding: "utf8", stdio: ["pipe", "pipe", "inherit"] }).trim();

assert(!/(?:src|href)="?[\w/]+\.(?:js|css)/.test(page)); // every local file is inside the page
assert(!/NaN(?:s|ms|px)/.test(page)); // the CSS minifier breaks values such as .01ms
// Nothing of the data may be in the page, which is public. Short phrases are left out: "đồng nghiệp" is also in the code
const strings = v => typeof v === "string" ? [v] : Object.values(v).flatMap(strings);
for (const s of strings(JSON.parse(read("../data/toeic-data.json")))) assert(!(s.includes(" ") && s.length > 15 && page.includes(s)), `Data in the page: ${s}`);

const out = process.argv[2] || join(__dirname, "../index.html");
writeFileSync(out, page);
console.log(`${out}: ${page.length} bytes`);
