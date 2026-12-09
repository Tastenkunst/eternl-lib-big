import {
  type InternalBig,
  type InternalBigConstructor,
  type InternalBigProto,
  type InternalDigits,
  type InternalSign,
  type InternalSource,
}                             from './internal/types'
import { sqrt }               from './sqrt'

declare namespace Big {
    type BigSource = number | string | bigint | Big;

    /**
     * GT = 1, EQ = 0, LT = -1
     */
    type Comparison = -1 | 0 | 1;

    /**
     * RoundDown = 0, RoundHalfUp = 1, RoundHalfEven = 2, RoundUp = 3
     */
    type RoundingMode = 0 | 1 | 2 | 3;

    interface BigConstructor {
        /**
         * Returns a new instance of a Big number object
         *
         * String values may be in exponential, as well as normal (non-exponential) notation.
         * There is no limit to the number of digits of a string value (other than that of Javascript's maximum array size), but the largest recommended exponent magnitude is 1e+6.
         * Infinity, NaN and hexadecimal literal strings, e.g. '0xff', are not valid.
         * String values in octal literal form will be interpreted as decimals, e.g. '011' is 11, not 9.
         *
         * @throws `NaN` on an invalid value.
         */
        new(value: BigSource): Big;

        /**
         * Returns a new instance of a Big number object
         *
         * String values may be in exponential, as well as normal (non-exponential) notation.
         * There is no limit to the number of digits of a string value (other than that of Javascript's maximum array size), but the largest recommended exponent magnitude is 1e+6.
         * Infinity, NaN and hexadecimal literal strings, e.g. '0xff', are not valid.
         * String values in octal literal form will be interpreted as decimals, e.g. '011' is 11, not 9.
         *
         * @throws `NaN` on an invalid value.
         */
        (value: BigSource): Big;

        /**
         * Create an additional Big number constructor
         *
         * Values created with the returned constructor will have a separate set of configuration values.
         * This can be used to create Big objects with different DP and RM values.
         * Big numbers created by different constructors can be used together in operations, and it is the DP and RM setting of the Big number that an operation is called upon that will apply.
         * In the interest of memory efficiency, all Big number constructors share the same prototype object,
         * so while the DP and RM (and other own properties) of a constructor are isolated and untouchable by another, its prototype methods are not.
         */
        (): BigConstructor;

        /**
         * The maximum number of decimal places of the results of operations involving division.
         * It is relevant only to the div and sqrt methods, and the pow method when the exponent is negative.
         *
         * 0 to 1e+6 inclusive
         * Default value: 20
         */
        DP: number;
        /**
         * The rounding mode used in the above operations and by round, toExponential, toFixed and toPrecision.
         * Default value: 1
         */
        RM: number;
        /**
         * The negative exponent value at and below which toString returns exponential notation.
         *
         * -1e+6 to 0 inclusive
         * Default value: -7
         */
        NE: number;
        /**
         * The positive exponent value at and above which toString returns exponential notation.
         *
         * 0 to 1e+6 inclusive
         * Default value: 21
         */
        PE: number;
        /**
         * When set to true, an error will be thrown if a primitive number is passed to the Big constructor,
         * or if valueOf is called, or if toNumber is called on a Big which cannot be converted to a primitive number without a loss of precision.
         *
         * true|false
         * Default value: false
         */
        strict: boolean;

        /** Readonly rounding modes */

        /**
         * Rounds towards zero.
         * I.e. truncate, no rounding.
         */
        readonly roundDown: 0;
        /**
         * Rounds towards nearest neighbour.
         * If equidistant, rounds away from zero.
         */
        readonly roundHalfUp: 1;
        /**
         * Rounds towards nearest neighbour.
         * If equidistant, rounds towards even neighbour.
         */
        readonly roundHalfEven: 2;
        /**
         * Rounds away from zero.
         */
        readonly roundUp: 3;

        readonly Big: BigConstructor;
    }

