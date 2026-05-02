#!/usr/bin/env node
/* eslint-disable no-console */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');
const SOURCE_DIR = path.join(ROOT, 'source');
const SOURCE_SITEMAP = 'baidusitemap.xml';
const SOURCE_ROBOTS_TEMPLATE = 'robots.template.txt';
const OUTPUT_ROBOTS = 'robots.txt';

const EXPORTS = [
  { variantDir: 'zh-cn', outName: 'sitemap.zh-cn.xml' },
  { variantDir: 'zh-tw', outName: 'sitemap.zh-tw.xml' }
];
const SITE_ORIGIN = 'https://blog.flwolfy.xyz';

function copyIfExists(src, dest) {
  if (!fs.existsSync(src)) {
    console.warn(`[sitemap] missing source: ${path.relative(ROOT, src)}`);
    return false;
  }
  fs.copyFileSync(src, dest);
  console.log(`[sitemap] exported: ${path.relative(ROOT, dest)}`);
  return true;
}

function parseSitemapXml(xml) {
  const urls = [];
  const regex = /<url>[\s\S]*?<loc>([^<]+)<\/loc>[\s\S]*?(?:<lastmod>([^<]+)<\/lastmod>)?[\s\S]*?<\/url>/g;
  let m;
  while ((m = regex.exec(xml)) !== null) {
    urls.push({
      loc: (m[1] || '').trim(),
      lastmod: (m[2] || '').trim()
    });
  }
  return urls;
}

function buildSitemapXml(entries) {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
  ];
  for (const item of entries) {
    lines.push('  <url>');
    lines.push(`    <loc>${item.loc}</loc>`);
    if (item.lastmod) lines.push(`    <lastmod>${item.lastmod}</lastmod>`);
    lines.push('  </url>');
  }
  lines.push('</urlset>');
  return lines.join('\n') + '\n';
}

function dedupeEntries(entries) {
  const map = new Map();
  for (const item of entries) {
    const key = item.loc;
    if (!key) continue;
    if (!map.has(key)) {
      map.set(key, { loc: key, lastmod: item.lastmod || '' });
    } else if (!map.get(key).lastmod && item.lastmod) {
      map.get(key).lastmod = item.lastmod;
    }
  }
  return Array.from(map.values());
}

function isArticleUrl(variantDir, loc) {
  try {
    const url = new URL(loc);
    const prefix = `/${variantDir}/`;
    if (!url.pathname.startsWith(prefix)) return false;
    const localPath = url.pathname.slice(prefix.length);
    if (!localPath || localPath === 'index.html') return false;

    const blockedStarts = [
      'archives/',
      'tags/',
      'categories/',
      'aboutsite/',
      'stats/',
      'page/',
      'search/',
      '404'
    ];
    return !blockedStarts.some((x) => localPath.startsWith(x));
  } catch {
    return false;
  }
}

function exportEnhancedVariantSitemap({ variantDir, outName }) {
  const src = path.join(PUBLIC_DIR, variantDir, SOURCE_SITEMAP);
  const dest = path.join(PUBLIC_DIR, outName);
  if (!fs.existsSync(src)) {
    console.warn(`[sitemap] missing source: ${path.relative(ROOT, src)}`);
    return false;
  }

  const rawXml = fs.readFileSync(src, 'utf8');
  const parsed = parseSitemapXml(rawXml);
  const merged = dedupeEntries(parsed.filter((x) => isArticleUrl(variantDir, x.loc)));
  const outXml = buildSitemapXml(merged);
  fs.writeFileSync(dest, outXml, 'utf8');
  console.log(`[sitemap] exported: ${path.relative(ROOT, dest)} (${merged.length} urls)`);
  return true;
}

function exportSitemapIndex() {
  const today = new Date().toISOString().slice(0, 10);
  const urls = EXPORTS.map((x) => `${SITE_ORIGIN}/${x.outName}`);
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
  ];
  for (const url of urls) {
    lines.push('  <sitemap>');
    lines.push(`    <loc>${url}</loc>`);
    lines.push(`    <lastmod>${today}</lastmod>`);
    lines.push('  </sitemap>');
  }
  lines.push('</sitemapindex>');
  const out = path.join(PUBLIC_DIR, 'sitemap.xml');
  fs.writeFileSync(out, lines.join('\n') + '\n', 'utf8');
  console.log(`[sitemap] exported: ${path.relative(ROOT, out)}`);
}

function renderRobotsTemplate(template, variants) {
  const pattern = /# @i18n-prefix-begin([\s\S]*?)# @i18n-prefix-end/g;
  const rendered = template.replace(pattern, (_full, block) => {
    const lines = block
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    return variants
      .map((v) => lines.map((line) => line.replaceAll('{lang}', v)).join('\n'))
      .join('\n');
  });
  return rendered.replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

function main() {
  if (!fs.existsSync(PUBLIC_DIR)) {
    throw new Error('public directory not found, run build first');
  }

  for (const item of EXPORTS) exportEnhancedVariantSitemap(item);
  exportSitemapIndex();

  const rootRobotsSource = path.join(SOURCE_DIR, SOURCE_ROBOTS_TEMPLATE);
  const rootRobotsDest = path.join(PUBLIC_DIR, OUTPUT_ROBOTS);
  if (!fs.existsSync(rootRobotsSource)) {
    throw new Error(`robots template not found: ${path.relative(ROOT, rootRobotsSource)}`);
  }
  const template = fs.readFileSync(rootRobotsSource, 'utf8');
  const rendered = renderRobotsTemplate(template, EXPORTS.map((x) => x.variantDir));
  fs.writeFileSync(rootRobotsDest, rendered, 'utf8');
  console.log(`[sitemap] exported: ${path.relative(ROOT, rootRobotsDest)}`);
}

main();
