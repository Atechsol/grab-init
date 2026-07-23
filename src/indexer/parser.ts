import { Parser, Language } from "web-tree-sitter";
import { getLanguageConfig, type LanguageConfig } from "./languages.js";

let initialized = false;
const languageCache = new Map<string, Language>();

/** web-tree-sitter needs its WASM runtime initialized once before any
 * grammar can be loaded — every call here after the first is a no-op. */
async function ensureInitialized(): Promise<void> {
  if (!initialized) {
    await Parser.init();
    initialized = true;
  }
}

async function loadLanguage(config: LanguageConfig): Promise<Language> {
  const cached = languageCache.get(config.name);
  if (cached) return cached;

  const language = await Language.load(config.wasmPath);
  languageCache.set(config.name, language);
  return language;
}

/**
 * Returns a ready-to-parse Parser for the given file path, or null if
 * grab.init has no grammar for that extension — callers should treat
 * null as "fall back to plain-text indexing for this file", not an error.
 */
export async function getParserFor(filePath: string): Promise<Parser | null> {
  const config = getLanguageConfig(filePath);
  if (!config) return null;

  await ensureInitialized();
  const language = await loadLanguage(config);

  const parser = new Parser();
  parser.setLanguage(language);
  return parser;
}
