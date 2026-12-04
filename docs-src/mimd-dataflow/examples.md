# Examples that pass

141 programs have passed all their checks in the simulator of the Cerebras SDK. Each is one algorithm with one size, one precision and one number of processors. This page lists the largest of each kind.

## Matrix products

| Program | Size | Processors | Type |
|---|---|---|---|
| Broadcast (SUMMA) | 128 × 256 times 256 × 128 | 8 × 8 | single |
| Shift (Cannon) | 128 × 128 | 8 × 8 | single |
| Two steps at a time | 256 × 256 | 8 × 8 | half |
| Matrix times vector | 256 × 256 | 8 × 8 | single |
| Vector times matrix, sums in groups | 512 × 512 | 8 × 8 | half |

## Factorizations, solvers, sparse matrices

| Program | Size | Processors |
|---|---|---|
| Cholesky, LU and QR | 128 × 128 | 8 × 8 |
| Sparse matrix times vector | 4,096 × 4,096, 32,768 entries | 8 × 8 |
| Scalar product and norm | 131,071 numbers | 8 × 8 |
| Conjugate gradients, with and without preconditioner, BiCGStab, power iteration | 512 unknowns, 4,608 entries | 4 × 4 |

All of these are in single precision. The solvers run completely on the chip: the host starts them once and reads the solution.

## Transforms and grids

| Program | Size | Processors |
|---|---|---|
| Fourier transform in three dimensions | 64 × 64 × 64 complex numbers | 16 × 16 |
| Seven-point stencil | 8 × 8 × 128 cells, 16 steps | 8 × 8 |

## Parts of language models

| Program | Size | Processors |
|---|---|---|
| RMS normalization | 128 × 2,048 | 8 × 16 |
| Softmax | 128 × 1,024 | 8 × 8 |
| Gated activation, rotation of pairs | 128 × 1,024 | 8 × 8 |
| Attention | 128 tokens × 256 features | 8 × 8 |
| Gated feed-forward network | 128 × 128 → 512 → 128 | 8 × 8 |
| Attention, output projection, residual, normalization, feed-forward | 128 tokens × 64 features → 256 | 8 × 8 |
| One decoding step: Q, K, V, rotation, attention over a cache, output, residual | 3 sequences, 256 features, 512 cached positions | 8 × 8 |

These use half precision, with single precision where the sums need it. Attention has one head and no mask. The cache is given and is not extended.

## Compared with the kernels they come from

A generated program should not be slower than the program it is based on. For some of them the original kernel was run in the same simulator, with the same inputs and on the same number of processors. Where the original had an error or could not be called twice, it got the same repair. The outputs of both are equal bit for bit.

| Program | Original | Generated | Difference |
|---|---:|---:|---:|
| Attention, 64 × 128 | 27,938 | 26,938 | 3.6% fewer |
| Attention, 128 × 256 | 95,370 | 89,931 | 5.7% fewer |
| Q·Kᵀ, 64 × 128 | 11,975 | 12,081 | 0.9% more |
| Probabilities · V, 128 × 256 | 34,799 | 35,006 | 0.6% more |
| Matrix product, two steps at a time, 64 × 64 | 9,684 | 10,342 | 6.8% more |

Cycles of the processor that was busy longest, without the transfers from and to the host. The generated programs also count their steps and keep their inputs unchanged, which costs a few percent. Attention is faster than its original because its exponentials are computed in one sweep over the vector and not in a scalar loop.

## What vector instructions bring

`compute=scalar` gives the same program with an ordinary loop inside each processor. For the matrix product of 64 × 64 on 4 × 4 processors, shifted, the vector version needs **7.1 times fewer cycles** for the local products.

## What does not pass yet

A graph with 35 steps, the decoding step above with its feed-forward network, on 16 × 16 processors. Its C++ run and the Cerebras compiler are fine. The eight calls in the simulator have not been completed, so it is not counted.
