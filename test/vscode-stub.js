/**
 * Minimal `vscode` module stub for running extension logic under `node:test`.
 * Registered into the require cache by test/run.js so the compiled modules in
 * out/ can be exercised without a real VS Code host.
 */
'use strict';

// Mutable state tests can override (e.g. findFiles results).
const vscodeStubState = {
    findFilesResult: undefined,
};
class TreeItem {
    constructor(label, collapsibleState) {
        this.label = label;
        this.collapsibleState = collapsibleState;
    }
}

class ThemeIcon {
    constructor(id, color) {
        this.id = id;
        this.color = color;
    }
}

class ThemeColor {
    constructor(id) {
        this.id = id;
    }
}

class EventEmitter {
    constructor() {
        this.event = () => ({ dispose() {} });
    }
    fire() {}
    dispose() {}
}

const vscode = {
    TreeItem,
    ThemeIcon,
    ThemeColor,
    EventEmitter,
    TreeItemCollapsibleState: {
        None: 0,
        Collapsed: 1,
        Expanded: 2,
    },
    Uri: {
        parse(value) {
            // crude parse good enough for just-recipe:/recipes/<name>?p=<0|1>
            const m = /^([a-z-]+):\/\/([^?]*)(?:\?(.*))?$/.exec(value) || [];
            return {
                scheme: m[1],
                path: m[2],
                query: m[3] || '',
                fsPath: m[2],
            };
        },
    },
    workspace: {
        workspaceFolders: undefined,
        getConfiguration: () => ({ get: () => undefined }),
        findFiles: async () => vscodeStubState.findFilesResult || [],
        getWorkspaceFolder: () => undefined,
        onDidChangeConfiguration: () => ({ dispose() {} }),
        onDidSaveTextDocument: () => ({ dispose() {} }),
        onDidOpenTextDocument: () => ({ dispose() {} }),
        onDidChangeTextDocument: () => ({ dispose() {} }),
        onDidCloseTextDocument: () => ({ dispose() {} }),
        createFileSystemWatcher: () => ({
            onDidChange: () => ({ dispose() {} }),
            onDidCreate: () => ({ dispose() {} }),
            onDidDelete: () => ({ dispose() {} }),
            dispose() {},
        }),
        textDocuments: [],
    },
    window: {
        createTreeView: () => ({ dispose() {} }),
        createOutputChannel: () => ({
            append() {},
            appendLine() {},
            show() {},
            dispose() {},
        }),
        showErrorMessage: async () => undefined,
        showInformationMessage: async () => undefined,
        showQuickPick: async () => undefined,
        showInputBox: async () => undefined,
        showTextDocument: async () => ({ selection: null, revealRange() {} }),
        registerFileDecorationProvider: () => ({ dispose() {} }),
        onDidCloseTerminal: () => ({ dispose() {} }),
    },
    languages: {
        createDiagnosticCollection: () => ({ set() {}, delete() {}, dispose() {} }),
        registerHoverProvider: () => ({ dispose() {} }),
        registerCodeLensProvider: () => ({ dispose() {} }),
        registerDocumentFormattingEditProvider: () => ({ dispose() {} }),
    },
    commands: {
        registerCommand: () => ({ dispose() {} }),
        executeCommand: async () => undefined,
    },
    tasks: {
        registerTaskProvider: () => ({ dispose() {} }),
    },
    DiagnosticSeverity: { Error: 0, Hint: 4, Information: 3, Warning: 2 },
    Diagnostic: class {
        constructor(range, message, severity) {
            this.range = range;
            this.message = message;
            this.severity = severity;
        }
    },
    Range: class {
        constructor(startLine, startChar, endLine, endChar) {
            this.start = { line: startLine, character: startChar };
            this.end = { line: endLine, character: endChar };
        }
    },
    Position: class {
        constructor(line, character) {
            this.line = line;
            this.character = character;
        }
    },
    Hover: class {
        constructor(contents, range) {
            this.contents = contents;
            this.range = range;
        }
    },
    MarkdownString: class {
        constructor(value) {
            this.value = value;
        }
    },
    CodeLens: class {
        constructor(range, command) {
            this.range = range;
            this.command = command;
        }
    },
    TextEdit: { replace: (range, newText) => ({ range, newText }) },
    FileDecoration: class {},
    TreeItemCollapsibleStateValue: {},
};

module.exports = vscode;
module.exports.__state = vscodeStubState;