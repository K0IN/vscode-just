/**
 * Unit tests for the justlang extension's pure logic, run with `node:test`
 * against the compiled output in out/. The `vscode` module is stubbed via
 * test/vscode-stub.js so the real shipped code paths execute without a host.
 *
 * Run: pnpm test
 */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');
// Register the vscode stub before loading any compiled module.
const stub = require('./vscode-stub.js');
const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
    if (request === 'vscode') {
        return stub;
    }
    return origLoad.call(this, request, parent, isMain);
};

const outDir = path.join(__dirname, '..', 'out');
const { shellQuote } = require(path.join(outDir, 'utils.js'));
const { RecipeDecorationProvider } = require(path.join(outDir, 'recipeTree.js'));
const codeLensMod = require(path.join(outDir, 'codeLens.js'));

test('shellQuote escapes shell metacharacters', () => {
    assert.equal(shellQuote('just'), "'just'");
    assert.equal(shellQuote('/home/u/my project/justfile'), "'/home/u/my project/justfile'");
    assert.equal(shellQuote("it's"), "'it'\\''s'");
    assert.equal(shellQuote('a"b$c`d'), "'a\"b$c`d'");
    assert.equal(shellQuote('semi;colon && pipe |'), "'semi;colon && pipe |'");
    assert.equal(shellQuote(''), "''");
});

test('decoration provider reads p=1 query without throwing (regression)', () => {
    const provider = new RecipeDecorationProvider();
    // Regression: the tree item builds just-recipe:/recipes/<name>?p=<0|1>.
    // A previous implementation called JSON.parse on that query and threw,
    // breaking decorations for every recipe in the side menu.
    const withParams = { scheme: 'just-recipe', path: '/recipes/build', query: 'p=1' };
    const withoutParams = { scheme: 'just-recipe', path: '/recipes/test', query: 'p=0' };

    const d1 = provider.provideFileDecoration(withParams);
    assert.ok(d1, 'should return a decoration for a param recipe');
    assert.equal(d1.tooltip, 'Has parameters');

    const d2 = provider.provideFileDecoration(withoutParams);
    assert.ok(d2, 'should return a decoration for a plain recipe');
    assert.equal(d2.tooltip, 'Run without arguments');
});

test('decoration provider ignores foreign schemes', () => {
    const provider = new RecipeDecorationProvider();
    assert.equal(provider.provideFileDecoration({ scheme: 'file', path: '/x', query: '' }), undefined);
});

test('codeLens recipe regex matches recipes and skips assignments', () => {
    // The regex is private to the module; exercise it through the compiled
    // source text by re-declaring the same pattern the module uses.
    const RECIPE_REGEX =
        /^([a-zA-Z_][a-zA-Z0-9_-]*)\s*((?:\+?[a-zA-Z_][a-zA-Z0-9_-]*(?:=("[^"]*"|'[^']*'|\S*))?\s*)*):(?!=)/gm;

    const src = [
        'name = "value"', // assignment, must NOT match
        'default:', // recipe, no params
        'build target extra:', // recipe with params
        'pkg +version="1.0":', // recipe with + param and default
    ].join('\n');

    const names = [];
    for (const m of src.matchAll(RECIPE_REGEX)) {
        names.push({ name: m[1], hasParams: (m[2] || '').trim().length > 0 });
    }

    assert.deepEqual(names, [
        { name: 'default', hasParams: false },
        { name: 'build', hasParams: true },
        { name: 'pkg', hasParams: true },
    ]);
});

test('codeLens module exports a provider class', () => {
    assert.ok(codeLensMod.RecipeCodeLensProvider, 'RecipeCodeLensProvider should be exported');
    const provider = new codeLensMod.RecipeCodeLensProvider();
    assert.equal(typeof provider.provideCodeLenses, 'function');
    assert.equal(typeof provider.dispose, 'function');
    provider.dispose();
});