    interface Big {
        /** Returns a Big number whose value is the absolute value, i.e. the magnitude, of this Big number. */
        abs(): Big;
        /**
         * Returns a Big number whose value is the value of this Big number plus n - alias for .plus().
         *
         * @throws `NaN` if n is invalid.
         */
        add(n: BigSource): Big;
        /**
         * Compare the values.
         *
         * @throws `NaN` if n is invalid.
         */
        cmp(n: BigSource): Comparison;
        /**
         * Returns a Big number whose value is the value of this Big number divided by n.
         *
         * If the result has more fraction digits than is specified by Big.DP, it will be rounded to Big.DP decimal places using rounding mode Big.RM.
         *
         * @throws `NaN` if n is invalid.
         * @throws `±Infinity` on division by zero.
         * @throws `NaN` on division of zero by zero.
         */
        div(n: BigSource): Big;
        /**
         * Returns true if the value of this Big equals the value of n, otherwise returns false.
         *
         * @throws `NaN` if n is invalid.
         */
        eq(n: BigSource): boolean;
        /**
         * Returns true if the value of this Big is greater than the value of n, otherwise returns false.
         *
         * @throws `NaN` if n is invalid.
         */
        gt(n: BigSource): boolean;
        /**
         * Returns true if the value of this Big is greater than or equal to the value of n, otherwise returns false.
         *
         * @throws `NaN` if n is invalid.
         */
        gte(n: BigSource): boolean;
        /**
         * Returns true if the value of this Big is less than the value of n, otherwise returns false.
         *
         * @throws `NaN` if n is invalid.
         */
        lt(n: BigSource): boolean;
        /**
         * Returns true if the value of this Big is less than or equal to the value of n, otherwise returns false.
         *
         * @throws `NaN` if n is invalid.
         */
        lte(n: BigSource): boolean;
        /**
         * Returns a Big number whose value is the value of this Big number minus n.
         *
         * @throws `NaN` if n is invalid.
         */
        minus(n: BigSource): Big;
        /**
         * Returns a Big number whose value is the value of this Big number modulo n, i.e. the integer remainder of dividing this Big number by n.
         *
         * The result will have the same sign as this Big number, and it will match that of Javascript's % operator (within the limits of its precision) and BigDecimal's remainder method.
         *
         * @throws `NaN` if n is negative or otherwise invalid.
         */
        mod(n: BigSource): Big;
        /**
         * Returns a Big number whose value is the value of this Big number times n - alias for .times().
         *
         * @throws `NaN` if n is invalid.
         */
        mul(n: BigSource): Big;
        /**
         * Return a new Big whose value is the value of this Big negated.
         */
        neg(): Big;
        /** Mutates this Big to its absolute value and returns this instance. */
        _abs(): Big;
        /** Mutates this Big to its negated value and returns this instance. */
        _neg(): Big;
        /**
         * Returns a Big number whose value is the value of this Big number plus n.
         *
         * @throws `NaN` if n is invalid.
         */
        plus(n: BigSource): Big;
        /** Mutates this Big to the provided source value and returns this instance. */
        _set(n: BigSource): Big;
        /** In-place alias for plus. */
        _plus(n: BigSource): Big;
        /** In-place alias for plus. */
        _add(n: BigSource): Big;
        /** In-place alias for minus. */
        _minus(n: BigSource): Big;
        /** In-place alias for minus. */
        _sub(n: BigSource): Big;
        /** In-place alias for times. */
        _times(n: BigSource): Big;
        /** In-place alias for times. */
        _mul(n: BigSource): Big;
        /** In-place variant of div. */
        _div(n: BigSource): Big;
        /** In-place variant of mod. */
        _mod(n: BigSource): Big;
        /**
         * Returns a Big number whose value is the value of this Big number raised to the power exp.
         *
         * If exp is negative and the result has more fraction digits than is specified by Big.DP, it will be rounded to Big.DP decimal places using rounding mode Big.RM.
         *
         * @param exp The power to raise the number to, -1e+6 to 1e+6 inclusive
         * @throws `!pow!` if exp is invalid.
         *
         * Note: High value exponents may cause this method to be slow to return.
         */
        pow(exp: number): Big;
        /** In-place variant of pow. */
        _pow(exp: number): Big;
        /**
         * Return a new Big whose value is the value of this Big rounded to a maximum precision of sd
         * significant digits using rounding mode rm, or Big.RM if rm is not specified.
         *
         * @param sd Significant digits: integer, 1 to MAX_DP inclusive.
         * @param rm Rounding mode: 0 (down), 1 (half-up), 2 (half-even) or 3 (up).
         * @throws `!prec!` if sd is invalid.
         * @throws `!Big.RM!` if rm is invalid.
         */
        prec(sd: number, rm?: RoundingMode): Big;
        /** In-place variant of prec. */
        _prec(sd: number, rm?: RoundingMode): Big;
        /**
         * Returns a Big number whose value is the value of this Big number rounded using rounding mode rm to a maximum of dp decimal places.
         *
         * @param dp Decimal places, 0 to 1e+6 inclusive
         * @param rm Rounding mode: 0 (down), 1 (half-up), 2 (half-even) or 3 (up).
         * @throws `!round!` if dp is invalid.
         * @throws `!Big.RM!` if rm is invalid.
         */
        round(dp?: number, rm?: RoundingMode): Big;
        /** In-place variant of round. */
        _round(dp?: number, rm?: RoundingMode): Big;
        /**
         * Returns a Big number whose value is the square root of this Big number.
         *
         * If the result has more fraction digits than is specified by Big.DP, it will be rounded to Big.DP decimal places using rounding mode Big.RM.
         *
         * @throws `NaN` if this Big number is negative.
         */
        sqrt(): Big;
        /** In-place variant of sqrt. */
        _sqrt(): Big;
        /**
         * Returns a Big number whose value is the value of this Big number minus n - alias for .minus().
         *
         * @throws `NaN` if n is invalid.
         */
        sub(n: BigSource): Big;
        /**
         * Returns a Big number whose value is the value of this Big number times n.
         *
         * @throws `NaN` if n is invalid.
         */
        times(n: BigSource): Big;
        /**
         * Returns a string representing the value of this Big number in exponential notation to a fixed number of decimal places dp.
         *
         * If the value of this Big number in exponential notation has more digits to the right of the decimal point than is specified by dp,
         * the return value will be rounded to dp decimal places using rounding mode Big.RM.
         *
         * If the value of this Big number in exponential notation has fewer digits to the right of the decimal point than is specified by dp, the return value will be appended with zeros accordingly.
         *
         * If dp is omitted, or is null or undefined, the number of digits after the decimal point defaults to the minimum number of digits necessary to represent the value exactly.
         *
         * @param dp Decimal places, 0 to 1e+6 inclusive
         * @param rm Rounding mode: 0 (down), 1 (half-up), 2 (half-even) or 3 (up).
         * @throws `!toFix!` if dp is invalid.
         */
        toExponential(dp?: number, rm?: RoundingMode): string;
        /**
         * Returns a string representing the value of this Big number in normal notation to a fixed number of decimal places dp.
         *
         * If the value of this Big number in normal notation has more digits to the right of the decimal point than is specified by dp,
         * the return value will be rounded to dp decimal places using rounding mode Big.RM.
         *
         * If the value of this Big number in normal notation has fewer fraction digits then is specified by dp, the return value will be appended with zeros accordingly.
         *
         * Unlike Number.prototype.toFixed, which returns exponential notation if a number is greater or equal to 1021, this method will always return normal notation.
         *
         * If dp is omitted, or is null or undefined, then the return value is simply the value in normal notation.
         * This is also unlike Number.prototype.toFixed, which returns the value to zero decimal places.
         *
         * @param dp Decimal places, 0 to 1e+6 inclusive
         * @param rm Rounding mode: 0 (down), 1 (half-up), 2 (half-even) or 3 (up).
         * @throws `!toFix!` if dp is invalid.
         */
        toFixed(dp?: number, rm?: RoundingMode): string;
        /**
         * Returns a string representing the value of this Big number to the specified number of significant digits sd.
         *
         * If the value of this Big number has more digits than is specified by sd, the return value will be rounded to sd significant digits using rounding mode Big.RM.
         *
         * If the value of this Big number has fewer digits than is specified by sd, the return value will be appended with zeros accordingly.
         *
         * If sd is less than the number of digits necessary to represent the integer part of the value in normal notation, then exponential notation is used.
         *
         * If sd is omitted, or is null or undefined, then the return value is the same as .toString().
         *
         * @param sd Significant digits, 1 to 1e+6 inclusive
         * @param rm Rounding mode: 0 (down), 1 (half-up), 2 (half-even) or 3 (up).
         * @throws `!toPre!` if sd is invalid.
         */
        toPrecision(sd?: number, rm?: RoundingMode): string;
        /**
         * Returns a string representing the value of this Big number.
         *
         * If this Big number has a positive exponent that is equal to or greater than 21, or a negative exponent equal to or less than -7, then exponential notation is returned.
         *
         * The point at which toString returns exponential rather than normal notation can be adjusted by changing
         * the value of Big.E_POS and Big.E_NEG. By default, Big numbers correspond to Javascript's number type in this regard.
         */
        toString(): string;
        /**
         * Returns a primitive number representing the value of this Big number.
         *
         * If Big.strict is true an error will be thrown if toNumber is called on a Big number which cannot be converted to a primitive number without a loss of precision.
         *
         * @since 6.0
         */
        toNumber(): number;
        /**
         * Returns a primitive bigint representing the value of this Big number.
         *
         * @throws if this Big number is not an integer.
         */
        toBigInt(): bigint;
        /**
         * Returns a string representing the value of this Big number.
         *
         * If this Big number has a positive exponent that is equal to or greater than 21, or a negative exponent equal to or less than -7, then exponential notation is returned.
         *
         * The point at which toString returns exponential rather than normal notation can be adjusted by changing
         * the value of Big.E_POS and Big.E_NEG. By default, Big numbers correspond to Javascript's number type in this regard.
         */
        valueOf(): string;
        /**
         * Returns a string representing the value of this Big number.
         *
         * If this Big number has a positive exponent that is equal to or greater than 21, or a negative exponent equal to or less than -7, then exponential notation is returned.
         *
         * The point at which toString returns exponential rather than normal notation can be adjusted by changing
         * the value of Big.E_POS and Big.E_NEG. By default, Big numbers correspond to Javascript's number type in this regard.
         */
        toJSON(): string;
        /**
         * Returns an array of single digits
         */
        c: number[];
        /**
         * Returns the exponent, Integer, -1e+6 to 1e+6 inclusive
         */
        e: number;
        /**
         * Returns the sign, -1 or 1
         */
        s: number;
    }
}

type Big = Big.Big
type BigConstructor = Big.BigConstructor

export type BigSource = Big.BigSource
export type Comparison = Big.Comparison
export type RoundingMode = Big.RoundingMode
export type BigInstance = Big

/*
 *  big.js v7.0.1
 *  A small, fast, easy-to-use library for arbitrary-precision decimal arithmetic.
 *  Copyright (c) 2025 Michael Mclaughlin
 *  https://github.com/MikeMcl/big.js/LICENCE.md
 */


/************************************** EDITABLE DEFAULTS *****************************************/


  // The default values below must be integers within the stated ranges.

  /*
   * The maximum number of decimal places (DP) of the results of operations involving division:
   * div and sqrt, and pow with negative exponents.
   */
