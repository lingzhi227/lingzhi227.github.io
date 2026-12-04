# Precision and error

Half precision doubles what fits into a processor and speeds up the arithmetic. It also has a habit of being wrong without telling you. In this project, precision is part of the program, and every result is compared with an independent, more exact calculation.

## Three choices, written down

| Choice | Where | Example |
|---|---|---|
| Type of the numbers | In the tensor | `spatial::input<128,128,spatial::f16>("x")` |
| Type of the sums | In the operator or the pragma | `accumulation=f16`, `accumulation=block_f32` |
| May the order of a sum change? | `fp=relaxed` | All distributed operators need it today |

`fp=relaxed` is permission for another order and for fused multiply-add. It is not permission for a worse result. The limits for the error stay the same.

## A sum that looks right and is wrong

A feed-forward network with 512 hidden features ran on 64 processors. All outputs had exactly the bits that the arithmetic of the chip should give. Then came the test with large positive numbers everywhere, and the result was 5.4% off the exact value. The limit is 2%.

Nothing was broken. A half-precision number has about three decimal digits. If you add 512 terms one by one, the sum becomes large, and each new term loses its last digits. When all terms are positive, these errors add up instead of cancelling.

The repair is a sum in two levels. Blocks of 64 terms are added in half precision, and the eight partial sums in single precision:

```cpp
#pragma csl dataflow rows=8 cols=8 exchange=two_hop initial_align=forward reduce=local overlap=double_buffer compute=dsr fp=relaxed accumulation=block_f32
auto output = spatial::matmul_blocked<spatial::f16,spatial::scalar>(hidden, down, 64);
```

The largest error over all eight tests fell to 0.44%. The price is 12 bytes per number of the result tile.

!!! note "The test came first"
    The half-precision version matched its reference bit for bit, because the reference made the same error. Only the comparison with an exact calculation on the original inputs found it. The failed run is still in the repository.

## Numbers that do not fit

Half precision ends at 65,504. The norm of a vector needs a sum of squares, and it gets there quickly: 256 features with the value 33 give 278,784.

A wider type inside the sum does not help if the result still goes back to half precision. With `statistic=mean` the processors add in single precision and divide by the number of features before they convert back. The compiler checks that the operator that reads this number does not divide a second time.

## Ranges are part of the interface

An input can carry a bound:

```cpp
auto x = spatial::input<128,128,spatial::f16>("x", 0.125);
```

This says that no number in `x` is larger than 1/8. The C++ run checks it. The compiler uses it to prove that no sum can overflow and that the argument of an activation function stays in the range where the function was tested. If the proof fails, the program is refused.

## How errors are judged

- **Products in single precision** have a limit for every number of the result. It follows from the standard analysis of rounding errors and from the size of the terms.
- **Half-precision chains** have fixed limits: for the feed-forward network 2% for the whole result and 3% for a single number, relative to the largest one.
- **Factorizations** are multiplied back. L·U has to give A again.
- **Iterative solvers** are judged by what is left of the original equation, not by the number of steps.

A limit is never changed after a failed run. If the arithmetic is not good enough, the arithmetic has to change.
