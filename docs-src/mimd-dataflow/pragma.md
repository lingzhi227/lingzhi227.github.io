# #pragma csl dataflow

Spreads the operator in the next statement over a rectangle of processors and says how its data moves.

## Syntax

```cpp
#pragma csl dataflow rows=<n> cols=<n> <option>=<value> ... fp=relaxed
auto result = spatial::<operator>(...);
```

- One pragma belongs to one statement, the next one. Empty lines in between are allowed.
- The order of the options does not matter.
- An unknown, missing or repeated option is an error. Nothing is ignored, and there are no default values.
- The pragma must be on one line. Macros inside it are not expanded.

The options are not free to combine. There are 31 accepted patterns, and each belongs to a plan that has been written and tested. The sections below show the important ones for each operator.

## Options

| Option | Values | Meaning |
|---|---|---|
| `rows`, `cols` | a number | Size of the rectangle of processors |
| `partition` | `tiles`, `contiguous`, `pencils`, `features`, `sequence` | How a tensor is cut: in two directions, as one long vector, as lines of a cube, or along one named direction |
| `broadcast` | `rows_columns`, `columns`, `host_rows`, `resident_rows`, `resident_columns` | Blocks are sent from their owner to a whole row or column. `resident` means that they are already where they are needed |
| `exchange` | `cyclic`, `two_hop`, `vertical_two_hop`, `neighbors`, `trains`, `sdk_transpose` | Blocks travel from processor to processor |
| `initial_align` | `host`, `forward`, `bidirectional`, `both_axes` | Who brings the blocks into their starting places: the host, or the processors along one or both directions |
| `reduce` | `local`, `rows`, `row_column`, `rotating_root`, `grouped_two_tree`, `max_sum`, `bidirectional_chain`, `sdk_axis`, `sparse_rows` | Where partial results are added. `local` means that each sum stays with its owner |
| `result` | `replicated`, `replicated_columns`, `feature_rows`, `feature_columns`, `input_layout`, `transposed_pencils`, ... | Who owns the result, and whether there are copies |
| `overlap` | `double_buffer` | The next block arrives while the present one is in use |
| `compute` | `vector`, `scalar`, `dsr`, `dsd`, `map`, `sdk_fft` | How the loop inside a processor is written. `scalar` exists for comparison |
| `accumulation` | `f16`, `f32`, `block_f32` | Type of the sums. `block_f32` adds blocks in half precision and the blocks in single precision |
| `math` | `sdk_half`, `sdk_float`, `sdk_stable_half` | Which implementation of square root, exponential and similar functions |
| `statistic` | `mean` | A norm is passed on as a mean and not as a sum, so that it fits into half precision |
| `fp` | `relaxed` | Permission to change the order of a sum and to use fused multiply-add. Required today |

## Matrix products

| Movement | Pattern after `rows` and `cols` | Type | Limits |
|---|---|---|---|
| Broadcast (SUMMA) | `broadcast=rows_columns reduce=local compute=vector` | single | Square mesh, 2 × 2 to 8 × 8. Sizes divisible by the mesh |
| Shift (Cannon) | `exchange=cyclic initial_align=host reduce=local compute=vector` | single | Square matrices on 4 × 4 or 8 × 8 |
| Two steps at a time | `exchange=two_hop initial_align=forward reduce=local overlap=double_buffer compute=dsr` | half | Square mesh of 4 or 8 |
| The same with sums in two levels | the line above and `accumulation=block_f32` | half, blocks in single | With `matmul_blocked` |
| Q·Kᵀ | `exchange=vertical_two_hop reduce=rotating_root order=east_first overlap=double_buffer compute=dsr` | half | Second factor is a `transpose` |
| Matrix times vector | `broadcast=columns reduce=rows compute=vector` | single | Sizes divisible by the mesh |
| Vector times matrix | `broadcast=host_rows reduce=grouped_two_tree groups=4 result=replicated_columns compute=dsr` | half | At least two groups with two or more processors |

```cpp
#pragma csl dataflow rows=8 cols=8 broadcast=rows_columns reduce=local fp=relaxed compute=vector
auto c = spatial::matmul(a, b);   // 128 x 256 times 256 x 128
```

## Factorizations

```cpp
#pragma csl dataflow rows=8 cols=8 triangle=lower update=right_looking fp=relaxed compute=vector
auto l = spatial::cholesky(a);

#pragma csl dataflow rows=8 cols=8 pivot=none update=blocked fp=relaxed compute=vector
auto lu = spatial::lu_no_pivot(a);

#pragma csl dataflow rows=8 cols=4 exchange=neighbors rotation=givens fp=relaxed compute=vector
auto r = spatial::qr_r(a);
```

`pivot=none` is written out on purpose. LU works only for matrices that need no pivoting, and the program checks this before it starts.

## Sparse matrices and solvers

```cpp
#pragma csl dataflow rows=4 cols=4 storage=csc exchange=trains reduce=row_column redistribute=transpose recurrence=resident compute=vector nnz_per_pe=512 cols_per_pe=128 rows_per_pe=128 fp=relaxed
auto solved = spatial::cg_csc<512,64>(values, rows, columns, rhs, initial, limit, tolerances);
```

`nnz_per_pe`, `cols_per_pe` and `rows_per_pe` are capacities. The memory of a processor is fixed when the program is built, so you say how many entries a processor may get at most. `recurrence=resident` keeps the whole iteration on the chip. The host starts it once and reads the answer.

## Normalization, softmax, activation

```cpp
#pragma csl dataflow rows=8 cols=8 partition=tiles reduce=bidirectional_chain weights=feature_columns accumulation=f16 math=sdk_half compute=dsr fp=relaxed
auto n = spatial::rmsnorm(x, gamma, 0.000001);

#pragma csl dataflow rows=8 cols=8 partition=tiles reduce=max_sum accumulation=f16 math=sdk_half compute=dsr fp=relaxed elementwise=map
auto p = spatial::softmax(score, 0.125);

#pragma csl dataflow rows=8 cols=8 partition=tiles math=sdk_half compute=dsr elementwise=map fp=relaxed
auto h = spatial::silu(gate);
```

## Fourier transform

```cpp
#pragma csl dataflow rows=16 cols=16 partition=pencils exchange=sdk_transpose compute=sdk_fft result=input_layout fp=relaxed
auto s = spatial::fft3d<64,spatial::fft_direction::forward,spatial::fft_norm::backward>(x);
```

`result=transposed_pencils` leaves the result in the order in which the last step produces it. This saves two exchanges, and the next operator has to expect that order.

## Other directives

| Directive | Use |
|---|---|
| `#pragma csl place x=<n> y=<n>` | Puts one small operator on one processor |
| `#pragma csl resident` | Keeps a state on the chip between calls |
| `#pragma csl vectorize` | Vector instructions for the loop of a [stencil](../operators/#stencils) |

## See also

[Operators](../operators/) · [Moving the data](../moving-data/) · [Precision and error](../precision/)
