import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);

export interface LanguageConfig {
  /** Human-readable name, stored in the files.language column. */
  name: string;
  /** Absolute path to the grammar's prebuilt .wasm file. */
  wasmPath: string;
}

/**
 * Resolves a grammar's .wasm file via the package's own package.json rather
 * than a guessed relative path — this keeps working even if a future
 * version of the package changes its internal file layout.
 */
function wasmPathFor(pkg: string, file: string): string {
  const pkgJsonPath = require.resolve(`${pkg}/package.json`);
  return path.join(path.dirname(pkgJsonPath), file);
}

/** Curated v1 language list — see ARCHITECTURE.md for the reasoning behind
 * keeping this short instead of depending on a bundler of all 306 grammars. */
export const LANGUAGES: Record<string, LanguageConfig> = {
  ".js": { name: "javascript", wasmPath: wasmPathFor("tree-sitter-javascript", "tree-sitter-javascript.wasm") },
  ".jsx": { name: "javascript", wasmPath: wasmPathFor("tree-sitter-javascript", "tree-sitter-javascript.wasm") },
  ".ts": { name: "typescript", wasmPath: wasmPathFor("tree-sitter-typescript", "tree-sitter-typescript.wasm") },
  ".tsx": { name: "tsx", wasmPath: wasmPathFor("tree-sitter-typescript", "tree-sitter-tsx.wasm") },
  ".py": { name: "python", wasmPath: wasmPathFor("tree-sitter-python", "tree-sitter-python.wasm") },
  ".go": { name: "go", wasmPath: wasmPathFor("tree-sitter-go", "tree-sitter-go.wasm") },
  ".rs": { name: "rust", wasmPath: wasmPathFor("tree-sitter-rust", "tree-sitter-rust.wasm") },
  ".java": { name: "java", wasmPath: wasmPathFor("tree-sitter-java", "tree-sitter-java.wasm") },
  ".c": { name: "c", wasmPath: wasmPathFor("tree-sitter-c", "tree-sitter-c.wasm") },
  ".h": { name: "c", wasmPath: wasmPathFor("tree-sitter-c", "tree-sitter-c.wasm") },
  ".cpp": { name: "cpp", wasmPath: wasmPathFor("tree-sitter-cpp", "tree-sitter-cpp.wasm") },
  ".hpp": { name: "cpp", wasmPath: wasmPathFor("tree-sitter-cpp", "tree-sitter-cpp.wasm") },
  ".json": { name: "json", wasmPath: wasmPathFor("tree-sitter-json", "tree-sitter-json.wasm") },
  ".html": { name: "html", wasmPath: wasmPathFor("tree-sitter-html", "tree-sitter-html.wasm") },
};

/** Returns the grammar config for a file, or null if it falls back to plain-text indexing. */
export function getLanguageConfig(filePath: string): LanguageConfig | null {
  const ext = path.extname(filePath).toLowerCase();
  return LANGUAGES[ext] ?? null;
}
