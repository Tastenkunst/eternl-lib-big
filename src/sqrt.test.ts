import vm                     from 'node:vm'

import {
  describe,
  expect,
  it,
}                             from 'vitest'

import Big, {
  type RoundingMode,
}                             from './index'

const ROUNDING_MODES           = [0, 1, 2, 3] as const

// Integer-only oracle: compare the input with exact output points and midpoints.
const integerSqrt             = (value: bigint): bigint => {

  let low                     = 0n
  let high                    = value + 1n

  while (high - low > 1n) {

    const mid                 = (low + high) / 2n

    if (mid * mid <= value)    { low = mid }
    else                      { high = mid }
  }

  return low
}

const roundedRootUnits        = (numerator: bigint, denominator: bigint, rm: RoundingMode): bigint => {

  const floor                 = integerSqrt(numerator / denominator)

  if (floor * floor * denominator === numerator || rm === 0) { return floor }
  if (rm === 3)               { return floor + 1n }

  const midpointSquare        = (2n * floor + 1n) ** 2n * denominator
  const inputTimesFour        = 4n * numerator

  return inputTimesFour > midpointSquare
    || (inputTimesFour === midpointSquare && (rm === 1 || floor % 2n === 1n))
    ? floor + 1n : floor
}

// Cases adapted from MikeMcl/big.js#229, commit 1e24b93364f3c75ef9a3d84e45c22f9ff0029fa9.
describe.each(['sqrt', '_sqrt'] as const)('%s boundary regressions', (method) => {

  it.each([
    [0, 1, '2.249999999999999999', '1'],
    [0, 1, '2.25', '2'],
    [0, 1, '2.250000000000000001', '2'],
    [0, 2, '2.249999999999999999', '1'],
    [0, 2, '2.25', '2'],
    [0, 2, '6.249999999999999999', '2'],
    [0, 2, '6.25', '2'],
    [0, 2, '6.250000000000000001', '3'],
    [1, 1, '0.02249999999999999999', '0.1'],
    [1, 1, '0.0225', '0.2'],
    [1, 1, '0.02250000000000000001', '0.2']
  ] as const)('rounds DP=%i RM=%i input=%s to %s', (dp, rm, input, expected) => {

    const Ctor                = Big()

    Ctor.DP                   = dp
    Ctor.RM                   = rm
    Ctor.strict               = true

    const value               = new Ctor(input)
    const before              = value.toString()
    const result              = value[method]()

    expect(result.toString()).toBe(expected)
    expect(result === value).toBe(method === '_sqrt')
    expect(value.toString()).toBe(method === '_sqrt' ? expected : before)
    expect(Ctor.DP).toBe(dp)
    expect(Ctor.RM).toBe(rm)
    expect(Ctor.strict).toBe(true)
  })

  it('preserves large exact roots in every rounding mode', () => {

    const Ctor                = Big()
    const cases               = [
      ['10000000000000001400000000000000049', '100000000000000007'],
      [
        '1.0000000000000000000000000000000000000000006800000000000000000000000000000000000000001156e+88',
        '1.00000000000000000000000000000000000000000034e+44'
      ]
    ] as const

    Ctor.DP                   = 0
    Ctor.strict               = true

    for (const rm of ROUNDING_MODES) {

      Ctor.RM                 = rm

      for (const [input, expected] of cases) {

        expect(new Ctor(input)[method]().toString()).toBe(expected)
      }
    }
  })

  it('rounds across guard-digit boundaries and implicit leading zeroes', () => {

    const Ctor                = Big()
    const cases               = [
      [0, '1.018081', ['1', '1', '1', '2']],
      [0, '1.0201', ['1', '1', '1', '2']],
      [0, '2.1904', ['1', '1', '1', '2']],
      [0, '2.2201', ['1', '1', '1', '2']],
      [0, '2.2801', ['1', '2', '2', '2']],
      [0, '2.3104', ['1', '2', '2', '2']],
      [0, '3.956121', ['1', '2', '2', '2']],
      [0, '3.9601', ['1', '2', '2', '2']],
      [2, '0.00002304', ['0', '0', '0', '0.01']],
      [2, '0.000025', ['0', '0.01', '0', '0.01']],
      [2, '0.00002704', ['0', '0.01', '0.01', '0.01']],
      [2, '0.00000081', ['0', '0', '0', '0.01']],
      [2, '0.0000000081', ['0', '0', '0', '0.01']],
      [2, '1e-12', ['0', '0', '0', '0.01']],
      [2, '4e-20', ['0', '0', '0', '0.01']],
      [2, '0.00009999999999999999999999999999999999', ['0', '0.01', '0.01', '0.01']]
    ] as const

    for (const [dp, input, expected] of cases) {

      Ctor.DP                 = dp

      for (const rm of ROUNDING_MODES) {

        Ctor.RM               = rm
        expect(new Ctor(input)[method]().toString(), `DP=${dp} RM=${rm} input=${input}`).toBe(expected[rm])
      }
    }
  })

  it.each([0, 3] as const)('terminates for tiny inputs with RM=%i', (rm) => {

    const Ctor                = Big()

    Ctor.DP                   = 2
    Ctor.RM                   = rm

    const value               = new Ctor('2224423740881231361e-32')
    // Vitest timeouts cannot interrupt synchronous loops; the VM timeout can.
    const result              = vm.runInNewContext('value[method]()', { value, method }, { timeout: 1000 }) as Big

    expect(result.toString()).toBe(rm === 0 ? '0' : '0.01')
    expect(result === value).toBe(method === '_sqrt')
    expect(Ctor.DP).toBe(2)
    expect(Ctor.RM).toBe(rm)
  })

  it('handles extreme exponents without expanding power-of-ten coefficients', () => {

    const Ctor                = Big()
    const value               = new Ctor('1e1000000')
    const result              = vm.runInNewContext('value[method]()', { value, method }, { timeout: 1000 }) as Big

    expect(result.toString()).toBe('1e+500000')
    expect(result.c).toEqual([1])
    expect(new Ctor('9e-30')[method]().toString()).toBe('3e-15')
  })

  it('matches an independent BigInt oracle around exact roots and midpoint ties', () => {

    const Ctor                = Big()
    const scale               = 10n ** 24n
    const denominator         = scale * scale

    Ctor.strict               = true

    for (const dp of [0, 1, 2, 6, 20]) {

      Ctor.DP                 = dp

      for (const units of [0n, 1n, 2n, 99n, 100000000000000007n]) {
        for (const fraction of [0n, scale / 100n, 49n * scale / 100n, scale / 2n, 51n * scale / 100n, 99n * scale / 100n]) {

          const root          = units * scale + fraction

          for (const delta of [-1n, 0n, 1n]) {

            const numerator   = root * root + delta

            if (numerator < 0n) { continue }

            const input       = `${numerator}e-${48 + 2 * dp}`

            for (const rm of ROUNDING_MODES) {

              Ctor.RM         = rm

              const expected  = new Ctor(`${roundedRootUnits(numerator, denominator, rm)}e-${dp}`)

              expect(new Ctor(input)[method]().toString(), `DP=${dp} RM=${rm} input=${input}`).toBe(expected.toString())
            }
          }
        }
      }
    }
  })

  it('preserves signed zero and rejects negative inputs without mutation', () => {

    for (const input of ['0', '-0']) {

      const value             = new Big(input)
      const coefficient       = value.c
      const result            = value[method]()

      expect(result.s).toBe(value.s)
      expect(result.c).toEqual([0])
      expect(result === value).toBe(method === '_sqrt')
      expect(result.c === coefficient).toBe(method === '_sqrt')
    }

    const value               = new Big('-1')

    expect(() => value[method]()).toThrow('[big.js] No square root')
    expect(value.toString()).toBe('-1')
  })

  it('restores constructor precision and leaves the receiver unchanged on division failure', () => {

    const Ctor                = Big()

    Ctor.DP                   = 13
    Ctor.RM                   = 3

    const value               = new Ctor('2')

    value.div                 = () => { throw new Error('forced div failure') }

    expect(() => value[method]()).toThrow('forced div failure')
    expect(value.toString()).toBe('2')
    expect(Ctor.DP).toBe(13)
    expect(Ctor.RM).toBe(3)
  })
})
