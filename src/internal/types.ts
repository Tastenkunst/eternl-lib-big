import {
  type BigSource,
  type Comparison,
  type RoundingMode,
}                             from '../index'

export type InternalSign      = 1 | -1
export type InternalDigits    = number[]
export type InternalSource    = BigSource | InternalBig

export interface InternalBig extends InternalBigProto {
  c:                             InternalDigits
  e:                             number
  s:                             InternalSign
  constructor:                   InternalBigConstructor
}

export interface InternalBigConstructor {
  ():                            InternalBigConstructor
  (value: InternalSource):       InternalBig
  new (value: InternalSource):   InternalBig
  DP:                            number
  RM:                            RoundingMode
  NE:                            number
  PE:                            number
  strict:                        boolean
  roundDown:                     0
  roundHalfUp:                   1
  roundHalfEven:                 2
  roundUp:                       3
  prototype:                     InternalBigProto
}

export interface InternalBigProto {
  abs(this: InternalBig):        InternalBig
  _abs(this: InternalBig):       InternalBig
  _set(this: InternalBig, y: InternalSource): InternalBig
  cmp(this: InternalBig, y: InternalSource): Comparison
  div(this: InternalBig, y: InternalSource): InternalBig
  _div(this: InternalBig, y: InternalSource): InternalBig
  eq(this: InternalBig, y: InternalSource): boolean
  gt(this: InternalBig, y: InternalSource): boolean
  gte(this: InternalBig, y: InternalSource): boolean
  lt(this: InternalBig, y: InternalSource): boolean
  lte(this: InternalBig, y: InternalSource): boolean
  minus(this: InternalBig, y: InternalSource): InternalBig
  sub(this: InternalBig, y: InternalSource): InternalBig
  _minus(this: InternalBig, y: InternalSource): InternalBig
  _sub(this: InternalBig, y: InternalSource): InternalBig
  mod(this: InternalBig, y: InternalSource): InternalBig
  _mod(this: InternalBig, y: InternalSource): InternalBig
  neg(this: InternalBig):        InternalBig
  _neg(this: InternalBig):       InternalBig
  plus(this: InternalBig, y: InternalSource): InternalBig
  add(this: InternalBig, y: InternalSource): InternalBig
  _plus(this: InternalBig, y: InternalSource): InternalBig
  _add(this: InternalBig, y: InternalSource): InternalBig
  pow(this: InternalBig, n: number): InternalBig
  _pow(this: InternalBig, n: number): InternalBig
  prec(this: InternalBig, sd: number, rm?: RoundingMode): InternalBig
  _prec(this: InternalBig, sd: number, rm?: RoundingMode): InternalBig
  round(this: InternalBig, dp?: number, rm?: RoundingMode): InternalBig
  _round(this: InternalBig, dp?: number, rm?: RoundingMode): InternalBig
  sqrt(this: InternalBig):       InternalBig
  _sqrt(this: InternalBig):      InternalBig
  times(this: InternalBig, y: InternalSource): InternalBig
  mul(this: InternalBig, y: InternalSource): InternalBig
  _times(this: InternalBig, y: InternalSource): InternalBig
  _mul(this: InternalBig, y: InternalSource): InternalBig
  toExponential(this: InternalBig, dp?: number, rm?: RoundingMode): string
  toFixed(this: InternalBig, dp?: number, rm?: RoundingMode): string
  toJSON(this: InternalBig):     string
  toString(this: InternalBig):   string
  toNumber(this: InternalBig):   number
  toBigInt(this: InternalBig):   bigint
  toPrecision(this: InternalBig, sd?: number, rm?: RoundingMode): string
  valueOf(this: InternalBig):    string
  [symbolKey: symbol]:           ((this: InternalBig) => string) | undefined
}
