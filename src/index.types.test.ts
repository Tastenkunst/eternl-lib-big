import Big, {
  type BigInstance,
  type BigSource,
  type RoundingMode,
}                             from './index'

const fromBigint: BigInstance    = new Big(1n)
const fromString: BigInstance    = Big('1.23')
const fromNumber: BigInstance    = new Big(7)
const fromBig: BigInstance       = new Big(fromString)

const Big2                       = Big()
const cloneValue: BigInstance    = new Big2('1')
const cloneDp: number            = Big2.DP

const acceptsSource = (value: BigSource): BigInstance => {

  return new Big(value)
}

acceptsSource(1)
acceptsSource('2')
acceptsSource(3n)
acceptsSource(fromBig)

const mode: RoundingMode         = 2
cloneValue.round(2, mode)
cloneValue._set(5n)
cloneValue._add(1n)._times('2')._round(2, mode)
const asBigInt: bigint           = cloneValue.toBigInt()

Big.strict = true
new Big(1)
new Big('1')
new Big(1n)
new Big(fromBig)

// @ts-expect-error Invalid constructor source shape.
new Big({ value: '1' })

// @ts-expect-error Invalid rounding mode literal.
cloneValue.round(2, 4)

// @ts-expect-error Invalid rounding mode literal for in-place variant.
cloneValue._round(2, 4)

// @ts-expect-error Clone constructor source must still be BigSource.
new Big2({ value: 1 })

// Keep file as a module.
export {}