var DP = 20,          // 0 to MAX_DP

  /*
   * The rounding mode (RM) used when rounding to the above decimal places.
   *
   *  0  Towards zero (i.e. truncate, no rounding).       (ROUND_DOWN)
   *  1  To nearest neighbour. If equidistant, round up.  (ROUND_HALF_UP)
   *  2  To nearest neighbour. If equidistant, to even.   (ROUND_HALF_EVEN)
   *  3  Away from zero.                                  (ROUND_UP)
   */
  RM = 1 as RoundingMode,   // 0, 1, 2 or 3

  // The maximum value of DP and Big.DP.
  MAX_DP = 1E6,       // 0 to 1000000

  // The maximum magnitude of the exponent argument to the pow method.
  MAX_POWER = 1E6,    // 1 to 1000000

  /*
   * The negative exponent (NE) at and beneath which toString returns exponential notation.
   * (JavaScript numbers: -7)
   * -1000000 is the minimum recommended exponent value of a Big.
   */
  NE = -7,            // 0 to -1000000

  /*
   * The positive exponent (PE) at and above which toString returns exponential notation.
   * (JavaScript numbers: 21)
   * 1000000 is the maximum recommended exponent value of a Big, but this limit is not enforced.
   */
  PE = 21,            // 0 to 1000000

  /*
   * When true, an error will be thrown if a primitive number is passed to the Big constructor,
   * or if valueOf is called, or if toNumber is called on a Big which cannot be converted to a
   * primitive number without a loss of precision.
   */
  STRICT = false,     // true or false


