# Operators

Everything lives in the namespace `spatial`. Sizes are template arguments, so a wrong shape is an error in C++, before the compiler for the chip even starts.

## Tensors

| Name | Meaning |
|---|---|
| `tensor<R,C,T>` | R × C numbers. `T` is `float` (the default, also called `scalar`) or `f16` |
| `index_tensor<R,C>` | Unsigned integers, for the positions in a sparse matrix |
| `input<R,C,T>("name")` | A tensor from the host |
| `input<R,C,T>("name", bound)` | The same, with the promise that no number is larger than `bound` |
| `index_input<R,C>("name")` | Integers from the host |
| `output("name", x)` | Sends `x` to the host. Each name may be used once |

## Dense linear algebra

| Operator | Computes | Notes |
|---|---|---|
| `matmul(a, b)` | A · B | Matrix or vector. The pragma selects the algorithm |
| `matmul_blocked<f16,scalar>(a, b, n)` | A · B | Blocks of `n` terms in half precision, their sums in single precision |
| `transpose(a)` | Aᵀ | A view. No data moves |
| `add(a, b)` | a + b | |
| `dot(x, y)`, `nrm2(x)` | Scalar product, Euclidean norm | The norm is scaled first, so very small vectors do not vanish |
| `cholesky(a)` | L with L · Lᵀ = A | Symmetric, positive definite |
| `lu_no_pivot(a)` | L and U in one matrix | Only for matrices whose diagonal dominates each row |
| `qr_r(a)` | R of A = Q · R | Only R. The signs of its rows are not fixed |

## Sparse matrices and solvers

| Operator | Computes |
|---|---|
| `spmv_csc<M,N>(values, rows, offsets, x)` | Sparse matrix times vector, matrix stored by columns |
| `cg_csc<N,Max>(...)` | Conjugate gradients |
| `pcg_csc<N,Max>(...)` | The same with the diagonal as preconditioner |
| `bicgstab_csc<N,Max>(...)` | BiCGStab, for matrices that are not symmetric |
| `power_csc<N,Max>(...)` | Power iteration |

A solver returns more than a vector. It also says why it stopped:

| `reason` | Meaning |
|---|---|
| 0 | Converged. The residual was computed again from b − Ax |
| 1 | The number of iterations was used up |
| 2 | The matrix is not positive definite |
| 3 | The arithmetic broke down |
| 4 | The running residual looked small, the true one was not |

## Language models

| Operator | Computes |
|---|---|
| `rmsnorm(x, gamma, eps)` | Each row divided by its root mean square, then scaled |
| `softmax(x, scale)` | Softmax of each row of `scale · x`. The maximum is taken out first |
| `silu(x)`, `multiply(a, b)` | The two halves of a gated activation |
| `rotate_pairs<order>(x, cosine, sine)` | Rotation of neighbouring features, as in rotary positions. The angles are inputs |

## Fourier transform

`fft3d<N, direction, norm>(x)` transforms a cube of N × N × N complex numbers. N is a power of two. Real and imaginary parts lie next to each other, so the type is `tensor<N*N, 2*N>`.

## Stencils

`grid_iterate` is the one place for a loop of your own. You write the update of one column of cells from its six neighbours and itself, and say how many steps to take:

```cpp
#pragma csl vectorize
auto result = spatial::grid_iterate<8,8,128,16>(field, coeff,
  [](const spatial::tensor<7,128>& n, const spatial::tensor<1,7>& c) {
    spatial::tensor<1,128> out{};
    for (int k = 0; k < 128; ++k) {
      float value = c.data[6] * n.data[768 + k];
      for (int d = 0; d < 6; ++d) value += c.data[d] * n.data[d * 128 + k];
      out.data[k] = value;
    }
    return out;
  });
```

This is a grid of 8 × 8 × 128 cells on 8 × 8 processors for 16 steps. The exchange of the borders with the four neighbours is generated.

## What is missing

Strides, uneven tiles, factors in front of a product (the α and β of BLAS), pivoting, masks in attention, and any loop that is not a stencil. Using one of these is an error with a message.
