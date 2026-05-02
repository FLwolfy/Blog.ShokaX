#!/usr/bin/env node
/* eslint-disable no-console */
const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');
const { Converter } = require('opencc-js');

const ROOT = process.cwd();
const OUT_ROOT_DIR = path.join(ROOT, 'public');
const OUT_CN_DIR = path.join(OUT_ROOT_DIR, 'zh-cn');
const OUT_TW_DIR = path.join(OUT_ROOT_DIR, 'zh-tw');
const ROOT_INDEX_SRC = path.join(ROOT, 'source', 'index.html');
const ROOT_INDEX_OUT = path.join(OUT_ROOT_DIR, 'index.html');
const TEXT_EXTENSIONS = new Set(['.html', '.xml', '.json', '.txt', '.csv', '.md']);

const toCN = Converter({ from: 'tw', to: 'cn' });
const toTW = Converter({ from: 'cn', to: 'tw' });

function removeDirIfExists(dir) {
  if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
}

function copyDir(src, dest) {
  fs.cpSync(src, dest, { recursive: true });
}

function walkFiles(dir, visitor) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(fullPath, visitor);
      continue;
    }
    visitor(fullPath);
  }
}

function convertTextFiles(baseDir, converter) {
  walkFiles(baseDir, (filePath) => {
    const ext = path.extname(filePath).toLowerCase();
    if (!TEXT_EXTENSIONS.has(ext)) return;
    const raw = fs.readFileSync(filePath, 'utf8');
    const converted = converter(raw);
    if (converted !== raw) fs.writeFileSync(filePath, converted, 'utf8');
  });
}

function ensureVariantAbsolutePaths(baseDir, variantDirName) {
  walkFiles(baseDir, (filePath) => {
    if (path.extname(filePath).toLowerCase() !== '.html') return;
    const raw = fs.readFileSync(filePath, 'utf8');
    const updated = raw.replace(/(['"])(\/[^'"]*)\1/g, (m, quote, p) => {
      if (p === '/' || p.startsWith('/zh-cn/') || p.startsWith('/zh-tw/')) return m;
      const rootTarget = path.join(OUT_ROOT_DIR, p.slice(1));
      const variantTarget = path.join(OUT_ROOT_DIR, variantDirName, p.slice(1));
      const rootExists = fs.existsSync(rootTarget);
      const variantExists = fs.existsSync(variantTarget);
      if (!rootExists && variantExists) return `${quote}/${variantDirName}${p}${quote}`;
      return m;
    });
    if (updated !== raw) fs.writeFileSync(filePath, updated, 'utf8');
  });
}

function runHexoGenerateWithConfig(extraConfigFilename) {
  execSync(`pnpm exec hexo generate --config _config.yml,${extraConfigFilename}`, { stdio: 'inherit' });
}

function buildVariant({ variantDirName, rootPath, converter, language }) {
  const tempPublicDir = path.join(ROOT, `.tmp-public-${variantDirName}`);
  const tempConfigPath = path.join(ROOT, `_config.bilingual-${variantDirName}.yml`);

  removeDirIfExists(tempPublicDir);
  fs.writeFileSync(
    tempConfigPath,
    `root: ${rootPath}\npublic_dir: ${path.basename(tempPublicDir)}\nlanguage: ${language}\n`,
    'utf8'
  );

  try {
    console.log(`[bilingual] generating ${variantDirName} with root=${rootPath} ...`);
    runHexoGenerateWithConfig(path.basename(tempConfigPath));
    if (!fs.existsSync(tempPublicDir)) {
      throw new Error(`temporary dir not found for ${variantDirName}`);
    }

    const outDir = path.join(OUT_ROOT_DIR, variantDirName);
    removeDirIfExists(outDir);
    copyDir(tempPublicDir, outDir);

    console.log(`[bilingual] converting ${variantDirName} text content ...`);
    convertTextFiles(outDir, converter);
    ensureVariantAbsolutePaths(outDir, variantDirName);
    return outDir;
  } finally {
    removeDirIfExists(tempPublicDir);
    if (fs.existsSync(tempConfigPath)) fs.unlinkSync(tempConfigPath);
  }
}

function main() {
  console.log('[bilingual] preparing output directories ...');
  removeDirIfExists(OUT_ROOT_DIR);
  fs.mkdirSync(OUT_ROOT_DIR, { recursive: true });

  buildVariant({
    variantDirName: 'zh-cn',
    rootPath: '/zh-cn/',
    converter: toCN,
    language: 'zh-CN'
  });

  buildVariant({
    variantDirName: 'zh-tw',
    rootPath: '/zh-tw/',
    converter: toTW,
    language: 'zh-TW'
  });

  if (fs.existsSync(ROOT_INDEX_SRC)) {
    fs.copyFileSync(ROOT_INDEX_SRC, ROOT_INDEX_OUT);
    console.log(`[bilingual] copied root index: ${path.relative(ROOT, ROOT_INDEX_OUT)}`);
  } else {
    console.warn('[bilingual] root index not found at source/index.html');
  }

  console.log('[bilingual] done.');
  console.log('[bilingual] output:');
  console.log(`  - ${path.relative(ROOT, OUT_ROOT_DIR)}`);
  console.log(`    - ${path.relative(ROOT, OUT_CN_DIR)}`);
  console.log(`    - ${path.relative(ROOT, OUT_TW_DIR)}`);
}

main();
