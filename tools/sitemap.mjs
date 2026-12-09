#!/usr/bin/env node
/**
 * Build public sitemaps from the actual, deployable HTML pages.
 * Canonical URLs define the public URL; Git history supplies lastmod.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const repoRoot = process.cwd();
const baseUrl = "https://go.openaa.com";
const namespace = "http://www.sitemaps.org/schemas/sitemap/0.9";
const excludedFiles = new Set(["404.html", "baidu_verify_codeva-zLv4FfYxPB.html"]);

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if ([".git", "node_modules", ".github"].includes(entry.name)) return [];
      return walk(full);
    }
    return entry.isFile() && entry.name.toLowerCase().endsWith(".html") ? [full] : [];
  });
}

function xmlEscape(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

// Astro-migrated pages take their sitemap lastmod from the git history of
// their content file. The page -> content-file map is derived automatically
// from the canonical URL declared in each Astro content JSON, so a newly
// migrated article registers itself; no per-page entries are kept here.
function listFiles(dir, suffix) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listFiles(full, suffix);
    return entry.isFile() && entry.name.endsWith(suffix) ? [full] : [];
  });
}
const guideSources = new Map();
// This script also runs from inside dist/ during the build, where the
// astro-go sources live one level up; scan whichever location exists.
for (const root of [repoRoot, path.dirname(repoRoot)]) {
  for (const file of listFiles(path.join(root, "astro-go", "src", "content"), ".json")) {
    let data;
    try { data = JSON.parse(fs.readFileSync(file, "utf8")); } catch { continue; }
    if (typeof data.canonical !== "string" || !data.canonical.startsWith(baseUrl + "/")) continue;
    let pagePath = data.canonical.slice(baseUrl.length + 1);
    if (pagePath.endsWith("/")) pagePath += "index.html";
    guideSources.set(pagePath, path.relative(root, file).split(path.sep).join("/"));
  }
}

function gitLastModified(relativePath) {
  const source = guideSources.get(relativePath) || relativePath;
  const value = execFileSync("git", ["log", "--invert-grep", "--grep=^Retire legacy shells and generated copies, preserve page content$", "-1", "--format=%cs", "--", ...(/^(places|travel)\//.test(relativePath) ? [relativePath.split("/")[0]+"/data",relativePath] : [source])], {
    cwd: path.dirname(repoRoot), encoding: "utf8"
  }).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("Missing Git last-modified date for " + relativePath + ".");
  }
  return value;
}


function isNoIndex(html) {
  return /<meta\s+[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)
    || /<meta\s+[^>]*content=["'][^"']*noindex[^"']*["'][^>]*name=["']robots["']/i.test(html);
}

function readPublicPages() {
  const pages = [];
  for (const file of walk(repoRoot)) {
    const relativePath = path.relative(repoRoot, file).split(path.sep).join("/");
    if (excludedFiles.has(relativePath)) continue;

    const html = fs.readFileSync(file, "utf8");
    if (!JSON.parse(fs.readFileSync("tools/sections.json")).find(s=>s.id===(relativePath==="index.html"?"home":relativePath.split("/")[0]))?.sitemap || isNoIndex(html)) continue;

    const matches = [...html.matchAll(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/gi)];
    if (matches.length !== 1) {
      throw new Error(relativePath + " must have exactly one canonical URL (found " + matches.length + ").");
    }

    const url = matches[0][1].trim();
    if (!url.startsWith(baseUrl + "/") && url !== baseUrl + "/") {
      throw new Error(relativePath + " has an unexpected canonical URL: " + url);
    }
    if (/[?#]/.test(url)) throw new Error(relativePath + " canonical URL must not contain a query or fragment: " + url);

    const lastmod = gitLastModified(relativePath);

    pages.push({
      relativePath,
      url,
      lastmod,
      isHome: url === baseUrl + "/",
      isGuide: relativePath.startsWith("guides/")
    });
  }

  pages.sort((a, b) => a.url.localeCompare(b.url));
  const seen = new Set();
  for (const page of pages) {
    if (seen.has(page.url)) throw new Error("Duplicate canonical URL: " + page.url);
    seen.add(page.url);
  }
  if (!pages.some(page => page.isHome)) throw new Error("Homepage canonical URL is missing.");
  if (!pages.some(page => page.url === baseUrl + "/nav/apps.html")) {
    throw new Error("APP navigation page is missing from the generated public pages.");
  }
  return pages;
}

function urlEntry(page) {
  const priority = page.isHome ? "1.0" : "0.8";
  return [
    "  <url>",
    "    <loc>" + xmlEscape(page.url) + "</loc>",
    "    <lastmod>" + page.lastmod + "</lastmod>",
    "    <changefreq>weekly</changefreq>",
    "    <priority>" + priority + "</priority>",
    "  </url>"
  ].join("\n");
}

function buildUrlset(pages) {
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="' + namespace + '">\n'
    + pages.map(urlEntry).join("\n") + "\n</urlset>\n";
}

const pages = readPublicPages();
const rootXml = buildUrlset(pages);
const guidePages = pages.filter(page => page.isGuide);
if (guidePages.length === 0) throw new Error("No guide pages found.");
const guideXml = buildUrlset(guidePages);

fs.writeFileSync(path.join(repoRoot, "sitemap.xml"), rootXml, "utf8");
fs.writeFileSync(path.join(repoRoot, "guides/sitemap.xml"), guideXml, "utf8");

console.log("Root sitemap URLs: " + pages.length);
console.log("Guide sitemap URLs: " + guidePages.length);
console.log("APP navigation included: " + pages.some(page => page.url === baseUrl + "/nav/apps.html"));
console.log("Lastmod dates sourced from Git history.");
