import { type RoundingMode }  from './index'
import { type InternalBig }   from './internal/types'

type Round                    = (value: InternalBig, digits: number, mode: RoundingMode) => InternalBig
type Stringify                = (value: InternalBig, exponential: boolean, nonzero: boolean) => string

// Adapted from MikeMcl/big.js#229, commit 1e24b93364f3c75ef9a3d84e45c22f9ff0029fa9.
// Keep the receiver unchanged until its caller chooses to commit the result.
export const sqrt             = (x: InternalBig, round: Round, stringify: Stringify): InternalBig => {

  const Big                   = x.constructor

  if (!x.c[0])                { return new Big(x) }
  if (x.s < 0)                { throw Error('[big.js] No square root') }

  const half                  = new Big('0.5')
  const dp                    = Big.DP
  let e                       = x.e
  let estimate                = Math.sqrt(+stringify(x, true, true))
  let r: InternalBig
  let t: InternalBig

  // Re-estimate when Math.sqrt underflows or overflows, then adjust the exponent.
  if (estimate === 0 || estimate === Infinity) {

    let coefficient           = x.c.join('')

    if (!((coefficient.length + e) & 1)) { coefficient += '0' }

    estimate                  = Math.sqrt(+coefficient)
    e                         = ((e + 1) / 2 | 0) - ((e < 0 || (e & 1) !== 0) ? 1 : 0)

    if (estimate === Infinity) {

      r                       = new Big('5e' + e)
    }

    else {

      coefficient             = estimate.toExponential()
      r                       = new Big(coefficient.slice(0, coefficient.indexOf('e') + 1) + e)
    }
  }

  else {

    r                         = new Big(estimate + '')
  }

  Big.DP                      = dp + 4
  // Negative slice indices can prevent convergence for tiny inputs.
  e                           = Math.max(0, r.e + Big.DP)

  try {

    do {

      t                       = r
      r                       = half.times(t.plus(x.div(t)))
    } while (t.c.slice(0, e).join('') !== r.c.slice(0, e).join(''))
  }

  finally {

    Big.DP                    = dp
  }

  // Matching convergence digits bound the error to less than 0.0031 output units.
  // Two guard digits identify estimates safely away from a rounding boundary.
  const digits                = dp + r.e + 1
  const rm                    = Big.RM

  if (t.e === r.e && digits + 3 <= e) {

    const guard               = (r.c[digits] || 0) * 10 + (r.c[digits + 1] || 0)

    if (rm === 1 || rm === 2 ? guard < 49 || guard > 50 : guard > 0 && guard < 99) {

      return round(r, digits, rm)
    }
  }

  // Locate the exact adjacent output points when the estimate is ambiguous.
  const unit                  = new Big('1e-' + dp)
  let comparison: number

  r                           = round(r, digits, rm)

  while ((comparison = r.times(r).cmp(x)) > 0) {

    r                         = r.minus(unit)
  }

  if (!comparison)           { return r }

  t                           = r.plus(unit)

  while ((comparison = t.times(t).cmp(x)) <= 0) {

    r                         = t

    if (!comparison)         { return r }

    t                         = r.plus(unit)
  }

  if (rm === 0)              { return r }
  if (rm === 3)              { return t }

  const midpoint              = r.plus(unit.times(half))

  comparison                  = midpoint.times(midpoint).cmp(x)

  return comparison > 0 ? r : comparison < 0 ? t : round(midpoint, dp + midpoint.e + 1, rm)
}
