if (typeof test === 'undefined') require('../test')

test('bigint', function () {

  var previousStrict = Big.strict
  var huge = 1234567890123456789012345678901234567890n

  Big.strict = false

  test.areEqual('42', new Big(42n).toString())
  test.areEqual('-42', new Big(-42n).toString())
  test.areEqual((huge + 5n).toString(), new Big(huge).plus(5n).toFixed(0))
  test.areEqual((huge - 7n).toString(), new Big(huge).minus(7n).toFixed(0))
  test.areEqual((huge * 3n).toString(), new Big(huge).times(3n).toFixed(0))
  test.areEqual((huge % 9n).toString(), new Big(huge).mod(9n).toFixed(0))
  test.areEqual((-huge).toString(), new Big(-huge).toFixed(0))

  Big.strict = true

  test.isException(function () { new Big(1) }, 'new Big(1) in strict mode')
  test.areEqual('1', new Big(1n).toString())

  Big.strict = previousStrict
})
