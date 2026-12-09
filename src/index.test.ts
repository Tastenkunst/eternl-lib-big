import fs                     from 'node:fs'

import path                   from 'node:path'

import { fileURLToPath }      from 'node:url'

import vm                     from 'node:vm'

import {
  describe,
  expect,
  it,
}                             from 'vitest'

import Big                    from './index'

type UpstreamRunResult = {
  method:                       string
  passed:                       number
  total:                        number
  timeMs:                       number
  failures:                     string[]
}

type UpstreamHarness = ((name: string, fn: () => void) => void) & {
  result:                       [number, number, number]
  failures:                     string[]
  areEqual:                     (expected: unknown, actual: unknown) => void
  isException:                  (func: () => unknown, msg: string) => void
  isNegativeZero:               (actual: unknown) => void
  isPositiveZero:               (actual: unknown) => void
  isTrue:                       (actual: unknown) => void
}

const METHOD_NAMES = [
  'abs',
  'cmp',
  'div',
  'minus',
  'mod',
  'neg',
  'plus',
  'pow',
  'prec',
  'round',
  'sqrt',
  'times',
  'bigint',
  'toExponential',
  'toFixed',
  'toNumber',
  'toPrecision',
  'toString'
] as const

const EXPECTED_TOTAL = 47465

const __filename = fileURLToPath(import.meta.url)
const __dirname  = path.dirname(__filename)
const METHODS_DIR = path.resolve(__dirname, '../test/upstream/methods')

const isBigZero = (n: unknown): n is { c: number[]; e: number; s: number } => {

  return !!n
    && typeof n === 'object'
    && Array.isArray((n as { c?: unknown }).c)
    && ((n as { c: number[] }).c.length === 1)
    && ((n as { c: number[] }).c[0] === 0)
    && ((n as { e?: unknown }).e === 0)
    && (((n as { s?: unknown }).s === 1) || ((n as { s?: unknown }).s === -1))
}

const createHarness = (): UpstreamHarness => {

  let count  = 0
  let passed = 0

  const failures: string[] = []

  const fail = (testNo: number, expected: unknown, actual: unknown): void => {

    failures.push(
      `Test number ${testNo} failed\nExpected: ${String(expected)}\nActual:   ${String(actual)}`
    )
  }

  const harness = ((_: string, fn: () => void): void => {

    count  = 0
    passed = 0

    const start = Date.now()

    fn()

    harness.result   = [passed, count, Date.now() - start]
    harness.failures = failures.slice()
  }) as UpstreamHarness

  harness.result   = [0, 0, 0]
  harness.failures = []

  harness.areEqual = (expected: unknown, actual: unknown): void => {

    ++count

    if ((expected === actual) || (Number.isNaN(expected as number) && Number.isNaN(actual as number))) {
      ++passed
      return
    }

    fail(count, expected, actual)
  }

  harness.isException = (func: () => unknown, msg: string): void => {

    ++count

    let actual: unknown

    try {
      func()
    } catch (e) {
      actual = e
    }

    if ((actual instanceof Error) && /\[big\.js\]/.test(actual.message)) {
      ++passed
      return
    }

    fail(count, `${msg} to raise an fail.`, (actual ?? 'no exception'))
  }

  harness.isNegativeZero = (actual: unknown): void => {

    ++count

    if (isBigZero(actual) && (actual.s === -1)) {
      ++passed
      return
    }

    fail(count, 'negative zero', JSON.stringify(actual))
  }

  harness.isPositiveZero = (actual: unknown): void => {

    ++count

    if (isBigZero(actual) && (actual.s === 1)) {
      ++passed
      return
    }

    fail(count, 'positive zero', JSON.stringify(actual))
  }

  harness.isTrue = (actual: unknown): void => {

    ++count

    if (actual === true) {
      ++passed
      return
    }

    fail(count, true, actual)
  }

  return harness
}

