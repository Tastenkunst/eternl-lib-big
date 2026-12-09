# @eternl/big

`big.js`-compatible package for arbitrary-precision decimal arithmetic, with bigint-aware
TypeScript definitions and in-place arithmetic variants. The shared square-root implementation
lives in `src/sqrt.ts`.

## Installation

```sh
npm install @eternl/big
```

Licensed under Apache-2.0. See [`LICENSE`](./LICENSE), [`NOTICE`](./NOTICE), and
[`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md). The upstream big.js code
and test vectors retain their MIT notices.

## Usage

```ts
import Big from '@eternl/big'

const amount = new Big('9007199254740993')
const sum    = amount.plus(7n)

sum.toString()
```

## Source Attribution

This package is based on a TypeScript port of [`big.js`](https://github.com/MikeMcl/big.js)
(version `7.0.1`), with bigint-aware typings, `toBigInt()`, and mutable `_` methods.
Both `sqrt()` and `_sqrt()` include the rounding-boundary and tiny-input convergence fixes
adapted from [upstream PR #229](https://github.com/MikeMcl/big.js/pull/229).

## Third-Party License

The vendored upstream license is documented in
[`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md).

## Development

Requires Node.js 22.18 or later and pnpm 10.29.3.

```sh
git clone https://github.com/Tastenkunst/eternl-lib-big.git
cd eternl-lib-big
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm test
pnpm llms:check
```

The tests include 47,465 upstream arithmetic vectors, in-place operation
regressions, and square-root boundary checks. Typechecking also validates
bigint-aware API usage. Both ESM and CommonJS builds include TypeScript declarations.

## Release preparation

Add a patch/minor/major entry with `pnpm changeset` for publish-impacting changes.
Run `pnpm version-packages`, `pnpm install --lockfile-only`, then the build,
typecheck and test commands above. Regenerate the package index with
`pnpm llms:generate` and inspect `pnpm pack` before committing release artifacts.
Publishing is performed manually by a maintainer using npm authentication/2FA.
CI never publishes. Existing published versions are not replaced.
