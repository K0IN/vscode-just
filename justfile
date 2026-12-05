[private]
default:
    just --list

build:
    pnpm install --frozen-lockfile

test +ARGS="":
    pnpm pretest
    pnpm test-grammar {{ ARGS }}

lint:
    just --fmt --unstable
    pnpm lint --fix

translate:
    pnpm translate
    pnpm gen-scopes

# Builds the bundled just-lsp WebAssembly module from the vendored submodule
# and generates the wasm-bindgen nodejs glue + .wasm artifact into ./wasm.
# Needs the Rust toolchain (wasm32-unknown-unknown target), wasm-bindgen-cli, and clang.
build-wasm:
    #!/usr/bin/env bash
    set -euo pipefail

    SUBMODULE_DIR="vendor/just-lsp"
    OUT_DIR="wasm"

    if [[ ! -d "${SUBMODULE_DIR}/crates/just-lsp-wasm" ]]; then
      echo "error: just-lsp submodule not initialized. Run:" >&2
      echo "  git submodule update --init --recursive" >&2
      exit 1
    fi

    if ! rustup target list --installed 2>/dev/null | grep -q "wasm32-unknown-unknown"; then
      echo "Adding wasm32-unknown-unknown target..."
      rustup target add wasm32-unknown-unknown
    fi

    echo "Building just-lsp-wasm (release, wasm32-unknown-unknown)..."
    cargo build \
      --manifest-path "${SUBMODULE_DIR}/Cargo.toml" \
      --package just-lsp-wasm \
      --target wasm32-unknown-unknown \
      --release \
      --locked

    WASM="${SUBMODULE_DIR}/target/wasm32-unknown-unknown/release/just_lsp_wasm.wasm"

    if [[ ! -f "${WASM}" ]]; then
      echo "error: expected wasm artifact not found at ${WASM}" >&2
      exit 1
    fi

    mkdir -p "${OUT_DIR}"

    echo "Generating wasm-bindgen nodejs glue into ${OUT_DIR}..."
    wasm-bindgen \
      --target nodejs \
      --out-dir "${OUT_DIR}" \
      "${WASM}"

    echo "Done. Wrote:"
    ls -la "${OUT_DIR}"

package +ARGS="":
    just translate
    just lint
    mkdir -p build && pnpm package && pnpm exec vsce package --out build/ {{ ARGS }}
