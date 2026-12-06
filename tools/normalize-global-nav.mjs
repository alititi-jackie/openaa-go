#!/usr/bin/env node
/**
 * Enforce the shared five-link global navigation at deploy time.
 * Keeps the first-level bar sticky; the nav-category sub-bar is styled separately.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const sections = ["nav", "guides", "places", "travel"];
const links = [
  ["Go首页", "https://go.openaa.com/"],
  ["生活指南", "https://go.openaa.com/guides/"],
  ["中文地名", "https://go.openaa.com/places/"],
  ["旅游攻略", "https://go.openaa.com/travel/"],
  ["常用导航", "https://go.openaa.com/nav/shop.html"],
];

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return entry.isFile() && entry.name.toLowerCase().endsWith(".html") ? [full] : [];
  });
}
function activeSection(file) {
  const relative = path.relative(root, file).split(path.sep).join("/");
  if (relative.startsWith("nav/")) return "nav";
  if (relative.startsWith("guides/")) return "guides";
  if (relative.startsWith("places/")) return "places";
  if (relative.startsWith("travel/")) return "travel";
  return null;
}
function navMarkup(active) {
  const activeIndex = ({ guides: 1, places: 2, travel: 3, nav: 4 })[active];
  const anchors = links.map(([label, href], index) =>
    '<a href="' + href + '"' + (index === activeIndex ? ' class="on" aria-current="page"' : "") + ">" + label + "</a>"
  ).join("");
  return '<nav class="sitenav" aria-label="全站导航"><div class="sitenav-in">' + anchors + "</div></nav>";
}

let scanned = 0, changed = 0, skipped = 0;
for (const section of sections) {
  const dir = path.join(root, section);
  if (!fs.existsSync(dir)) continue;
  for (const file of walk(dir)) {
    scanned++;
    const html = fs.readFileSync(file, "utf8");
    const pattern = /<nav\s+class=["']sitenav["'][^>]*>[\s\S]*?<\/nav>/i;
    if (!pattern.test(html)) { skipped++; continue; }
    let next = html.replace(pattern, navMarkup(activeSection(file)));
    if (section === "nav") {
      const categoryStart = next.indexOf('<nav class="sitenav nav-categories"');
      if (categoryStart >= 0) {
        const categoryEnd = next.indexOf("</nav>", categoryStart);
        const closeDiv = next.lastIndexOf("</div>", categoryEnd);
        const categoryMarkup = next.slice(categoryStart, categoryEnd + 6);
        if (closeDiv >= categoryStart) {
          let links = "";
          if (!categoryMarkup.includes('https://tools.openaa.com/usa/nyc-attractions/')) {
            links += '<a href="https://tools.openaa.com/usa/nyc-attractions/" target="_blank" rel="noopener noreferrer">纽约地址</a>';
          }
          if (!categoryMarkup.includes('https://openaa.com/navigation')) {
            links += '<a href="https://openaa.com/navigation" target="_blank" rel="noopener noreferrer">OpenAA导航</a>';
          }
          if (links) next = next.slice(0, closeDiv) + links + next.slice(closeDiv);
        }
      }
    }
    if (next !== html) { fs.writeFileSync(file, next, "utf8"); changed++; }
  }
}
console.log("Global navigation: scanned " + scanned + ", updated " + changed + ", skipped " + skipped);
