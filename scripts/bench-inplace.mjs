import path                       from 'node:path'
import process                    from 'node:process'
import { fileURLToPath }          from 'node:url'

const __filename                  = fileURLToPath(import.meta.url)
const __dirname                   = path.dirname(__filename)
const distPath                    = path.resolve(__dirname, '../dist/index.mjs')

let Big

try {
  ;({ default: Big }             = await import(distPath))
} catch (error) {
  console.error('Failed to load Big from dist. Run `pnpm --filter @eternl/big build` first.')
  console.error(error)
  process.exit(1)
}

const ITERATIONS                  = Number(process.env.BIG_BENCH_ITERS ?? 1000000)
const WARMUP                      = Number(process.env.BIG_BENCH_WARMUP ?? 100000)
const SAMPLE_EVERY                = Number(process.env.BIG_BENCH_SAMPLE_EVERY ?? 1024)
const RETAIN_EVERY                = Number(process.env.BIG_BENCH_RETAIN_EVERY ?? 4)
const RETAIN_SLOTS                = Number(process.env.BIG_BENCH_RETAIN_SLOTS ?? 80000)
const POOL_SIZE                   = Number(process.env.BIG_BENCH_POOL_SIZE ?? 8192)
const IS_BUN                      = typeof Bun !== 'undefined'

const bytesToMiB = (value) => value / (1024 * 1024)

const formatNumber = (value, digits = 2) => {

  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(value)
}

const formatInteger = (value) => {

  return new Intl.NumberFormat('en-US').format(value)
}

const padRight = (value, length) => {

  if (value.length >= length) return value

  return value + ' '.repeat(length - value.length)
}

const padLeft = (value, length) => {

  if (value.length >= length) return value

  return ' '.repeat(length - value.length) + value
}

const getMemory = () => {
  const usage                     = process.memoryUsage()

  return {
    rss:                          usage.rss,
    heapUsed:                     usage.heapUsed,
    heapTotal:                    usage.heapTotal
  }
}

const normalizeMaxRssBytes = (rawMaxRss) => {
  if (IS_BUN) return rawMaxRss

  // Node reports ru_maxrss in KiB on Unix-like platforms.
  if (process.platform !== 'win32') return rawMaxRss * 1024

  return rawMaxRss
}

const getNormalizedMaxRssBytes = () => {
  const usage                     = process.resourceUsage()
  return normalizeMaxRssBytes(usage.maxRSS)
}

const forceGC = () => {
  if (typeof globalThis.gc === 'function') {
    globalThis.gc()
  }

  if ((typeof Bun !== 'undefined') && (typeof Bun.gc === 'function')) {
    Bun.gc(true)
  }
}

const now = () => process.hrtime.bigint()

const createPrng = (seed) => {
  let state                       = seed >>> 0

  return () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return state >>> 0
  }
}

const randomDigitString = (next, minLen, maxLen) => {
  const len                         = minLen + (next() % (maxLen - minLen + 1))
  let out                           = ''

  for (let i = 0; i < len; i++) {
    const digit                     = (next() % 10)

    if (i === 0) out += String((digit % 9) + 1)
    else out += String(digit)
  }

  return out
}

const randomDecimal = (next) => {
  const sign                        = (next() & 1) === 0 ? '' : '-'
  const intPart                     = randomDigitString(next, 1, 16)
  const fracPart                    = randomDigitString(next, 1, 8)
  return `${sign}${intPart}.${fracPart}`
}

const randomScale = (next) => {
  const value                       = 900000 + (next() % 200001) // [0.9, 1.1] scaled by 1e6
  return `0.${value.toString().padStart(6, '0')}`
}

const randomBigInt = (next) => {
  const hi                          = BigInt(next())
  const mid                         = BigInt(next())
  const lo                          = BigInt(next())
  const sign                        = (next() & 1) === 0 ? 1n : -1n
  const value                       = ((hi << 64n) | (mid << 32n) | lo)
  return sign * value
}

const buildPools = () => {
  const next                        = createPrng(0x9e3779b9)
  const ints                        = new Int32Array(POOL_SIZE)
  const decimals                    = new Array(POOL_SIZE)
  const scales                      = new Array(POOL_SIZE)
  const bigints                     = new Array(POOL_SIZE)

  for (let i = 0; i < POOL_SIZE; i++) {
    ints[i]                         = (next() % 1001) - 500
    decimals[i]                     = randomDecimal(next)
    scales[i]                       = randomScale(next)
    bigints[i]                      = randomBigInt(next)
  }

  return {
    ints,
    decimals,
    scales,
    bigints
  }
}

const pools = buildPools()
const poolMask = POOL_SIZE - 1

