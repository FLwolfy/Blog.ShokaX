#!/usr/bin/env node
/* eslint-disable no-console */
const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');
const { Converter } = require('opencc-js');
const yaml = require('js-yaml');

const ROOT = process.cwd();
const OUT_ROOT_DIR = path.join(ROOT, 'public');
const OUT_CN_DIR = path.join(OUT_ROOT_DIR, 'zh-cn');
const OUT_TW_DIR = path.join(OUT_ROOT_DIR, 'zh-tw');
const ROOT_INDEX_SRC = path.join(ROOT, 'source', 'index.html');
const ROOT_INDEX_OUT = path.join(OUT_ROOT_DIR, 'index.html');
const ROOT_LANG_REDIRECT_SRC = path.join(ROOT, 'source', 'js', 'lang-redirect.js');
const ROOT_LANG_REDIRECT_OUT = path.join(OUT_ROOT_DIR, 'js', 'lang-redirect.js');
const SOURCE_DIR = path.join(ROOT, 'source');
const CONFIG_PATH = path.join(ROOT, '_config.yml');
const TAXONOMY_CONFIG_PATH = path.join(ROOT, '.tmp-taxonomy.generated.yml');
const TEXT_EXTENSIONS = new Set(['.html', '.xml', '.json', '.txt']);

const toCN = Converter({ from: 'tw', to: 'cn' });
const toTW = Converter({ from: 'cn', to: 'tw' });

function getSiteOrigin() {
  try {
    if (!fs.existsSync(CONFIG_PATH)) return '';
    const raw = fs.readFileSync(CONFIG_PATH, 'utf8');
    const cfg = yaml.load(raw) || {};
    const url = String(cfg.url || '').trim();
    return url.replace(/\/+$/, '');
  } catch (err) {
    console.warn('[bilingual] failed to read _config.yml url, fallback to empty origin');
    return '';
  }
}

const SITE_ORIGIN = getSiteOrigin();