/**************************************************************************************************/


  // Error messages.
  NAME = '[big.js] ',
  INVALID = NAME + 'Invalid ',
  INVALID_DP = INVALID + 'decimal places',
  INVALID_RM = INVALID + 'rounding mode',
  DIV_BY_ZERO = NAME + 'Division by zero',

  // The shared prototype object.
  P = {} as unknown as InternalBigProto,
  UNDEFINED = void 0,
  NUMERIC = /^-?(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i;

const SOURCE_BUFFER: InternalDigits = []
let SOURCE_C: InternalDigits = SOURCE_BUFFER
let SOURCE_E = 0
let SOURCE_S: InternalSign = 1


/*
 * Create and return a Big constructor.
 */
function _Big_(): InternalBigConstructor {

  /*
   * The Big constructor and exported function.
   * Create and return a new instance of a Big number object.
   *
   * n {number|string|Big} A numeric value.
   */
  function Big(this: unknown, n?: InternalSource): InternalBig | InternalBigConstructor | void {
    const Ctor = Big as unknown as InternalBigConstructor
    const x = this as unknown

    // Enable constructor usage without new.
    if (!(x instanceof Ctor)) {
      return n === UNDEFINED && arguments.length === 0 ? _Big_() : new Ctor(n as InternalSource);
    }

    const instance = x as InternalBig

    // Duplicate.
    if (n instanceof Ctor) {
      instance.s = n.s;
      instance.e = n.e;
      instance.c = n.c.slice();
    } else {
      let value = n

      if (typeof value !== 'string') {
        if (Ctor.strict === true && typeof value !== 'bigint') {
          throw TypeError(INVALID + 'value');
        }

        // Minus zero?
        value = value === 0 && 1 / value < 0 ? '-0' : String(value);
      }

      parse(instance, value);
    }

    // Retain a reference to this Big constructor.
    // Shadow Big.prototype.constructor which points to Object.
    instance.constructor = Ctor;
  }

  const Ctor = Big as unknown as InternalBigConstructor

  Ctor.prototype = P;
  Ctor.DP = DP;
  Ctor.RM = RM;
  Ctor.NE = NE;
  Ctor.PE = PE;
  Ctor.strict = STRICT;
  Ctor.roundDown = 0;
  Ctor.roundHalfUp = 1;
  Ctor.roundHalfEven = 2;
  Ctor.roundUp = 3;

  return Ctor;
}

function negateSign(s: InternalSign): InternalSign {
  return s === 1 ? -1 : 1;
}

function mutateFrom(x: InternalBig, y: InternalBig): InternalBig {
  x.c = y.c;
  x.e = y.e;
  x.s = y.s;
  return x;
}


/*
 * Parse the number or string value passed to a Big constructor.
 *
 * x {Big} A Big number instance.
 * n {number|string} A numeric value.
 */
function parse(x: InternalBig, n: string): InternalBig {
  var e, i, nl;

  if (!NUMERIC.test(n)) {
    throw Error(INVALID + 'number');
  }

  // Determine sign.
  x.s = n.charAt(0) == '-' ? (n = n.slice(1), -1) : 1;

  // Decimal point?
  if ((e = n.indexOf('.')) > -1) n = n.replace('.', '');

  // Exponential form?
  if ((i = n.search(/e/i)) > 0) {

    // Determine exponent.
    if (e < 0) e = i;
    e += +n.slice(i + 1);
    n = n.substring(0, i);
  } else if (e < 0) {

    // Integer.
    e = n.length;
  }

  nl = n.length;

  // Determine leading zeros.
  for (i = 0; i < nl && n.charAt(i) == '0';) ++i;

  if (i == nl) {

    // Zero.
    x.c = [x.e = 0];
  } else {

    // Determine trailing zeros.
    for (; nl > 0 && n.charAt(--nl) == '0';);
    x.e = e - i - 1;
    x.c = [];

    // Convert string to array of digits without leading/trailing zeros.
    for (e = 0; i <= nl;) x.c[e++] = +n.charAt(i++);
  }

  return x;
}

function isInternalBigSource(value: InternalSource): value is InternalBig {
  return typeof value === 'object'
}

function parseSourceString(n: string): void {
  let e: number
  let i: number
  let nl: number

  if (!NUMERIC.test(n)) {
    throw Error(INVALID + 'number')
  }

  SOURCE_S = n.charAt(0) == '-' ? (n = n.slice(1), -1) : 1

  if ((e = n.indexOf('.')) > -1) n = n.replace('.', '')

  if ((i = n.search(/e/i)) > 0) {
    if (e < 0) e = i
    e += +n.slice(i + 1)
    n = n.substring(0, i)
  } else if (e < 0) {
    e = n.length
  }

  nl = n.length

  for (i = 0; i < nl && n.charAt(i) == '0';) ++i

  if (i == nl) {
    SOURCE_E = 0
    SOURCE_C = SOURCE_BUFFER
    SOURCE_C.length = 1
    SOURCE_C[0] = 0
    return
  }

  for (; nl > 0 && n.charAt(--nl) == '0';);

  SOURCE_E = e - i - 1
  SOURCE_C = SOURCE_BUFFER
  SOURCE_C.length = 0

  for (e = 0; i <= nl;) SOURCE_C[e++] = +n.charAt(i++)
}

function loadSourceParts(Big: InternalBigConstructor, value: InternalSource): void {
  if (isInternalBigSource(value)) {
    SOURCE_C = value.c
    SOURCE_E = value.e
    SOURCE_S = value.s
    return
  }

  let n = value

  if (typeof n !== 'string') {
    if (Big.strict === true && typeof n !== 'bigint') {
      throw TypeError(INVALID + 'value')
    }

    n = n === 0 && 1 / n < 0 ? '-0' : String(n)
  }

  parseSourceString(n)
}


/*
 * Round Big x to a maximum of sd significant digits using rounding mode rm.
 *
 * x {Big} The Big to round.
 * sd {number} Significant digits: integer, 0 to MAX_DP inclusive.
 * rm {number} Rounding mode: 0 (down), 1 (half-up), 2 (half-even) or 3 (up).
 * [more] {boolean} Whether the result of division was truncated.
 */
function round(x: InternalBig, sd: number, rm?: RoundingMode, more?: boolean): InternalBig {
  var xc = x.c;
  var d0 = xc[0] ?? 0;

  if (rm === UNDEFINED) rm = x.constructor.RM;
  if (rm !== 0 && rm !== 1 && rm !== 2 && rm !== 3) {
    throw Error(INVALID_RM);
  }

  if (sd < 1) {
    more =
      rm === 3 && (more || !!xc[0]) || sd === 0 && (
      rm === 1 && d0 >= 5 ||
      rm === 2 && (d0 > 5 || d0 === 5 && (more || xc[1] !== UNDEFINED))
    );

    xc.length = 1;

    if (more) {

      // 1, 0.1, 0.01, 0.001, 0.0001 etc.
      x.e = x.e - sd + 1;
      xc[0] = 1;
    } else {

      // Zero.
      xc[0] = x.e = 0;
    }
  } else if (sd < xc.length) {
    d0 = xc[sd] ?? 0;

    // xc[sd] is the digit after the digit that may be rounded up.
    more =
      rm === 1 && d0 >= 5 ||
      rm === 2 && (d0 > 5 || d0 === 5 &&
        (more || xc[sd + 1] !== UNDEFINED || ((xc[sd - 1] ?? 0) & 1) === 1)) ||
      rm === 3 && (more || !!xc[0]);

    // Remove extra digits after the required precision.
    xc.length = sd;

    // Round up?
    if (more) {

      // Rounding up may mean the previous digit has to be rounded up.
      for (; ++(xc[--sd]!) > 9;) {
        xc[sd] = 0;
        if (sd === 0) {
          ++x.e;
          xc.unshift(1);
          break;
        }
      }
    }

    // Remove trailing zeros.
    for (sd = xc.length; !xc[--sd];) xc.pop();
  }

  return x;
}


/*
 * Return a string representing the value of Big x in normal or exponential notation.
 * Handles P.toExponential, P.toFixed, P.toJSON, P.toPrecision, P.toString and P.valueOf.
 */
function stringify(x: InternalBig, doExponential: boolean, isNonzero: boolean): string {
  var e = x.e,
    s = x.c.join(''),
    n = s.length;

  // Exponential notation?
  if (doExponential) {
    s = s.charAt(0) + (n > 1 ? '.' + s.slice(1) : '') + (e < 0 ? 'e' : 'e+') + e;

  // Normal notation.
  } else if (e < 0) {
    for (; ++e;) s = '0' + s;
    s = '0.' + s;
  } else if (e > 0) {
    if (++e > n) {
      for (e -= n; e--;) s += '0';
    } else if (e < n) {
      s = s.slice(0, e) + '.' + s.slice(e);
    }
  } else if (n > 1) {
    s = s.charAt(0) + '.' + s.slice(1);
  }

  return x.s < 0 && isNonzero ? '-' + s : s;
}


// Prototype/instance methods


/*
 * Return a new Big whose value is the absolute value of this Big.
 */
P.abs = function (this: InternalBig) {
  var x = new this.constructor(this);
  x.s = 1;
  return x;
};

P._abs = function (this: InternalBig): InternalBig {
  if (this.s < 0) this.s = 1;
  return this;
};

P._set = function (this: InternalBig, y: InternalSource): InternalBig {
  const x = this
  const Big = x.constructor

  loadSourceParts(Big, y)

  const yc = SOURCE_C
  const yl = yc.length

  x.c.length = yl
  for (let i = 0; i < yl; i++) x.c[i] = yc[i] ?? 0

  x.e = SOURCE_E
  x.s = SOURCE_S

  return x
};


/*
 * Return 1 if the value of this Big is greater than the value of Big y,
 *       -1 if the value of this Big is less than the value of Big y, or
 *        0 if they have the same value.
 */
P.cmp = function (this: InternalBig, y: InternalSource): Comparison {
  var i, j,
    isneg,
    x = this,
    xc = x.c,
    yBig = new x.constructor(y),
    yc = yBig.c,
    xs = x.s,
    ys = yBig.s,
    k = x.e,
    l = yBig.e;

  // Either zero?
  if (!xc[0] || !yc[0]) return (!xc[0] ? !yc[0] ? 0 : negateSign(ys) : xs) as Comparison;

  // Signs differ?
  if (xs != ys) return xs as Comparison;

  isneg = xs < 0;

  // Compare exponents.
  if (k != l) return (((k > l ? 1 : 0) ^ (isneg ? 1 : 0)) ? 1 : -1) as Comparison;

  j = (k = xc.length) < (l = yc.length) ? k : l;

  // Compare digit by digit.
  for (i = -1; ++i < j;) {
    if (xc[i] != yc[i]) return (((xc[i]! > yc[i]! ? 1 : 0) ^ (isneg ? 1 : 0)) ? 1 : -1) as Comparison;
  }

  // Compare lengths.
  return (k == l ? 0 : ((k > l ? 1 : 0) ^ (isneg ? 1 : 0)) ? 1 : -1) as Comparison;
};


/*
 * Return a new Big whose value is the value of this Big divided by the value of Big y, rounded,
 * if necessary, to a maximum of Big.DP decimal places using rounding mode Big.RM.
 */
P.div = function (this: InternalBig, y: InternalSource): InternalBig {
  var x = this,
    Big = x.constructor,
    a = x.c,                  // dividend
    yBig = new Big(y),
    b = yBig.c,               // divisor
    sign: InternalSign = x.s == yBig.s ? 1 : -1,
    dp = Big.DP;

  if (dp !== ~~dp || dp < 0 || dp > MAX_DP) {
    throw Error(INVALID_DP);
  }

  // Divisor is zero?
  if (!b[0]) {
    throw Error(DIV_BY_ZERO);
  }

  // Dividend is 0? Return +-0.
  if (!a[0]) {
    yBig.s = sign;
    yBig.c = [yBig.e = 0];
    return yBig;
  }

  var bl, bt, n, cmp, ri,
    bz = b.slice(),
    ai = bl = b.length,
    al = a.length,
    r = a.slice(0, bl) as Array<number | undefined>,   // remainder
    rl = r.length,
    q = yBig,             // quotient
    qc = q.c = [] as InternalDigits,
    qi = 0,
    p = dp + (q.e = x.e - yBig.e) + 1, // precision of the result
    k = p < 0 ? 0 : p;

  q.s = sign;

  // Create version of divisor with leading zero.
  bz.unshift(0);

  // Add zeros to make remainder as long as divisor.
  for (; rl++ < bl;) r.push(0);

  do {

    // n is how many times the divisor goes into current remainder.
    for (n = 0; n < 10; n++) {

      // Compare divisor and remainder.
      if (bl != (rl = r.length)) {
        cmp = bl > rl ? 1 : -1;
      } else {
        for (ri = -1, cmp = 0; ++ri < bl;) {
          if (b[ri] != r[ri]) {
            cmp = b[ri]! > r[ri]! ? 1 : -1;
            break;
          }
        }
      }

      // If divisor < remainder, subtract divisor from remainder.
      if (cmp < 0) {

        // Remainder can't be more than 1 digit longer than divisor.
        // Equalise lengths using divisor with extra leading zero?
        for (bt = rl == bl ? b : bz; rl;) {
          if (r[--rl]! < bt[rl]!) {
            ri = rl;
            for (; ri && !r[--ri];) r[ri] = 9;
            --r[ri]!;
            r[rl] = (r[rl] ?? 0) + 10;
          }
          r[rl] = (r[rl] ?? 0) - bt[rl]!;
        }

        for (; !r[0];) r.shift();
      } else {
        break;
      }
    }

    // Add the digit n to the result array.
    qc[qi++] = cmp ? n : ++n;

    // Update the remainder.
    if (r[0] && cmp) r[rl] = a[ai] || 0;
    else r = [a[ai]];

  } while ((ai++ < al || r[0] !== UNDEFINED) && k--);

  // Leading zero? Do not remove if result is simply zero (qi == 1).
  if (!qc[0] && qi != 1) {

    // There can't be more than one zero.
    qc.shift();
    q.e--;
    p--;
  }

  // Round?
  if (qi > p) round(q, p, Big.RM, r[0] !== UNDEFINED);

  return q;
};

P._div = function (this: InternalBig, y: InternalSource): InternalBig {
  var x = this,
    Big = x.constructor,
    a = x.c.slice(),            // dividend
    yBig = new Big(y),
    b = yBig.c,                 // divisor
    sign: InternalSign = x.s == yBig.s ? 1 : -1,
    dp = Big.DP;

  if (dp !== ~~dp || dp < 0 || dp > MAX_DP) {
    throw Error(INVALID_DP);
  }

  // Divisor is zero?
  if (!b[0]) {
    throw Error(DIV_BY_ZERO);
  }

  // Dividend is 0? Return +-0.
  if (!a[0]) {
    x.s = sign;
    x.c = [x.e = 0];
    return x;
  }

  var bl, bt, n, cmp, ri,
    bz = b.slice(),
    ai = bl = b.length,
    al = a.length,
    r = a.slice(0, bl) as Array<number | undefined>,   // remainder
    rl = r.length,
    q = x,                  // quotient (in place)
    qc = q.c = [] as InternalDigits,
    qi = 0,
    p = dp + (q.e = x.e - yBig.e) + 1,    // precision of the result
    k = p < 0 ? 0 : p;

  q.s = sign;

  // Create version of divisor with leading zero.
  bz.unshift(0);

  // Add zeros to make remainder as long as divisor.
  for (; rl++ < bl;) r.push(0);

  do {

    // n is how many times the divisor goes into current remainder.
    for (n = 0; n < 10; n++) {

      // Compare divisor and remainder.
      if (bl != (rl = r.length)) {
        cmp = bl > rl ? 1 : -1;
      } else {
        for (ri = -1, cmp = 0; ++ri < bl;) {
          if (b[ri] != r[ri]) {
            cmp = b[ri]! > r[ri]! ? 1 : -1;
            break;
          }
        }
      }

      // If divisor < remainder, subtract divisor from remainder.
      if (cmp < 0) {

        // Remainder can't be more than 1 digit longer than divisor.
        // Equalise lengths using divisor with extra leading zero?
        for (bt = rl == bl ? b : bz; rl;) {
          if (r[--rl]! < bt[rl]!) {
            ri = rl;
            for (; ri && !r[--ri];) r[ri] = 9;
            --r[ri]!;
            r[rl] = (r[rl] ?? 0) + 10;
          }
          r[rl] = (r[rl] ?? 0) - bt[rl]!;
        }

        for (; !r[0];) r.shift();
      } else {
        break;
      }
    }

    // Add the digit n to the result array.
    qc[qi++] = cmp ? n : ++n;

    // Update the remainder.
    if (r[0] && cmp) r[rl] = a[ai] || 0;
    else r = [a[ai]];

  } while ((ai++ < al || r[0] !== UNDEFINED) && k--);

  // Leading zero? Do not remove if result is simply zero (qi == 1).
  if (!qc[0] && qi != 1) {

    // There can't be more than one zero.
    qc.shift();
    q.e--;
    p--;
  }

  // Round?
  if (qi > p) round(q, p, Big.RM, r[0] !== UNDEFINED);

  return q;
};


/*
 * Return true if the value of this Big is equal to the value of Big y, otherwise return false.
 */
P.eq = function (this: InternalBig, y: InternalSource): boolean {
  return this.cmp(y) === 0;
};


/*
 * Return true if the value of this Big is greater than the value of Big y, otherwise return
 * false.
 */
P.gt = function (this: InternalBig, y: InternalSource): boolean {
  return this.cmp(y) > 0;
};


/*
 * Return true if the value of this Big is greater than or equal to the value of Big y, otherwise
 * return false.
 */
P.gte = function (this: InternalBig, y: InternalSource): boolean {
  return this.cmp(y) > -1;
};


/*
 * Return true if the value of this Big is less than the value of Big y, otherwise return false.
 */
P.lt = function (this: InternalBig, y: InternalSource): boolean {
  return this.cmp(y) < 0;
};


/*
 * Return true if the value of this Big is less than or equal to the value of Big y, otherwise
 * return false.
 */
P.lte = function (this: InternalBig, y: InternalSource): boolean {
  return this.cmp(y) < 1;
};


/*
 * Return a new Big whose value is the value of this Big minus the value of Big y.
 */
P.minus = P.sub = function (this: InternalBig, y: InternalSource): InternalBig {
  var i, j, t, xlty,
    x = this,
    Big = x.constructor,
    yBig = new Big(y),
    a = x.s,
    b = yBig.s;

  // Signs differ?
  if (a != b) {
    yBig.s = negateSign(b);
    return x.plus(yBig);
  }

  var xc = x.c.slice(),
    xe = x.e,
    yc = yBig.c,
    ye = yBig.e,
    aDiff = xe - ye;

  // Either zero?
  if (!xc[0] || !yc[0]) {
    if (yc[0]) {
      yBig.s = negateSign(b);
    } else if (xc[0]) {
      yBig = new Big(x);
    } else {
      yBig.s = 1;
    }
    return yBig;
  }

  // Determine which is the bigger number. Prepend zeros to equalise exponents.
  if (aDiff) {

    if (xlty = aDiff < 0) {
      aDiff = -aDiff;
      t = xc;
    } else {
      ye = xe;
      t = yc;
    }

    t.reverse();
    for (j = aDiff; j--;) t.push(0);
    t.reverse();
  } else {

    // Exponents equal. Check digit by digit.
    j = ((xlty = xc.length < yc.length) ? xc : yc).length;

    for (i = 0; i < j; i++) {
      if (xc[i] != yc[i]) {
        xlty = xc[i]! < yc[i]!;
        break;
      }
    }
  }

  // x < y? Point xc to the array of the bigger number.
  if (xlty) {
    t = xc;
    xc = yc;
    yc = t;
    yBig.s = negateSign(yBig.s);
  }

  /*
   * Append zeros to xc if shorter. No need to add zeros to yc if shorter as subtraction only
   * needs to start at yc.length.
   */
  if ((j = yc.length - (i = xc.length)) > 0) for (; j--;) xc[i++] = 0;

  // Subtract yc from xc.
  for (j = i; j > aDiff;) {
    if (xc[--j]! < (yc[j] ?? 0)) {
      for (i = j; i && !xc[--i];) xc[i] = 9;
      --xc[i]!;
      xc[j] = (xc[j] ?? 0) + 10;
    }

    xc[j] = (xc[j] ?? 0) - (yc[j] ?? 0);
  }

  // Remove trailing zeros.
  for (j = xc.length; xc[--j] === 0;) xc.pop();

  // Remove leading zeros and adjust exponent accordingly.
  for (; xc[0] === 0;) {
    xc.shift();
    --ye;
  }

  if (!xc[0]) {

    // n - n = +0
    yBig.s = 1;

    // Result must be zero.
    xc = [ye = 0];
  }

  yBig.c = xc;
  yBig.e = ye;

  return yBig;
};

P._minus = P._sub = function (this: InternalBig, y: InternalSource): InternalBig {
  var i, j, t, xlty,
    x = this,
    Big = x.constructor,
    yBig = new Big(y),
    xSign = x.s,
    ySign = yBig.s,
    xc = x.c.slice(),
    xe = x.e,
    yc = yBig.c,
    ye = yBig.e,
    eDiff = xe - ye;

  // Signs differ?
  if (xSign != ySign) {
    yBig.s = negateSign(ySign);
    return x._plus(yBig);
  }

  // Either zero?
  if (!xc[0] || !yc[0]) {
    if (!yc[0]) {
      if (!xc[0]) x.s = xSign < 0 && ySign > 0 ? -1 : 1;
      return x;
    }

    x.c = yc.slice();
    x.e = ye;
    x.s = negateSign(ySign);

    if (!x.c[0]) x.s = 1;
    return x;
  }

  // Determine which is the bigger number. Prepend zeros to equalise exponents.
  if (eDiff) {

    if (xlty = eDiff < 0) {
      eDiff = -eDiff;
      t = xc;
    } else {
      ye = xe;
      t = yc;
    }

    t.reverse();
    for (j = eDiff; j--;) t.push(0);
    t.reverse();
  } else {

    // Exponents equal. Check digit by digit.
    j = ((xlty = xc.length < yc.length) ? xc : yc).length;

    for (i = 0; i < j; i++) {
      if (xc[i] != yc[i]) {
        xlty = xc[i]! < yc[i]!;
        break;
      }
    }
  }

  // x < y? Point xc to the array of the bigger number.
  if (xlty) {
    t = xc;
    xc = yc;
    yc = t;
    xSign = negateSign(xSign);
  }

  /*
   * Append zeros to xc if shorter. No need to add zeros to yc if shorter as subtraction only
   * needs to start at yc.length.
   */
  if ((j = yc.length - (i = xc.length)) > 0) for (; j--;) xc[i++] = 0;

  // Subtract yc from xc.
  for (j = i; j > eDiff;) {
    if (xc[--j]! < (yc[j] ?? 0)) {
      for (i = j; i && !xc[--i];) xc[i] = 9;
      --xc[i]!;
      xc[j] = (xc[j] ?? 0) + 10;
    }

    xc[j] = (xc[j] ?? 0) - (yc[j] ?? 0);
  }

  // Remove trailing zeros.
  for (j = xc.length; xc[--j] === 0;) xc.pop();

  // Remove leading zeros and adjust exponent accordingly.
  for (; xc[0] === 0;) {
    xc.shift();
    --ye;
  }

  if (!xc[0]) {

    // n - n = +0
    xSign = 1;

    // Result must be zero.
    xc = [ye = 0];
  }

  x.c = xc;
  x.e = ye;
  x.s = xSign;

  return x;
};


/*
 * Return a new Big whose value is the value of this Big modulo the value of Big y.
 */
P.mod = function (this: InternalBig, y: InternalSource): InternalBig {
  var ygtx,
    x = this,
    Big = x.constructor,
    yBig = new Big(y),
    xSign = x.s,
    ySign = yBig.s,
    dp: number,
    rm: RoundingMode;

  if (!yBig.c[0]) {
    throw Error(DIV_BY_ZERO);
  }

  x.s = yBig.s = 1;
  ygtx = yBig.cmp(x) == 1;
  x.s = xSign;
  yBig.s = ySign;

  if (ygtx) return new Big(x);

  dp = Big.DP;
  rm = Big.RM;
  Big.DP = 0;
  Big.RM = 0;
  x = x.div(yBig);
  Big.DP = dp;
  Big.RM = rm;

  return this.minus(x.times(yBig));
};

P._mod = function (this: InternalBig, y: InternalSource): InternalBig {
  var ygtx,
    x = this,
    Big = x.constructor,
    yBig = new Big(y),
    xSign = x.s,
    ySign = yBig.s,
    dp: number,
    rm: RoundingMode,
    quotient: InternalBig;

  if (!yBig.c[0]) {
    throw Error(DIV_BY_ZERO);
  }

  x.s = yBig.s = 1;
  ygtx = yBig.cmp(x) == 1;
  x.s = xSign;
  yBig.s = ySign;

  if (ygtx) return x;

  dp = Big.DP;
  rm = Big.RM;
  Big.DP = 0;
  Big.RM = 0;
  try {
    quotient = new Big(x).div(yBig);
  } finally {
    Big.DP = dp;
    Big.RM = rm;
  }

  return x._minus(quotient.times(yBig));
};


/*
 * Return a new Big whose value is the value of this Big negated.
 */
P.neg = function (this: InternalBig): InternalBig {
  var x = new this.constructor(this);
  x.s = negateSign(x.s);
  return x;
};

P._neg = function (this: InternalBig): InternalBig {
  this.s = negateSign(this.s);
  return this;
};


/*
 * Return a new Big whose value is the value of this Big plus the value of Big y.
 */
P.plus = P.add = function (this: InternalBig, y: InternalSource): InternalBig {
  var e, k, t,
    x = this,
    Big = x.constructor,
    yBig = new Big(y);

  // Signs differ?
  if (x.s != yBig.s) {
    yBig.s = negateSign(yBig.s);
    return x.minus(yBig);
  }

  var xe = x.e,
    xc = x.c,
    ye = yBig.e,
    yc = yBig.c;

  // Either zero?
  if (!xc[0] || !yc[0]) {
    if (!yc[0]) {
      if (xc[0]) {
        yBig = new Big(x);
      } else {
        yBig.s = x.s;
      }
    }
    return yBig;
  }

  xc = xc.slice();

  // Prepend zeros to equalise exponents.
  // Note: reverse faster than unshifts.
  if (e = xe - ye) {
    if (e > 0) {
      ye = xe;
      t = yc;
    } else {
      e = -e;
      t = xc;
    }

    t.reverse();
    for (; e--;) t.push(0);
    t.reverse();
  }

  // Point xc to the longer array.
  if (xc.length - yc.length < 0) {
    t = yc;
    yc = xc;
    xc = t;
  }

  // Only start adding at yc.length - 1 as the further digits of xc can be left as they are.
  for (k = 0, e = yc.length; e;) {
    --e;
    k = (xc[e] = (xc[e] ?? 0) + (yc[e] ?? 0) + k) / 10 | 0;
    xc[e]! %= 10;
  }

  // No need to check for zero, as +x + +y != 0 && -x + -y != 0

  if (k) {
    xc.unshift(k);
    ++ye;
  }

  // Remove trailing zeros.
  for (e = xc.length; xc[--e] === 0;) xc.pop();

  yBig.c = xc;
  yBig.e = ye;

  return yBig;
};

P._plus = P._add = function (this: InternalBig, y: InternalSource): InternalBig {
  const x = this
  const Big = x.constructor

  loadSourceParts(Big, y)

  const yc = SOURCE_C
  const ye = SOURCE_E
  const ys = SOURCE_S

  const xc = x.c
  const xe = x.e
  const xs = x.s

  const xLen = xc.length
  const yLen = yc.length

  // Either zero?
  if (!xc[0] || !yc[0]) {
    if (!yc[0]) {
      if (!xc[0]) x.s = xs < 0 && ys < 0 ? -1 : 1
      return x
    }

    xc.length = yLen
    for (let i = 0; i < yLen; i++) xc[i] = yc[i] ?? 0

    x.e = ye
    x.s = ys
    return x
  }

  const topExponent = xe > ye ? xe : ye
  const shiftX = topExponent - xe
  const shiftY = topExponent - ye

  // Same sign: magnitude addition.
  if (xs == ys) {
    const lenX = xLen + shiftX
    const lenY = yLen + shiftY
    let len = lenX > lenY ? lenX : lenY
    let carry = 0

    xc.length = len

    for (let i = len - 1; i >= 0; i--) {
      const ix = i - shiftX
      const iy = i - shiftY
      const dx = ix >= 0 && ix < xLen ? (xc[ix] ?? 0) : 0
      const dy = iy >= 0 && iy < yLen ? (yc[iy] ?? 0) : 0
      const sum = dx + dy + carry

      xc[i] = sum % 10
      carry = sum / 10 | 0
    }

    if (carry) {
      xc.length = len + 1

      for (let i = len; i > 0; i--) xc[i] = xc[i - 1] ?? 0

      xc[0] = carry
      len += 1
      x.e = topExponent + 1
    } else {
      x.e = topExponent
    }

    while (len > 1 && xc[len - 1] === 0) --len
    xc.length = len
    x.s = xs

    return x
  }

  // Different signs: magnitude subtraction.
  let cmp = 0

  if (xe != ye) {
    cmp = xe > ye ? 1 : -1
  } else {
    const maxLen = xLen > yLen ? xLen : yLen
    for (let i = 0; i < maxLen; i++) {
      const xd = i < xLen ? (xc[i] ?? 0) : 0
      const yd = i < yLen ? (yc[i] ?? 0) : 0
      if (xd != yd) {
        cmp = xd > yd ? 1 : -1
        break
      }
    }
  }

  if (cmp === 0) {
    xc.length = 1
    xc[0] = 0
    x.e = 0
    x.s = 1
    return x
  }

  // Right-to-left subtraction lets x.c act as the destination and, when needed, one operand.
  const ac = cmp > 0 ? xc : yc
  const ae = cmp > 0 ? xe : ye
  const al = cmp > 0 ? xLen : yLen
  const bc = cmp > 0 ? yc : xc
  const be = cmp > 0 ? ye : xe
  const bl = cmp > 0 ? yLen : xLen
  const resultSign = cmp > 0 ? xs : ys
  const alignedExponent = ae > be ? ae : be
  const shiftA = alignedExponent - ae
  const shiftB = alignedExponent - be
  const lenA = al + shiftA
  const lenB = bl + shiftB
  let len = lenA > lenB ? lenA : lenB
  let borrow = 0

  xc.length = len

  for (let i = len - 1; i >= 0; i--) {
    const ia = i - shiftA
    const ib = i - shiftB
    let da = ia >= 0 && ia < al ? (ac[ia] ?? 0) : 0
    const db = (ib >= 0 && ib < bl ? (bc[ib] ?? 0) : 0) + borrow

    if (da < db) {
      da += 10
      borrow = 1
    } else {
      borrow = 0
    }

    xc[i] = da - db
  }

  let head = 0
  while (head < len - 1 && xc[head] === 0) ++head

  if (head) {
    for (let i = 0; i < len - head; i++) xc[i] = xc[i + head] ?? 0
    len -= head
  }

  while (len > 1 && xc[len - 1] === 0) --len

  xc.length = len
  x.e = alignedExponent - head
  x.s = resultSign

  if (!xc[0]) {
    x.e = 0
    x.s = 1
  }

  return x
};

/*
 * Return a Big whose value is the value of this Big raised to the power n.
 * If n is negative, round to a maximum of Big.DP decimal places using rounding
 * mode Big.RM.
 *
 * n {number} Integer, -MAX_POWER to MAX_POWER inclusive.
 */
P.pow = function (this: InternalBig, n: number): InternalBig {
  var x = this,
    one = new x.constructor('1'),
    y = one,
    isneg = n < 0;

  if (n !== ~~n || n < -MAX_POWER || n > MAX_POWER) {
    throw Error(INVALID + 'exponent');
  }

  if (isneg) n = -n;

  for (;;) {
    if (n & 1) y = y.times(x);
    n >>= 1;
    if (!n) break;
    x = x.times(x);
  }

  return isneg ? one.div(y) : y;
};

P._pow = function (this: InternalBig, n: number): InternalBig {
  var x = this,
    one = new x.constructor('1'),
    y = new x.constructor('1'),
    base = new x.constructor(x),
    isneg = n < 0;

  if (n !== ~~n || n < -MAX_POWER || n > MAX_POWER) {
    throw Error(INVALID + 'exponent');
  }

  if (isneg) n = -n;

  for (;;) {
    if (n & 1) y._times(base);
    n >>= 1;
    if (!n) break;
    base._times(base);
  }

  return isneg ? mutateFrom(x, one._div(y)) : mutateFrom(x, y);
};


/*
 * Return a new Big whose value is the value of this Big rounded to a maximum precision of sd
 * significant digits using rounding mode rm, or Big.RM if rm is not specified.
 *
 * sd {number} Significant digits: integer, 1 to MAX_DP inclusive.
 * rm? {number} Rounding mode: 0 (down), 1 (half-up), 2 (half-even) or 3 (up).
 */
P.prec = function (this: InternalBig, sd: number, rm?: RoundingMode): InternalBig {
  if (sd !== ~~sd || sd < 1 || sd > MAX_DP) {
    throw Error(INVALID + 'precision');
  }
  return round(new this.constructor(this), sd, rm);
};

P._prec = function (this: InternalBig, sd: number, rm?: RoundingMode): InternalBig {
  if (sd !== ~~sd || sd < 1 || sd > MAX_DP) {
    throw Error(INVALID + 'precision');
  }
  return round(this, sd, rm);
};


/*
 * Return a new Big whose value is the value of this Big rounded to a maximum of dp decimal places
 * using rounding mode rm, or Big.RM if rm is not specified.
 * If dp is negative, round to an integer which is a multiple of 10**-dp.
 * If dp is not specified, round to 0 decimal places.
 *
 * dp? {number} Integer, -MAX_DP to MAX_DP inclusive.
 * rm? {number} Rounding mode: 0 (down), 1 (half-up), 2 (half-even) or 3 (up).
 */
P.round = function (this: InternalBig, dp?: number, rm?: RoundingMode): InternalBig {
  if (dp === UNDEFINED) dp = 0;
  else if (dp !== ~~dp || dp < -MAX_DP || dp > MAX_DP) {
    throw Error(INVALID_DP);
  }
  return round(new this.constructor(this), dp + this.e + 1, rm);
};

P._round = function (this: InternalBig, dp?: number, rm?: RoundingMode): InternalBig {
  if (dp === UNDEFINED) dp = 0;
  else if (dp !== ~~dp || dp < -MAX_DP || dp > MAX_DP) {
    throw Error(INVALID_DP);
  }
  return round(this, dp + this.e + 1, rm);
};


/*
 * Return a new Big whose value is the square root of the value of this Big, rounded, if
 * necessary, to a maximum of Big.DP decimal places using rounding mode Big.RM.
 */
P.sqrt = function (this: InternalBig): InternalBig {

  return sqrt(this, round, stringify)
}

P._sqrt = function (this: InternalBig): InternalBig {

  if (!this.c[0])             { return this }

  return mutateFrom(this, sqrt(this, round, stringify))
}


/*
 * Return a new Big whose value is the value of this Big times the value of Big y.
 */
P.times = P.mul = function (this: InternalBig, y: InternalSource): InternalBig {
  var c: number[],
    x = this,
    Big = x.constructor,
    xc = x.c,
    yBig = new Big(y),
    yc = yBig.c,
    a = xc.length,
    b = yc.length,
    i = x.e,
    j = yBig.e;

  // Determine sign of result.
  yBig.s = x.s == yBig.s ? 1 : -1;

  // Return signed 0 if either 0.
  if (!xc[0] || !yc[0]) {
    yBig.c = [yBig.e = 0];
    return yBig;
  }

  // Initialise exponent of result as x.e + y.e.
  yBig.e = i + j;

  // If array xc has fewer digits than yc, swap xc and yc, and lengths.
  if (a < b) {
    c = xc;
    xc = yc;
    yc = c;
    j = a;
    a = b;
    b = j;
  }

  // Initialise coefficient array of result with zeros.
  for (c = new Array(j = a + b); j--;) c[j] = 0;

  // Multiply.

  // i is initially xc.length.
  for (i = b; i--;) {
    b = 0;

    // a is yc.length.
    for (j = a + i; j > i;) {

      // Current sum of products at this digit position, plus carry.
      b = (c[j] ?? 0) + (yc[i] ?? 0) * (xc[j - i - 1] ?? 0) + b;
      c[j--] = b % 10;

      // carry
      b = b / 10 | 0;
    }

    c[j] = b;
  }

  // Increment result exponent if there is a final carry, otherwise remove leading zero.
  if (b) ++yBig.e;
  else c.shift();

  // Remove trailing zeros.
  for (i = c.length; !c[--i];) c.pop();
  yBig.c = c;

  return yBig;
};

P._times = P._mul = function (this: InternalBig, y: InternalSource): InternalBig {
  var c: number[],
    x = this,
    Big = x.constructor,
    xc = x.c,
    yBig = new Big(y),
    yc = yBig.c,
    a = xc.length,
    b = yc.length,
    i = x.e,
    j = yBig.e,
    sign: InternalSign = x.s == yBig.s ? 1 : -1;

  // Return signed 0 if either 0.
  if (!xc[0] || !yc[0]) {
    x.s = sign;
    x.c = [x.e = 0];
    return x;
  }

  // Initialise exponent of result as x.e + y.e.
  x.e = i + j;

  // If array xc has fewer digits than yc, swap xc and yc, and lengths.
  if (a < b) {
    c = xc;
    xc = yc;
    yc = c;
    j = a;
    a = b;
    b = j;
  }

  // Initialise coefficient array of result with zeros.
  for (c = new Array(j = a + b); j--;) c[j] = 0;

  // Multiply.

  // i is initially xc.length.
  for (i = b; i--;) {
    b = 0;

    // a is yc.length.
    for (j = a + i; j > i;) {

      // Current sum of products at this digit position, plus carry.
      b = (c[j] ?? 0) + (yc[i] ?? 0) * (xc[j - i - 1] ?? 0) + b;
      c[j--] = b % 10;

      // carry
      b = b / 10 | 0;
    }

    c[j] = b;
  }

  // Increment result exponent if there is a final carry, otherwise remove leading zero.
  if (b) ++x.e;
  else c.shift();

  // Remove trailing zeros.
  for (i = c.length; !c[--i];) c.pop();

  x.c = c;
  x.s = sign;

  return x;
};


/*
 * Return a string representing the value of this Big in exponential notation rounded to dp fixed
 * decimal places using rounding mode rm, or Big.RM if rm is not specified.
 *
 * dp? {number} Decimal places: integer, 0 to MAX_DP inclusive.
 * rm? {number} Rounding mode: 0 (down), 1 (half-up), 2 (half-even) or 3 (up).
 */
P.toExponential = function (this: InternalBig, dp?: number, rm?: RoundingMode): string {
  var x = this,
    n = x.c[0];

  if (dp !== UNDEFINED) {
    if (dp !== ~~dp || dp < 0 || dp > MAX_DP) {
      throw Error(INVALID_DP);
    }
    x = round(new x.constructor(x), ++dp, rm);
    for (; x.c.length < dp;) x.c.push(0);
  }

  return stringify(x, true, !!n);
};


/*
 * Return a string representing the value of this Big in normal notation rounded to dp fixed
 * decimal places using rounding mode rm, or Big.RM if rm is not specified.
 *
 * dp? {number} Decimal places: integer, 0 to MAX_DP inclusive.
 * rm? {number} Rounding mode: 0 (down), 1 (half-up), 2 (half-even) or 3 (up).
 *
 * (-0).toFixed(0) is '0', but (-0.1).toFixed(0) is '-0'.
 * (-0).toFixed(1) is '0.0', but (-0.01).toFixed(1) is '-0.0'.
 */
P.toFixed = function (this: InternalBig, dp?: number, rm?: RoundingMode): string {
  var x = this,
    n = x.c[0];

  if (dp !== UNDEFINED) {
    if (dp !== ~~dp || dp < 0 || dp > MAX_DP) {
      throw Error(INVALID_DP);
    }
    x = round(new x.constructor(x), dp + x.e + 1, rm);

    // x.e may have changed if the value is rounded up.
    for (dp = dp + x.e + 1; x.c.length < dp;) x.c.push(0);
  }

  return stringify(x, false, !!n);
};


/*
 * Return a string representing the value of this Big.
 * Return exponential notation if this Big has a positive exponent equal to or greater than
 * Big.PE, or a negative exponent equal to or less than Big.NE.
 * Omit the sign for negative zero.
 */
P.toJSON = P.toString = function (this: InternalBig): string {
  var x = this,
    Big = x.constructor;
  return stringify(x, x.e <= Big.NE || x.e >= Big.PE, !!x.c[0]);
};

if (typeof Symbol !== "undefined") {
  P[Symbol.for('nodejs.util.inspect.custom')] = P.toJSON;
}


/*
 * Return the value of this Big as a primitive number.
 */
P.toNumber = function (this: InternalBig): number {
  var n = +stringify(this, true, true);
  if (this.constructor.strict === true && !this.eq(n.toString())) {
    throw Error(NAME + 'Imprecise conversion');
  }
  return n;
};

/*
 * Return the value of this Big as a primitive bigint.
 */
P.toBigInt = function (this: InternalBig): bigint {
  const integer = this.round(0, 0)

  if (!this.eq(integer)) {
    throw Error(NAME + 'BigInt conversion requires an integer value')
  }

  return BigInt(integer.toFixed(0))
};


/*
 * Return a string representing the value of this Big rounded to sd significant digits using
 * rounding mode rm, or Big.RM if rm is not specified.
 * Use exponential notation if sd is less than the number of digits necessary to represent
 * the integer part of the value in normal notation.
 *
 * sd {number} Significant digits: integer, 1 to MAX_DP inclusive.
 * rm? {number} Rounding mode: 0 (down), 1 (half-up), 2 (half-even) or 3 (up).
 */
P.toPrecision = function (this: InternalBig, sd?: number, rm?: RoundingMode): string {
  var x = this,
    Big = x.constructor,
    n = x.c[0];

  if (sd !== UNDEFINED) {
    if (sd !== ~~sd || sd < 1 || sd > MAX_DP) {
      throw Error(INVALID + 'precision');
    }
    x = round(new Big(x), sd, rm);
    for (; x.c.length < sd;) x.c.push(0);
  }

  return stringify(x, (sd !== UNDEFINED && sd <= x.e) || x.e <= Big.NE || x.e >= Big.PE, !!n);
};


/*
 * Return a string representing the value of this Big.
 * Return exponential notation if this Big has a positive exponent equal to or greater than
 * Big.PE, or a negative exponent equal to or less than Big.NE.
 * Include the sign for negative zero.
 */
P.valueOf = function (this: InternalBig): string {
  var x = this,
    Big = x.constructor;
  if (Big.strict === true) {
    throw Error(NAME + 'valueOf disallowed');
  }
  return stringify(x, x.e <= Big.NE || x.e >= Big.PE, true);
};

const Big                     = _Big_() as unknown as BigConstructor
export { Big }
export default                Big
