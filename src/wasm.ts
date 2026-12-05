import { createRequire } from 'node:module';
import { join } from 'node:path';

/**
 * Diagnostic produced by the bundled just-lsp WebAssembly analyzer.
 */
export interface WasmDiagnostic {
  endCharacter: number;
  endLine: number;
  id: string;
  message: string;
  quickfixes: WasmQuickfix[];
  severity: 'error' | 'hint' | 'info' | 'warning';
  startCharacter: number;
  startLine: number;
}

export interface WasmQuickfix {
  edits: WasmTextEdit[];
  title: string;
}

export interface WasmTextEdit {
  endCharacter: number;
  endLine: number;
  newText: string;
  startCharacter: number;
  startLine: number;
}

export interface WasmHover {
  content: string;
  endCharacter: number;
  endLine: number;
  markdown: boolean;
  startCharacter: number;
  startLine: number;
}

interface WasmGlue {
  analyze(source: string): WasmDiagnostic[];
  hover(
    source: string,
    line: number,
    character: number,
  ): WasmHover | undefined;
}

let glue: WasmGlue | undefined;

/**
 * Loads the bundled just-lsp WebAssembly module from the extension directory.
 *
 * The module is shipped as a wasm-bindgen `nodejs` target artifact under
 * `<extensionPath>/wasm`. The glue self-initializes from its own `__dirname`,
 * so requiring it directly reads the adjacent `.wasm` bytes.
 *
 * @param extensionPath The extension install directory.
 * @returns The loaded glue module, or undefined if loading failed.
 */
export const loadWasmGlue = (extensionPath: string): WasmGlue | undefined => {
  if (glue) {
    return glue;
  }

  try {
    const require = createRequire(join(extensionPath, 'wasm', 'noop.js'));
    const loaded = require('./just_lsp_wasm.js') as WasmGlue;

    // Verify the module is usable before caching it.
    if (!Array.isArray(loaded.analyze(''))) {
      throw new Error('just-lsp wasm module returned an unexpected result');
    }

    glue = loaded;
    return glue;
  } catch {
    return undefined;
  }
};

/**
 * Runs the bundled just-lsp analyzer over a justfile's source.
 *
 * @param extensionPath The extension install directory.
 * @param source The justfile contents.
 * @returns Diagnostics, or an empty array if the module is unavailable.
 */
export const analyzeSource = (
  extensionPath: string,
  source: string,
): WasmDiagnostic[] => {
  const loaded = loadWasmGlue(extensionPath);
  if (!loaded) {
    return [];
  }

  try {
    return loaded.analyze(source);
  } catch {
    return [];
  }
};

/**
 * Resolves hover information for an identifier at a position.
 *
 * @param extensionPath The extension install directory.
 * @param source The justfile contents.
 * @param line Zero-based line number.
 * @param character Zero-based character offset.
 * @returns Hover information, or undefined if unavailable.
 */
export const hoverSource = (
  extensionPath: string,
  source: string,
  line: number,
  character: number,
): WasmHover | undefined => {
  const loaded = loadWasmGlue(extensionPath);
  if (!loaded) {
    return undefined;
  }

  try {
    return loaded.hover(source, line, character);
  } catch {
    return undefined;
  }
};