const sampleIfNeeded = (i, sampleMemory) => {
  if ((i % SAMPLE_EVERY) === 0) sampleMemory()
}

const retainIfNeeded = (i, value, retained, state) => {
  if ((i % RETAIN_EVERY) !== 0) return

  retained[state.index]            = value
  state.index                      = (state.index + 1) % retained.length
}

const scenarios = [
  {
    name:                         'random-mixed-arith',
    immutable: (iterations, sampleMemory, retained, retainState) => {
      let x                       = new Big('123456789.12345')

      for (let i = 0; i < iterations; i++) {
        const add                 = pools.ints[i & poolMask]
        const sub                 = pools.ints[(i * 7) & poolMask]
        const mul                 = pools.scales[(i * 13) & poolMask]
        const div                 = pools.scales[(i * 17) & poolMask]

        x = x.plus(add).minus(sub).times(mul).div(div)

        sampleIfNeeded(i, sampleMemory)
        retainIfNeeded(i, x, retained, retainState)
      }

      return x
    },
    inplace: (iterations, sampleMemory, retained, retainState) => {
      const x                     = new Big('123456789.12345')

      for (let i = 0; i < iterations; i++) {
        const add                 = pools.ints[i & poolMask]
        const sub                 = pools.ints[(i * 7) & poolMask]
        const mul                 = pools.scales[(i * 13) & poolMask]
        const div                 = pools.scales[(i * 17) & poolMask]

        x._plus(add)._minus(sub)._times(mul)._div(div)

        sampleIfNeeded(i, sampleMemory)
        retainIfNeeded(i, x, retained, retainState)
      }

      return x
    }
  },
  {
    name:                         'random-decimal-rounding',
    immutable: (iterations, sampleMemory, retained, retainState) => {
      let x                       = new Big('0.0')

      for (let i = 0; i < iterations; i++) {
        const a                   = pools.decimals[i & poolMask]
        const b                   = pools.decimals[(i * 11) & poolMask]

        x = x.plus(a).minus(b).round(12).prec(18)

        sampleIfNeeded(i, sampleMemory)
        retainIfNeeded(i, x, retained, retainState)
      }

      return x
    },
    inplace: (iterations, sampleMemory, retained, retainState) => {
      const x                     = new Big('0.0')

      for (let i = 0; i < iterations; i++) {
        const a                   = pools.decimals[i & poolMask]
        const b                   = pools.decimals[(i * 11) & poolMask]

        x._plus(a)._minus(b)._round(12)._prec(18)

        sampleIfNeeded(i, sampleMemory)
        retainIfNeeded(i, x, retained, retainState)
      }

      return x
    }
  },
  {
    name:                         'random-bigint-mod',
    immutable: (iterations, sampleMemory, retained, retainState) => {
      let x                       = new Big('0')

      for (let i = 0; i < iterations; i++) {
        const a                   = pools.bigints[i & poolMask]
        const b                   = pools.bigints[(i * 5) & poolMask]

        x = x.plus(a).minus(b).mod('1000000007')

        sampleIfNeeded(i, sampleMemory)
        retainIfNeeded(i, x, retained, retainState)
      }

      return x
    },
    inplace: (iterations, sampleMemory, retained, retainState) => {
      const x                     = new Big('0')

      for (let i = 0; i < iterations; i++) {
        const a                   = pools.bigints[i & poolMask]
        const b                   = pools.bigints[(i * 5) & poolMask]

        x._plus(a)._minus(b)._mod('1000000007')

        sampleIfNeeded(i, sampleMemory)
        retainIfNeeded(i, x, retained, retainState)
      }

      return x
    }
  }
]

const runBench = (scenarioName, mode, iterations, executor) => {
  forceGC()

  const startMem                    = getMemory()
  const startMaxRssBytes            = getNormalizedMaxRssBytes()
  let peakHeapUsed                  = startMem.heapUsed
  let peakHeapTotal                 = startMem.heapTotal
  let peakMaxRssBytes               = startMaxRssBytes
  const retained                    = new Array(RETAIN_SLOTS)
  const retainState                 = { index: 0 }

  const started                     = now()
  const result                      = executor(
    iterations,
    () => {
      const current                 = getMemory()
      const currentMaxRssBytes      = getNormalizedMaxRssBytes()

      if (current.heapUsed > peakHeapUsed) peakHeapUsed = current.heapUsed
      if (current.heapTotal > peakHeapTotal) peakHeapTotal = current.heapTotal
      if (currentMaxRssBytes > peakMaxRssBytes) peakMaxRssBytes = currentMaxRssBytes
    },
    retained,
    retainState
  )
  const ended                       = now()

  forceGC()

  const endMem                      = getMemory()
  const endMaxRssBytes              = getNormalizedMaxRssBytes()
  const ms                          = Number(ended - started) / 1e6
  const opsPerSec                   = iterations / (ms / 1000)

  return {
    scenario:                       scenarioName,
    mode,
    result:                         result.toString(),
    ms,
    opsPerSec,
    heapDeltaMiB:                   bytesToMiB(endMem.heapUsed - startMem.heapUsed),
    heapPeakDeltaMiB:               bytesToMiB(peakHeapUsed - startMem.heapUsed),
    heapCapacityDeltaMiB:           bytesToMiB(peakHeapTotal - startMem.heapTotal),
    rssDeltaMiB:                    bytesToMiB(endMem.rss - startMem.rss),
    rssNormDeltaMiB:                bytesToMiB(endMaxRssBytes - startMaxRssBytes),
    rssNormPeakDeltaMiB:            bytesToMiB(peakMaxRssBytes - startMaxRssBytes)
  }
}

