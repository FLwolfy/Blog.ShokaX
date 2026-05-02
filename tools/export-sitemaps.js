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

function copyIfExists(src, dest) {
  if (!fs.existsSync(src)) {
    console.warn(`[sitemap] missing source: ${path.relative(ROOT, src)}`);
    return false;
  }
  fs.copyFileSync(src, dest);
  console.log(`[sitemap] exported: ${path.relative(ROOT, dest)}`);
  return true;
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

  for (const item of EXPORTS) {
    const src = path.join(PUBLIC_DIR, item.variantDir, SOURCE_SITEMAP);
    const dest = path.join(PUBLIC_DIR, item.outName);
    copyIfExists(src, dest);
  }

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
