#!/usr/bin/env node
/* eslint-disable no-console */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');
const SITE = 'https://blog.flwolfy.xyz';
const VARIANTS = ['zh-cn', 'zh-tw'];

const failures = [];
const warnings = [];

function fail(msg) {
  failures.push(msg);
}

function warn(msg) {
  warnings.push(msg);
}

function ok(msg) {
  console.log(`✅ ${msg}`);
}

function readUtf8(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function mustExist(filePath) {
  if (!fs.existsSync(filePath)) fail(`missing file: ${path.relative(ROOT, filePath)}`);
}

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkHtml(full, out);
      continue;
    }
    if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function routeFromVariantHtml(variantDir, filePath) {
  const rel = path.relative(path.join(PUBLIC_DIR, variantDir), filePath).split(path.sep).join('/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  return `/${rel}`;
}

function extractTagValue(html, re, label, filePath) {
  const m = html.match(re);
  if (!m) {
    fail(`${label} missing in ${path.relative(ROOT, filePath)}`);
    return '';
  }
  return m[1].trim();
}

function verifyVariantHtml(variant) {
  const dir = path.join(PUBLIC_DIR, variant);
  if (!fs.existsSync(dir)) {
    fail(`missing dir: ${path.relative(ROOT, dir)}`);
    return;
  }

  const pages = walkHtml(dir);
  if (!pages.length) {
    fail(`no html pages in ${path.relative(ROOT, dir)}`);
    return;
  }

  for (const filePath of pages) {
    const html = readUtf8(filePath);
    const route = routeFromVariantHtml(variant, filePath);
    const expectedSelf = `${SITE}/${variant}${route}`.replace(/([^:]\/)\/+/g, '$1');
    const expectedCn = `${SITE}/zh-cn${route}`.replace(/([^:]\/)\/+/g, '$1');
    const expectedTw = `${SITE}/zh-tw${route}`.replace(/([^:]\/)\/+/g, '$1');

    const canonical = extractTagValue(
      html,
      /<link rel="canonical" href="([^"]+)">/i,
      'canonical',
      filePath
    );
    if (canonical && canonical !== expectedSelf) {
      fail(`canonical mismatch in ${path.relative(ROOT, filePath)} expected=${expectedSelf} got=${canonical}`);
    }

    const ogUrl = extractTagValue(
      html,
      /<meta property="og:url" content="([^"]+)">/i,
      'og:url',
      filePath
    );
    if (ogUrl && ogUrl !== expectedSelf) {
      fail(`og:url mismatch in ${path.relative(ROOT, filePath)} expected=${expectedSelf} got=${ogUrl}`);
    }

    const hreflangs = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/gi)]
      .map((x) => [x[1], x[2]]);
    const map = new Map(hreflangs);

    if (map.get('zh-CN') !== expectedCn) {
      fail(`hreflang zh-CN mismatch in ${path.relative(ROOT, filePath)}`);
    }
    if (map.get('zh-TW') !== expectedTw) {
      fail(`hreflang zh-TW mismatch in ${path.relative(ROOT, filePath)}`);
    }
    if (map.get('x-default') !== `${SITE}/`) {
      fail(`hreflang x-default mismatch in ${path.relative(ROOT, filePath)}`);
    }
  }

  ok(`${variant} pages canonical/hreflang/og:url verified (${pages.length} pages)`);
}

function verifyRootIndex() {
  const file = path.join(PUBLIC_DIR, 'index.html');
  mustExist(file);
  if (!fs.existsSync(file)) return;
  const html = readUtf8(file);

  const canonical = extractTagValue(html, /<link rel="canonical" href="([^"]+)"/i, 'root canonical', file);
  if (canonical && canonical !== `${SITE}/`) fail(`root canonical should be ${SITE}/`);

  const rootCn = extractTagValue(html, /hreflang="zh-CN" href="([^"]+)"/i, 'root hreflang zh-CN', file);
  const rootTw = extractTagValue(html, /hreflang="zh-TW" href="([^"]+)"/i, 'root hreflang zh-TW', file);
  const rootX = extractTagValue(html, /hreflang="x-default" href="([^"]+)"/i, 'root hreflang x-default', file);
  if (rootCn && rootCn !== `${SITE}/zh-cn/`) fail('root hreflang zh-CN incorrect');
  if (rootTw && rootTw !== `${SITE}/zh-tw/`) fail('root hreflang zh-TW incorrect');
  if (rootX && rootX !== `${SITE}/`) fail('root hreflang x-default incorrect');

  if (!/<meta property="og:url" content="https:\/\/blog\.flwolfy\.xyz\/"\s*\/?>/i.test(html)) {
    warn('root og:url missing or not exact https://blog.flwolfy.xyz/');
  }

  ok('root index canonical/hreflang verified');
}