const printTable = (rows) => {
  const headers                     = [
    'Scenario',
    'Mode',
    'Time (ms)',
    'Ops/s',
    'Heap Δ (MiB)',
    'Heap Peak Δ (MiB)',
    'Heap Cap Δ (MiB)',
    'RSS Δ (MiB)',
    'RSS Δ norm (MiB)',
    'RSS Peak Δ norm (MiB)',
    'Result'
  ]

  const rawRows                     = rows.map((row) => [
    row.scenario,
    row.mode,
    formatNumber(row.ms, 2),
    formatInteger(Math.round(row.opsPerSec)),
    formatNumber(row.heapDeltaMiB, 3),
    formatNumber(row.heapPeakDeltaMiB, 3),
    formatNumber(row.heapCapacityDeltaMiB, 3),
    formatNumber(row.rssDeltaMiB, 3),
    formatNumber(row.rssNormDeltaMiB, 3),
    formatNumber(row.rssNormPeakDeltaMiB, 3),
    row.result
  ])

  const widths                      = headers.map((header, index) => {
    const values                    = rawRows.map((row) => row[index] ?? '')
    const maxCell                   = values.reduce((max, current) => Math.max(max, current.length), 0)
    return Math.max(header.length, maxCell)
  })

  const separator                   = widths.map((width) => '-'.repeat(width)).join('-+-')
  const headerLine                  = headers.map((header, index) => padRight(header, widths[index])).join(' | ')

  console.log(headerLine)
  console.log(separator)

  for (const row of rawRows) {
    const cells                     = row.map((cell, index) => {
      if (index <= 1 || index === 10) return padRight(cell, widths[index])
      return padLeft(cell, widths[index])
    })

    console.log(cells.join(' | '))
  }
}

const runtimeLabel = (typeof Bun !== 'undefined')
  ? `bun ${Bun.version}`
  : `node ${process.versions.node}`

console.log('')
console.log('Big In-Place Benchmark')
console.log(`Runtime: ${runtimeLabel}`)
console.log(`Iterations per scenario: ${formatInteger(ITERATIONS)} (warmup ${formatInteger(WARMUP)})`)
console.log(`Random pool size: ${formatInteger(POOL_SIZE)} | Retain: ${formatInteger(RETAIN_SLOTS)} slots, every ${formatInteger(RETAIN_EVERY)} ops`)
console.log('')

for (const scenario of scenarios) {
  scenario.immutable(WARMUP, () => {}, new Array(1), { index: 0 })
  scenario.inplace(WARMUP, () => {}, new Array(1), { index: 0 })
}

const rows = []

for (const scenario of scenarios) {
  rows.push(
    runBench(scenario.name, 'immutable', ITERATIONS, scenario.immutable),
    runBench(scenario.name, 'in-place', ITERATIONS, scenario.inplace)
  )
}

printTable(rows)

console.log('')

for (let i = 0; i < rows.length; i += 2) {
  const immutableRow               = rows[i]
  const inplaceRow                 = rows[i + 1]
  const speedup                    = immutableRow.ms / inplaceRow.ms
  const peakSaved                  = immutableRow.heapPeakDeltaMiB - inplaceRow.heapPeakDeltaMiB
  const capacitySaved              = immutableRow.heapCapacityDeltaMiB - inplaceRow.heapCapacityDeltaMiB

  console.log(
    `${immutableRow.scenario}: ` +
    `${formatNumber(speedup, 2)}x faster, ` +
    `${formatNumber(peakSaved, 3)} MiB peak-heap saved, ` +
    `${formatNumber(capacitySaved, 3)} MiB heap-capacity saved`
  )
}

console.log('')
