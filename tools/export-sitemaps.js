#!/usr/bin/env node
/* eslint-disable no-console */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');
const SOURCE_SITEMAP = 'baidusitemap.xml';

const EXPORTS = [
  { variantDir: 'zh-cn', outName: 'sitemap.zh-cn.xml' },
  { variantDir: 'zh-tw', outName: 'sitemap.zh-tw.xml' }
];

function copyIfExists(src, dest) {
  if (!fs.existsSync(src)) {
    console.warn(`[sitemap] missing source: ${path.relative(ROOT, src)}`);
    return false;
  }
  fs.copyFileSync(src, dest);
  console.log(`[sitemap] exported: ${path.relative(ROOT, dest)}`);
  return true;
}

function main() {
  if (!fs.existsSync(PUBLIC_DIR)) {
    throw new Error('public directory not found, run build first');
  }

  for (const item of EXPORTS) {
    const src = path.join(PUBLIC_DIR, item.variantDir, SOURCE_SITEMAP);
    const dest = path.join(PUBLIC_DIR, item.outName);
    copyIfExists(src, dest);
  }
}

main();
