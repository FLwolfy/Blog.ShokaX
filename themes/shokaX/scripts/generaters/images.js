var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var import_promises = require("node:fs/promises");
var import_path = __toESM(require("path"));
async function readFilesRecursive(baseDir, themeAssets, subDir = "") {
  const fullDir = import_path.default.join(baseDir, subDir);
  const entries = await (0, import_promises.readdir)(fullDir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const entryPath = import_path.default.join(fullDir, entry.name);
    const relativePath = import_path.default.join(subDir, entry.name);
    if (entry.isDirectory()) {
      const subResults = await readFilesRecursive(baseDir, themeAssets, relativePath);
      results.push(...subResults);
    } else if (entry.isFile()) {
      const fileContent = await (0, import_promises.readFile)(entryPath);
      results.push({
        path: import_path.default.join(themeAssets, relativePath).replace(/\\/g, "/"),
        // 统一斜杠
        data: fileContent
      });
    }
  }
  return results;
}
hexo.extend.generator.register("images", async (locals) => {
  const theme = hexo.theme.config;
  const dir = import_path.default.join("source/_data", theme.assets);
  try {
    const result = await readFilesRecursive(dir, theme.assets);
    return result;
  } catch (e) {
    hexo.log.error("Failed to read assets directory:", e);
    return [];
  }
});