const runMethod = (method: string): UpstreamRunResult => {

  const methodPath = path.join(METHODS_DIR, `${method}.js`)
  const methodCode = fs.readFileSync(methodPath, 'utf8')

  // Use a fresh constructor for each method to avoid cross-test config leakage.
  const BigCtor  = Big()
  const harness  = createHarness()
  const context  = vm.createContext({ Big: BigCtor, test: harness })
  const script   = new vm.Script(methodCode, { filename: methodPath })

  script.runInContext(context)

  const [passed, total, timeMs] = harness.result

  return {
    method,
    passed,
    total,
    timeMs,
    failures: harness.failures
  }
}

type MutableBig = Big & Record<string, (...args: unknown[]) => Big>

const toMutableBig = (value: string): MutableBig => {

  return new Big(value) as MutableBig
}

const callMethod = (value: MutableBig, method: string, ...args: unknown[]): Big => {

  const fn = value[method] as ((...methodArgs: unknown[]) => Big) | undefined

  if (!fn) {
    throw new Error(`Missing Big method: ${method}`)
  }

  return fn.call(value, ...args)
}

type BigSnapshot = {
  c:                            number[]
  e:                            number
  s:                            number
  text:                         string
}

const snapshotBig = (value: Big): BigSnapshot => {

  const internal = value as Big & { c: number[]; e: number; s: number }

  return {
    c: [...internal.c],
    e: internal.e,
    s: internal.s,
    text: value.toString()
  }
}

const expectSameBig = (actual: Big, expected: Big | BigSnapshot): void => {

  const actualSnapshot   = snapshotBig(actual)
  const expectedSnapshot = expected instanceof Big ? snapshotBig(expected) : expected

  expect(actualSnapshot).toEqual(expectedSnapshot)
}

const createDeterministicRandom = (seed: number): (() => number) => {

  let state = seed >>> 0

  return (): number => {

    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 0x100000000
  }
}

const randomInt = (next: () => number, min: number, max: number): number => {

  return min + Math.floor(next() * (max - min + 1))
}

const randomBigLiteral = (
  next: () => number,
  options: { nonZero?: boolean } = {}
): string => {

  const sign     = next() < 0.5 ? '' : '-'
  const digitLen = randomInt(next, 1, 7)
  const digits: string[] = Array.from({ length: digitLen }, () => String(randomInt(next, 0, 9)))

  if (options.nonZero && digits.join('') === '0'.repeat(digitLen)) {
    digits[digitLen - 1] = '1'
  }

  let mantissa = digits.join('')

  if ((digitLen > 1) && next() < 0.6) {
    const decimalIndex = randomInt(next, 1, digitLen - 1)
    mantissa = `${mantissa.slice(0, decimalIndex)}.${mantissa.slice(decimalIndex)}`
  }

  if (next() < 0.35) {
    const exponent = randomInt(next, -6, 6)
    if (exponent) mantissa += `e${exponent >= 0 ? '+' : ''}${exponent}`
  }

  return sign + mantissa
}

describe('big upstream vectors', () => {

  for (const method of METHOD_NAMES) {

    it(method, () => {

      const result = runMethod(method)

      expect(result.failures, result.failures.join('\n\n')).toHaveLength(0)
      expect(result.passed).toBe(result.total)
      expect(result.total).toBeGreaterThan(0)
    })
  }

  it('aggregate total', () => {

    const results = METHOD_NAMES.map((method) => runMethod(method))

    const totalPassed = results.reduce((sum, result) => sum + result.passed, 0)
    const totalCount  = results.reduce((sum, result) => sum + result.total, 0)

    expect(totalPassed).toBe(totalCount)
    expect(totalCount).toBe(EXPECTED_TOTAL)
  }, 30000)
})

describe('toBigInt', () => {

  it('converts integer values', () => {

    expect(new Big('123456789012345678901234567890').toBigInt()).toBe(123456789012345678901234567890n)
    expect(new Big('-42').toBigInt()).toBe(-42n)
    expect(new Big('1e21').toBigInt()).toBe(1000000000000000000000n)
  })

  it('rejects non-integer values', () => {

    expect(() => new Big('1.5').toBigInt()).toThrow(/\[big\.js\]/)
  })
})