function walkFiles(dir, visitor) {
  if (!fs.existsSync(dir)) return;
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

function buildFileIndex(baseDir) {
  const relSet = new Set();
  walkFiles(baseDir, (filePath) => {
    const rel = path.relative(baseDir, filePath).split(path.sep).join('/');
    relSet.add(rel);
  });
  return relSet;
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

function shouldRewriteAbsolutePath(p) {
  if (!p || p[0] !== '/') return false;
  if (p === '/') return false;
  if (p.startsWith('/zh-cn/') || p.startsWith('/zh-tw/')) return false;
  if (p.startsWith('/#')) return false;
  if (p.startsWith('/?')) return false;
  return true;
}

function ensureVariantAbsolutePaths(baseDir, variantDirName, rootFileIndex, variantFileIndex) {
  walkFiles(baseDir, (filePath) => {
    if (path.extname(filePath).toLowerCase() !== '.html') return;
    const raw = fs.readFileSync(filePath, 'utf8');

    // Rewrite URL-like attribute values only; keep data-* payloads untouched.
    const updated = raw.replace(
      /(\b(?:href|src|action)=)(['"])(\/[^'"]*)\2/gi,
      (m, attrPrefix, quote, p) => {
        if (!shouldRewriteAbsolutePath(p)) return m;
        const rel = p.slice(1);
        const rootExists = rootFileIndex.has(rel);
        const variantExists = variantFileIndex.has(rel);
        if (!rootExists && variantExists) return `${attrPrefix}${quote}/${variantDirName}${p}${quote}`;
        return m;
      }
    );
    if (updated !== raw) fs.writeFileSync(filePath, updated, 'utf8');
  });
}

function toRoutePath(relativeHtmlPath) {
  const normalized = relativeHtmlPath.split(path.sep).join('/');
  if (normalized === 'index.html') return '/';
  if (normalized.endsWith('/index.html')) return `/${normalized.slice(0, -'index.html'.length)}`;
  return `/${normalized}`;
}

function absoluteSiteUrl(variantDirName, routePath) {
  if (!SITE_ORIGIN) return '';
  const cleanRoute = routePath.startsWith('/') ? routePath : `/${routePath}`;
  return `${SITE_ORIGIN}/${variantDirName}${cleanRoute}`.replace(/([^:]\/)\/+/g, '$1');
}

function upsertCanonical(html, canonicalUrl) {
  if (!canonicalUrl) return html;
  const canonicalTag = `<link rel="canonical" href="${canonicalUrl}">`;
  if (/<link\s+rel=["']canonical["'][^>]*>/i.test(html)) {
    return html.replace(/<link\s+rel=["']canonical["'][^>]*>/gi, canonicalTag);
  }
  return html.replace(/<\/head>/i, `${canonicalTag}\n</head>`);
}

function upsertOpenGraphUrl(html, pageUrl) {
  if (!pageUrl) return html;
  const ogTag = `<meta property="og:url" content="${pageUrl}">`;
  if (/<meta\s+property=["']og:url["'][^>]*>/i.test(html)) {
    return html.replace(/<meta\s+property=["']og:url["'][^>]*>/gi, ogTag);
  }
  return html.replace(/<\/head>/i, `${ogTag}\n</head>`);
}

function upsertHreflangCluster(html, routePath) {
  if (!SITE_ORIGIN) return html;
  const route = routePath.startsWith('/') ? routePath : `/${routePath}`;
  const cnUrl = `${SITE_ORIGIN}/zh-cn${route}`.replace(/([^:]\/)\/+/g, '$1');
  const twUrl = `${SITE_ORIGIN}/zh-tw${route}`.replace(/([^:]\/)\/+/g, '$1');
  const xDefaultUrl = `${SITE_ORIGIN}/`;

  const cluster = [
    `<link rel="alternate" hreflang="zh-CN" href="${cnUrl}">`,
    `<link rel="alternate" hreflang="zh-TW" href="${twUrl}">`,
    `<link rel="alternate" hreflang="x-default" href="${xDefaultUrl}">`
  ].join('\n');

  const cleaned = html.replace(
    /\n?<link\s+rel=["']alternate["'][^>]*hreflang=["'](?:zh-CN|zh-TW|x-default)["'][^>]*>/gi,
    ''
  );
  return cleaned.replace(/<\/head>/i, `${cluster}\n</head>`);
}

function normalizeVariantSeoTags(variantDirName, baseDir) {
  walkFiles(baseDir, (filePath) => {
    if (path.extname(filePath).toLowerCase() !== '.html') return;

    const relativePath = path.relative(baseDir, filePath);
    const routePath = toRoutePath(relativePath);
    const canonicalUrl = absoluteSiteUrl(variantDirName, routePath);

    let html = fs.readFileSync(filePath, 'utf8');
    html = upsertCanonical(html, canonicalUrl);
    html = upsertOpenGraphUrl(html, canonicalUrl);
    html = upsertHreflangCluster(html, routePath);
    fs.writeFileSync(filePath, html, 'utf8');
  });
}

let hasCleanedBeforeGenerate = false;

function runHexoGenerateWithConfig(extraConfigFilename) {
  if (!hasCleanedBeforeGenerate) {
    execSync('pnpm exec hexo clean', { stdio: 'inherit' });
    hasCleanedBeforeGenerate = true;
  }
  const draftFlag = process.env.HEXO_INCLUDE_DRAFTS === '1' ? ' --draft' : '';
  execSync(
    `pnpm exec hexo generate --config _config.yml,_config.shokax.yml,${path.basename(TAXONOMY_CONFIG_PATH)},${extraConfigFilename}${draftFlag}`,
    { stdio: 'inherit' }
  );
}

function generateTaxonomyConfig() {
  execSync(`node tools/generate-taxonomy-map.js --out ${path.basename(TAXONOMY_CONFIG_PATH)}`, { stdio: 'inherit' });
  if (!fs.existsSync(TAXONOMY_CONFIG_PATH)) {
    throw new Error('taxonomy generated config missing');
  }
}

function copyIndexNowKeyFilesToRoot() {
  if (!fs.existsSync(SOURCE_DIR)) return;
  const entries = fs.readdirSync(SOURCE_DIR, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!entry.name.toLowerCase().endsWith('.txt')) continue;

    const src = path.join(SOURCE_DIR, entry.name);
    const key = entry.name.slice(0, -4);
    const content = fs.readFileSync(src, 'utf8').trim();
    if (!key || key !== content) continue;

    const dest = path.join(OUT_ROOT_DIR, entry.name);
    fs.copyFileSync(src, dest);
    console.log(`[bilingual] copied indexnow key file: ${path.relative(ROOT, dest)}`);
  }
}

function copyRootGatewayAssets() {
  if (!fs.existsSync(ROOT_LANG_REDIRECT_SRC)) {
    console.warn('[bilingual] root lang-redirect script not found at source/js/lang-redirect.js');
    return;
  }

  fs.mkdirSync(path.dirname(ROOT_LANG_REDIRECT_OUT), { recursive: true });
  fs.copyFileSync(ROOT_LANG_REDIRECT_SRC, ROOT_LANG_REDIRECT_OUT);
  console.log(`[bilingual] copied root gateway asset: ${path.relative(ROOT, ROOT_LANG_REDIRECT_OUT)}`);
}

function buildVariant({ variantDirName, rootPath, converter, language }) {
  const tempPublicDir = path.join(ROOT, `.tmp-public-${variantDirName}`);
  const tempConfigPath = path.join(ROOT, `_config.bilingual-${variantDirName}.yml`);

  fs.rmSync(tempPublicDir, { recursive: true, force: true });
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
    fs.rmSync(outDir, { recursive: true, force: true });
    fs.cpSync(tempPublicDir, outDir, { recursive: true });

    console.log(`[bilingual] converting ${variantDirName} text content ...`);
    convertTextFiles(outDir, converter);
    const rootFileIndex = buildFileIndex(OUT_ROOT_DIR);
    const variantFileIndex = buildFileIndex(outDir);
    ensureVariantAbsolutePaths(outDir, variantDirName, rootFileIndex, variantFileIndex);
    normalizeVariantSeoTags(variantDirName, outDir);
    return outDir;
  } finally {
    fs.rmSync(tempPublicDir, { recursive: true, force: true });
    if (fs.existsSync(tempConfigPath)) fs.unlinkSync(tempConfigPath);
  }
}

function main() {
  console.log('[bilingual] preparing output directories ...');
  try {
    generateTaxonomyConfig();
    if (!SITE_ORIGIN) {
      console.warn('[bilingual] site url is empty in _config.yml, SEO canonical/hreflang will be skipped.');
    }
    fs.rmSync(OUT_ROOT_DIR, { recursive: true, force: true });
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
    copyRootGatewayAssets();

    copyIndexNowKeyFilesToRoot();

    console.log('[bilingual] done.');
    console.log('[bilingual] output:');
    console.log(`  - ${path.relative(ROOT, OUT_ROOT_DIR)}`);
    console.log(`    - ${path.relative(ROOT, OUT_CN_DIR)}`);
    console.log(`    - ${path.relative(ROOT, OUT_TW_DIR)}`);
  } finally {
    fs.rmSync(TAXONOMY_CONFIG_PATH, { force: true });
  }
}

main();
