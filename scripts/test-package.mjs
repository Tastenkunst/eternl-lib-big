import assert                 from 'node:assert/strict'
import { execFileSync }        from 'node:child_process'
import { access, mkdtemp, mkdir, readFile, readdir, rename, rm } from 'node:fs/promises'
import os                     from 'node:os'
import path                   from 'node:path'

const directory               = await mkdtemp(path.join(os.tmpdir(), 'eternl-big-package-'))

try {

  execFileSync('pnpm', ['pack', '--pack-destination', directory], { stdio: 'pipe' })

  const archive               = (await readdir(directory)).find(file => file.endsWith('.tgz'))

  assert.ok(archive, 'pnpm pack must produce an archive')
  execFileSync('tar', ['-xzf', path.join(directory, archive), '-C', directory])
  await mkdir(path.join(directory, 'node_modules/@eternl'), { recursive: true })
  const packageDir            = path.join(directory, 'node_modules/@eternl/big')
  await rename(path.join(directory, 'package'), packageDir)
  const manifest              = JSON.parse(await readFile(path.join(packageDir, 'package.json'), 'utf8'))
  const index                 = await readFile(path.join(packageDir, 'llms.txt'), 'utf8')

  for (const [, link] of index.matchAll(/\]\((\.\/[^)#]+)(?:#[^)]*)?\)/g)) {

    await access(path.join(packageDir, link))
  }

  assert.deepEqual(await readFile(path.join(packageDir, 'CHANGELOG.md')), await readFile('CHANGELOG.md'))
  assert.equal(manifest.license, 'Apache-2.0')
  assert.equal(manifest.name, '@eternl/big')

  for (const file of ['LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md', 'llms.txt', 'dist/index.d.mts', 'dist/index.d.cts']) {

    assert.ok((await readFile(path.join(packageDir, file))).length, `Missing archive file: ${file}`)
  }

  const assertion             = `if (new Big('9007199254740993').plus(7n).toString() !== '9007199254741000') throw Error('Packed arithmetic failed')`
  execFileSync(process.execPath, ['--input-type=module', '-e', `import Big from '@eternl/big'; ${assertion}`], { cwd: directory })
  execFileSync(process.execPath, ['-e', `const { default: Big } = require('@eternl/big'); ${assertion}`], { cwd: directory })
  console.log('Packed ESM/CommonJS imports, arithmetic, declarations and license notices passed.')
}

finally {

  await rm(directory, { recursive: true, force: true })
}