describe('in-place variants', () => {

  it('supports _set and copies source digits', () => {

    const x = new Big('0')
    const y = new Big('123.45')

    expect(x._set(y)).toBe(x)
    expect(x.toString()).toBe('123.45')

    y._add('1')
    expect(y.toString()).toBe('124.45')
    expect(x.toString()).toBe('123.45')

    expect(x._set(99n).toString()).toBe('99')
    expect(x._set('-10.5').toString()).toBe('-10.5')
  })

  it('supports _set with the same instance as the source', () => {

    const x = new Big('123.45')

    expect(x._set(x)).toBe(x)
    expect(x.toString()).toBe('123.45')
  })

  it('mutates arithmetic operations and returns the same instance', () => {

    const x = new Big('10')

    expect(x._plus('5')).toBe(x)
    expect(x.toString()).toBe('15')

    expect(x._sub('2')).toBe(x)
    expect(x.toString()).toBe('13')

    expect(x._mul('3')).toBe(x)
    expect(x.toString()).toBe('39')

    expect(x._div('3')).toBe(x)
    expect(x.toString()).toBe('13')

    expect(x._mod('5')).toBe(x)
    expect(x.toString()).toBe('3')
  })

  it('matches immutable variants for binary in-place methods with Big sources', () => {

    const cases = [
      { mutable: '_plus',  immutable: 'plus',  lhs: '1085376550', rhs: '-1080208057' },
      { mutable: '_add',   immutable: 'plus',  lhs: '-1085376550', rhs: '1080208057' },
      { mutable: '_minus', immutable: 'minus', lhs: '5.5', rhs: '-2.25' },
      { mutable: '_sub',   immutable: 'minus', lhs: '-2', rhs: '5' },
      { mutable: '_times', immutable: 'times', lhs: '1.25', rhs: '-4.8' },
      { mutable: '_mul',   immutable: 'times', lhs: '-12', rhs: '12' },
      { mutable: '_div',   immutable: 'div',   lhs: '-22', rhs: '7' },
      { mutable: '_div',   immutable: 'div',   lhs: '22', rhs: '-7' },
      { mutable: '_mod',   immutable: 'mod',   lhs: '-22', rhs: '7' },
      { mutable: '_mod',   immutable: 'mod',   lhs: '22', rhs: '-7' }
    ] as const

    for (const { mutable, immutable, lhs, rhs } of cases) {

      const x              = toMutableBig(lhs)
      const y              = new Big(rhs)
      const expected       = callMethod(toMutableBig(lhs), immutable, new Big(rhs)).toString()
      const yBefore        = y.toString()

      expect(callMethod(x, mutable, y)).toBe(x)
      expect(x.toString()).toBe(expected)
      expect(y.toString()).toBe(yBefore)
    }
  })

  it('matches immutable variants across randomized binary samples', () => {

    const next    = createDeterministicRandom(0x5eed1234)
    const methods = [
      { mutable: '_plus',  immutable: 'plus' },
      { mutable: '_minus', immutable: 'minus' },
      { mutable: '_times', immutable: 'times' },
      { mutable: '_div',   immutable: 'div' },
      { mutable: '_mod',   immutable: 'mod' }
    ] as const

    for (const { mutable, immutable } of methods) {
      for (let i = 0; i < 30; i++) {

        const lhs      = randomBigLiteral(next)
        const rhs      = randomBigLiteral(next, { nonZero: true })
        const x        = toMutableBig(lhs)
        const y        = new Big(rhs)
        const yBefore  = snapshotBig(y)
        const expected = callMethod(toMutableBig(lhs), immutable, new Big(rhs))

        expect(callMethod(x, mutable, y)).toBe(x)
        expectSameBig(x, expected)
        expectSameBig(y, yBefore)
      }
    }
  })

  it('supports self-source binary in-place methods', () => {

    const cases = [
      { mutable: '_plus',  immutable: 'plus',  value: '1.23' },
      { mutable: '_add',   immutable: 'plus',  value: '4.56' },
      { mutable: '_minus', immutable: 'minus', value: '1.23' },
      { mutable: '_sub',   immutable: 'minus', value: '4.56' },
      { mutable: '_times', immutable: 'times', value: '1.23' },
      { mutable: '_mul',   immutable: 'times', value: '4.56' },
      { mutable: '_div',   immutable: 'div',   value: '1.23' },
      { mutable: '_mod',   immutable: 'mod',   value: '4.56' }
    ] as const

    for (const { mutable, immutable, value } of cases) {

      const x        = toMutableBig(value)
      const expected = callMethod(toMutableBig(value), immutable, new Big(value)).toString()

      expect(callMethod(x, mutable, x)).toBe(x)
      expect(x.toString()).toBe(expected)
    }
  })

  it('supports unary in-place variants', () => {

    const x = new Big('-4')

    expect(x._abs()).toBe(x)
    expect(x.toString()).toBe('4')

    expect(x._neg()).toBe(x)
    expect(x.toString()).toBe('-4')
  })

  it('matches immutable variants for unary and rounding in-place methods', () => {

    const cases = [
      { mutable: '_abs',   immutable: 'abs',   value: '-4', args: [] },
      { mutable: '_neg',   immutable: 'neg',   value: '4', args: [] },
      { mutable: '_pow',   immutable: 'pow',   value: '2', args: [-3] },
      { mutable: '_prec',  immutable: 'prec',  value: '123.4567', args: [5, 1] },
      { mutable: '_round', immutable: 'round', value: '123.4567', args: [2, 2] },
      { mutable: '_sqrt',  immutable: 'sqrt',  value: '2', args: [] }
    ] as const

    for (const { mutable, immutable, value, args } of cases) {

      const x        = toMutableBig(value)
      const expected = callMethod(toMutableBig(value), immutable, ...args).toString()

      expect(callMethod(x, mutable, ...args)).toBe(x)
      expect(x.toString()).toBe(expected)
    }
  })

  it('matches rounding matrices across all rounding modes', () => {

    const roundCases = [
      { value: '2.5',  dp: 0,  expected: ['2', '3', '2', '3'] },
      { value: '25',   dp: -1, expected: ['20', '30', '20', '30'] },
      { value: '-25',  dp: -1, expected: ['-20', '-30', '-20', '-30'] }
    ] as const

    for (const { value, dp, expected } of roundCases) {
      for (const rm of [0, 1, 2, 3] as const) {

        const x = new Big(value)

        expect(x._round(dp, rm)).toBe(x)
        expect(x.toString()).toBe(expected[rm])
        expectSameBig(x, new Big(value).round(dp, rm))
      }
    }

    const precCases = [
      { value: '1.250',  sd: 2, expected: ['1.2', '1.3', '1.2', '1.3'] },
      { value: '-1.250', sd: 2, expected: ['-1.2', '-1.3', '-1.2', '-1.3'] }
    ] as const

    for (const { value, sd, expected } of precCases) {
      for (const rm of [0, 1, 2, 3] as const) {

        const x = new Big(value)

        expect(x._prec(sd, rm)).toBe(x)
        expect(x.toString()).toBe(expected[rm])
        expectSameBig(x, new Big(value).prec(sd, rm))
      }
    }
  })

  it('supports power and rounding in place', () => {

    const x = new Big('2')

    expect(x._pow(3)._sqrt()._round(2)._prec(2)).toBe(x)
    expect(x.toString()).toBe('2.8')
  })

  it('accepts bigint sources in in-place variants', () => {

    const x = new Big('1')

    x._add(2n)
    expect(x.toString()).toBe('3')
  })

  it('matches zero-sign behavior of immutable variants', () => {

    const cases = [
      { mutable: '_plus',  immutable: 'plus',  lhs: '-0', rhs: '-0' },
      { mutable: '_add',   immutable: 'plus',  lhs: '-0', rhs: '0' },
      { mutable: '_minus', immutable: 'minus', lhs: '-0', rhs: '0' },
      { mutable: '_sub',   immutable: 'minus', lhs: '-0', rhs: '-0' },
      { mutable: '_add',   immutable: 'plus',  lhs: '1', rhs: '-1' },
      { mutable: '_plus',  immutable: 'plus',  lhs: '-1', rhs: '1' },
      { mutable: '_mod',   immutable: 'mod',   lhs: '-5', rhs: '5' }
    ] as const

    for (const { mutable, immutable, lhs, rhs } of cases) {

      const x        = toMutableBig(lhs)
      const expected = callMethod(toMutableBig(lhs), immutable, new Big(rhs))

      expect(callMethod(x, mutable, new Big(rhs))).toBe(x)
      expectSameBig(x, expected)
      expect(isBigZero(x)).toBe(true)
    }
  })

  it('matches signed-zero and fast-path parity for division, modulo, and sqrt', () => {

    const binaryCases = [
      { mutable: '_div', immutable: 'div', lhs: '-0', rhs: '3' },
      { mutable: '_div', immutable: 'div', lhs: '-0', rhs: '-3' },
      { mutable: '_mod', immutable: 'mod', lhs: '-0', rhs: '3' },
      { mutable: '_mod', immutable: 'mod', lhs: '-2', rhs: '5' },
      { mutable: '_mod', immutable: 'mod', lhs: '2', rhs: '-5' }
    ] as const

    for (const { mutable, immutable, lhs, rhs } of binaryCases) {

      const x = toMutableBig(lhs)

      expect(callMethod(x, mutable, new Big(rhs))).toBe(x)
      expectSameBig(x, callMethod(toMutableBig(lhs), immutable, new Big(rhs)))
    }

    for (const value of ['-0', '0'] as const) {

      const x = new Big(value)

      expect(x._sqrt()).toBe(x)
      expectSameBig(x, new Big(value).sqrt())
    }
  })

  it('handles different-sign _add when equal exponents hide trailing zeros', () => {

    const x = new Big('1085376550')
    const y = new Big('-1080208057')
    const a = new Big('-1085376550')
    const b = new Big('1080208057')

    expect(x._add(y)).toBe(x)
    expect(x.toString()).toBe('5168493')
    expect(y.toString()).toBe('-1080208057')

    expect(a._add(b)).toBe(a)
    expect(a.toString()).toBe('-5168493')
    expect(b.toString()).toBe('1080208057')
  })

  it('allows _add to reuse the same instance as the source', () => {

    const x = new Big('1.23')

    expect(x._add(x)).toBe(x)
    expect(x.toString()).toBe('2.46')
  })

  it('handles decimal alignment and long carry or borrow chains', () => {

    const cases = [
      { mutable: '_add', immutable: 'plus',  lhs: '1.2300', rhs: '-1.2299', expected: '0.0001' },
      { mutable: '_add', immutable: 'plus',  lhs: '-1.2300', rhs: '1.2299', expected: '-0.0001' },
      { mutable: '_sub', immutable: 'minus', lhs: '0.001000', rhs: '0.000999', expected: '0.000001' },
      { mutable: '_sub', immutable: 'minus', lhs: '-0.001000', rhs: '-0.000999', expected: '-0.000001' },
      { mutable: '_add', immutable: 'plus',  lhs: '1000000000000', rhs: '-1', expected: '999999999999' },
      { mutable: '_sub', immutable: 'minus', lhs: '1000', rhs: '999', expected: '1' },
      { mutable: '_add', immutable: 'plus',  lhs: '1.0000000000001', rhs: '-0.9999999999999', expected: '2e-13' }
    ] as const

    for (const { mutable, immutable, lhs, rhs, expected } of cases) {

      const x            = toMutableBig(lhs)
      const immutableRef = callMethod(toMutableBig(lhs), immutable, new Big(rhs))

      expect(callMethod(x, mutable, new Big(rhs))).toBe(x)
      expect(x.toString()).toBe(expected)
      expectSameBig(x, immutableRef)
    }
  })

  it('preserves identity cases for self division and modulo', () => {

    const division = toMutableBig('-12.5')
    const modulo   = toMutableBig('-12.5')

    expect(division._div(division)).toBe(division)
    expectSameBig(division, new Big('-12.5').div('-12.5'))

    expect(modulo._mod(modulo)).toBe(modulo)
    expectSameBig(modulo, new Big('-12.5').mod('-12.5'))
  })

  it('supports sources from cloned constructors with isolated config', () => {

    const Big2        = Big()
    const previousDp  = Big.DP
    const previousRm  = Big.RM
    const previousDp2 = Big2.DP
    const previousRm2 = Big2.RM

    try {
      Big.DP = 2
      Big.RM = 0
      Big2.DP = 5
      Big2.RM = 3

      const setTarget = new Big('0')
      const setSource = new Big2('2.5')

      expect(setTarget._set(setSource)).toBe(setTarget)
      expect(setTarget.toString()).toBe('2.5')

      setSource._add('1')
      expect(setTarget.toString()).toBe('2.5')
      expect(setSource.toString()).toBe('3.5')

      const divBig = new Big('1')
      expect(divBig._div(new Big2('6')).toString()).toBe('0.16')
      expect(Big.DP).toBe(2)
      expect(Big.RM).toBe(0)
      expect(Big2.DP).toBe(5)
      expect(Big2.RM).toBe(3)

      const divBig2 = new Big2('1')
      expect(divBig2._div(new Big('6')).toString()).toBe('0.16667')
      expect(Big.DP).toBe(2)
      expect(Big.RM).toBe(0)
      expect(Big2.DP).toBe(5)
      expect(Big2.RM).toBe(3)

      const modBig2 = new Big2('10')
      expect(modBig2._mod(new Big('6')).toString()).toBe(new Big2('10').mod(new Big('6')).toString())
      expect(Big.DP).toBe(2)
      expect(Big.RM).toBe(0)
      expect(Big2.DP).toBe(5)
      expect(Big2.RM).toBe(3)
    } finally {
      Big.DP = previousDp
      Big.RM = previousRm
      Big2.DP = previousDp2
      Big2.RM = previousRm2
    }
  })

  it('applies strict-mode input rules to _set', () => {

    const previousStrict = Big.strict
    const x              = new Big('1')

    try {
      Big.strict = true

      expect(() => x._set(1)).toThrow(/\[big\.js\]/)
      expect(() => x._set(1n)).not.toThrow()
    } finally {
      Big.strict = previousStrict
    }
  })

  it('applies strict-mode input rules to arithmetic in-place variants', () => {

    const previousStrict = Big.strict
    const addTarget      = new Big('1')
    const divTarget      = new Big('6')
    const modTarget      = new Big('6')

    try {
      Big.strict = true

      expect(() => addTarget._add(1)).toThrow(/\[big\.js\]/)
      expect(() => divTarget._div(2)).toThrow(/\[big\.js\]/)
      expect(() => modTarget._mod(3)).toThrow(/\[big\.js\]/)

      expect(addTarget._add(1n).toString()).toBe('2')
      expect(divTarget._div(2n).toString()).toBe('3')
      expect(modTarget._mod(4n).toString()).toBe('2')
    } finally {
      Big.strict = previousStrict
    }
  })

  it('keeps paired in-place aliases wired to the same implementation', () => {

    const proto = Big.prototype as {
      _plus:                       unknown
      _add:                        unknown
      _minus:                      unknown
      _sub:                        unknown
      _times:                      unknown
      _mul:                        unknown
    }

    expect(proto._plus).toBe(proto._add)
    expect(proto._minus).toBe(proto._sub)
    expect(proto._times).toBe(proto._mul)
  })

  it('throws for invalid in-place inputs', () => {

    expect(() => new Big('1')._div(0)).toThrow(/\[big\.js\]/)
    expect(() => new Big('1')._mod(0)).toThrow(/\[big\.js\]/)
    expect(() => new Big('-1')._sqrt()).toThrow(/\[big\.js\]/)
    expect(() => new Big('2')._pow(1.5)).toThrow(/\[big\.js\]/)
    expect(() => new Big('2')._prec(0)).toThrow(/\[big\.js\]/)
    expect(() => new Big('2')._round(1.5)).toThrow(/\[big\.js\]/)
  })

  it('does not mutate the receiver when in-place operations throw', () => {

    const cases = [
      { value: '1', method: '_div', args: [0] },
      { value: '1', method: '_mod', args: [0] },
      { value: '-1', method: '_sqrt', args: [] },
      { value: '2', method: '_pow', args: [1.5] },
      { value: '2', method: '_prec', args: [0] },
      { value: '2', method: '_round', args: [1.5] }
    ] as const

    for (const { value, method, args } of cases) {

      const target   = toMutableBig(value)
      const snapshot = snapshotBig(target)

      expect(() => callMethod(target, method, ...args)).toThrow()
      expectSameBig(target, snapshot)
    }
  })

  it('restores Big config after _mod and _sqrt', () => {

    const previousDp = Big.DP
    const previousRm = Big.RM

    try {
      Big.DP = 11
      Big.RM = 2

      expect(new Big('10')._mod('3').toString()).toBe('1')
      expect(Big.DP).toBe(11)
      expect(Big.RM).toBe(2)

      expect(new Big('2')._sqrt().toString()).toBe(new Big('2').sqrt().toString())
      expect(Big.DP).toBe(11)
      expect(Big.RM).toBe(2)
    } finally {
      Big.DP = previousDp
      Big.RM = previousRm
    }
  })

  it('restores Big config when _mod and _sqrt fail internally', () => {

    const previousDp = Big.DP
    const previousRm = Big.RM
    const divRef     = Big.prototype.div

    try {
      Big.DP = 13
      Big.RM = 3
      Big.prototype.div = function (): Big {

        throw new Error('forced div failure')
      }

      expect(() => new Big('10')._mod('3')).toThrow('forced div failure')
      expect(Big.DP).toBe(13)
      expect(Big.RM).toBe(3)

      expect(() => new Big('2')._sqrt()).toThrow('forced div failure')
      expect(Big.DP).toBe(13)
      expect(Big.RM).toBe(3)
    } finally {
      Big.prototype.div = divRef
      Big.DP = previousDp
      Big.RM = previousRm
    }
  })

  it('supports documented pow, precision, and notation boundaries', () => {

    const previousNe = Big.NE
    const previousPe = Big.PE

    try {
      expect(new Big('1')._pow(1_000_000).toString()).toBe('1')
      expect(new Big('1')._pow(-1_000_000).toString()).toBe('1')
      expect(new Big('-1')._pow(999_999).toString()).toBe('-1')
      expect(() => new Big('1')._pow(1_000_001)).toThrow(/\[big\.js\]/)
      expect(() => new Big('1')._pow(-1_000_001)).toThrow(/\[big\.js\]/)

      const precise = new Big('1')
      const rounded = new Big('1')
      const coarse  = new Big('1')

      expect(precise._prec(1_000_000)).toBe(precise)
      expect(precise.toString()).toBe('1')

      expect(rounded._round(1_000_000)).toBe(rounded)
      expect(rounded.toString()).toBe('1')

      expect(coarse._round(-1_000_000)).toBe(coarse)
      expectSameBig(coarse, new Big('1').round(-1_000_000))

      expect(() => new Big('1')._prec(1_000_001)).toThrow(/\[big\.js\]/)
      expect(() => new Big('1')._round(1_000_001)).toThrow(/\[big\.js\]/)
      expect(() => new Big('1')._round(-1_000_001)).toThrow(/\[big\.js\]/)

      Big.NE = -3
      Big.PE = 2

      const large = new Big('99')
      const small = new Big('0.99')

      expect(large._mul('10').toString()).toBe('9.9e+2')
      expectSameBig(large, new Big('99').times('10'))

      expect(small._div('100').toString()).toBe('9.9e-3')
      expectSameBig(small, new Big('0.99').div('100'))
    } finally {
      Big.NE = previousNe
      Big.PE = previousPe
    }
  })

  it('does not delegate core in-place arithmetic to immutable variants', () => {

    const x = new Big('10') as Big & {
      plus:                       (n: string) => Big
      minus:                      (n: string) => Big
      times:                      (n: string) => Big
    }

    let plusCalls  = 0
    let minusCalls = 0
    let timesCalls = 0

    const plusRef  = x.plus
    const minusRef = x.minus
    const timesRef = x.times

    x.plus = ((n: string): Big => {
      ++plusCalls
      return plusRef.call(x, n)
    })
    x.minus = ((n: string): Big => {
      ++minusCalls
      return minusRef.call(x, n)
    })
    x.times = ((n: string): Big => {
      ++timesCalls
      return timesRef.call(x, n)
    })

    x._plus('5')
    x._minus('3')
    x._times('2')

    expect(plusCalls).toBe(0)
    expect(minusCalls).toBe(0)
    expect(timesCalls).toBe(0)
    expect(x.toString()).toBe('24')
  })
})