function verifySitemaps() {
  const sitemapIndex = path.join(PUBLIC_DIR, 'sitemap.xml');
  const sitemapCn = path.join(PUBLIC_DIR, 'sitemap.zh-cn.xml');
  const sitemapTw = path.join(PUBLIC_DIR, 'sitemap.zh-tw.xml');

  mustExist(sitemapIndex);
  mustExist(sitemapCn);
  mustExist(sitemapTw);

  if (!fs.existsSync(sitemapIndex) || !fs.existsSync(sitemapCn) || !fs.existsSync(sitemapTw)) return;

  const indexXml = readUtf8(sitemapIndex);
  if (!indexXml.includes(`${SITE}/sitemap.zh-cn.xml`)) fail('sitemap.xml missing sitemap.zh-cn.xml');
  if (!indexXml.includes(`${SITE}/sitemap.zh-tw.xml`)) fail('sitemap.xml missing sitemap.zh-tw.xml');

  const cnXml = readUtf8(sitemapCn);
  const twXml = readUtf8(sitemapTw);
  const extractLocs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  const cnLocs = extractLocs(cnXml);
  const twLocs = extractLocs(twXml);

  if (!cnLocs.length) fail('sitemap.zh-cn.xml has no URLs');
  if (!twLocs.length) fail('sitemap.zh-tw.xml has no URLs');

  const nonArticlePattern = /\/(?:archives|tags|categories|aboutsite|stats|page|search)(?:\/|$)/i;
  if (cnLocs.some((u) => nonArticlePattern.test(u))) {
    fail('sitemap.zh-cn.xml contains non-article URLs');
  }
  if (twLocs.some((u) => nonArticlePattern.test(u))) {
    fail('sitemap.zh-tw.xml contains non-article URLs');
  }

  ok('sitemap index and variant sitemaps verified');
}

function verifyRobots() {
  const robots = path.join(PUBLIC_DIR, 'robots.txt');
  mustExist(robots);
  if (!fs.existsSync(robots)) return;

  const txt = readUtf8(robots);
  const required = [
    `Sitemap: ${SITE}/sitemap.xml`,
    `Sitemap: ${SITE}/sitemap.zh-cn.xml`,
    `Sitemap: ${SITE}/sitemap.zh-tw.xml`
  ];
  for (const line of required) {
    if (!txt.includes(line)) fail(`robots.txt missing line: ${line}`);
  }

  if (/Disallow:\s*\/(?:zh-cn|zh-tw)?\/?(?:css|js|fonts|live2d)\//i.test(txt)) {
    fail('robots.txt blocks critical render assets (css/js/fonts/live2d)');
  }

  ok('robots.txt verified');
}

function main() {
  if (!fs.existsSync(PUBLIC_DIR)) {
    console.error('❌ public directory not found. run build first.');
    process.exit(1);
  }

  verifyVariantHtml('zh-cn');
  verifyVariantHtml('zh-tw');
  verifyRootIndex();
  verifySitemaps();
  verifyRobots();

  if (warnings.length) {
    console.log('\n⚠️ warnings');
    for (const w of warnings) console.log(`- ${w}`);
  }

  if (failures.length) {
    console.log('\n❌ SEO verify failed');
    for (const f of failures) console.log(`- ${f}`);
    process.exit(1);
  }

  console.log('\n✅ SEO verify passed (all green)');
}

main();
