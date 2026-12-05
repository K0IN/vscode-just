import * as vscode from 'vscode';

import { EXTENSION_NAME } from './const';
import { getLogger } from './logger';
import { analyzeSource, hoverSource, WasmDiagnostic } from './wasm';

const LOGGER = getLogger();

const SEVERITY_MAP: Record<WasmDiagnostic['severity'], vscode.DiagnosticSeverity> = {
  error: vscode.DiagnosticSeverity.Error,
  hint: vscode.DiagnosticSeverity.Hint,
  info: vscode.DiagnosticSeverity.Information,
  warning: vscode.DiagnosticSeverity.Warning,
};

let diagnosticsCollection: vscode.DiagnosticCollection | undefined;
let hoverProviderDisposable: vscode.Disposable | undefined;
let diagnosticsDisposable: vscode.Disposable | undefined;

const toRange = (diagnostic: WasmDiagnostic): vscode.Range =>
  new vscode.Range(
    diagnostic.startLine,
    diagnostic.startCharacter,
    diagnostic.endLine,
    diagnostic.endCharacter,
  );

const toDiagnostic = (diagnostic: WasmDiagnostic): vscode.Diagnostic => {
  const vscodeDiagnostic = new vscode.Diagnostic(
    toRange(diagnostic),
    diagnostic.message,
    SEVERITY_MAP[diagnostic.severity] ?? vscode.DiagnosticSeverity.Warning,
  );
  vscodeDiagnostic.source = 'just-lsp';
  vscodeDiagnostic.code = diagnostic.id;
  return vscodeDiagnostic;
};

const refreshDiagnostics = (document: vscode.TextDocument): void => {
  if (!diagnosticsCollection) {
    return;
  }

  const diagnostics = analyzeSource(
    vscode.extensions.getExtension(EXTENSION_NAME)?.extensionPath ?? '',
    document.getText(),
  ).map(toDiagnostic);

  diagnosticsCollection.set(document.uri, diagnostics);
};

export const startWasmAnalyzer = (
  extensionPath: string,
): vscode.Disposable[] => {
  stopWasmAnalyzer();

  diagnosticsCollection = vscode.languages.createDiagnosticCollection('just');

  diagnosticsDisposable = vscode.workspace.onDidOpenTextDocument((document) => {
    if (document.languageId === 'just') {
      refreshDiagnostics(document);
    }
  });

  vscode.workspace.textDocuments
    .filter((document) => document.languageId === 'just')
    .forEach(refreshDiagnostics);

  const changeListener = vscode.workspace.onDidChangeTextDocument((event) => {
    if (event.document.languageId === 'just') {
      refreshDiagnostics(event.document);
    }
  });

  const saveListener = vscode.workspace.onDidSaveTextDocument((document) => {
    if (document.languageId === 'just') {
      refreshDiagnostics(document);
    }
  });

  const closeListener = vscode.workspace.onDidCloseTextDocument((document) => {
    diagnosticsCollection?.delete(document.uri);
  });

  hoverProviderDisposable = vscode.languages.registerHoverProvider('just', {
    provideHover(
      document: vscode.TextDocument,
      position: vscode.Position,
    ): vscode.Hover | undefined {
      const hover = hoverSource(
        extensionPath,
        document.getText(),
        position.line,
        position.character,
      );

      if (!hover) {
        return undefined;
      }

      const range = new vscode.Range(
        hover.startLine,
        hover.startCharacter,
        hover.endLine,
        hover.endCharacter,
      );

      return new vscode.Hover(
        new vscode.MarkdownString(hover.content),
        range,
      );
    },
  });

  LOGGER.info('Bundled just-lsp WebAssembly analyzer started.');

  return [
    diagnosticsCollection,
    diagnosticsDisposable,
    changeListener,
    saveListener,
    closeListener,
    hoverProviderDisposable,
  ].filter((disposable): disposable is vscode.Disposable => Boolean(disposable));
};

export const stopWasmAnalyzer = (): void => {
  diagnosticsCollection?.dispose();
  diagnosticsCollection = undefined;
  diagnosticsDisposable?.dispose();
  diagnosticsDisposable = undefined;
  hoverProviderDisposable?.dispose();
  hoverProviderDisposable = undefined;
};