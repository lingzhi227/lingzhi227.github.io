# Moving the data

A matrix product has one definition and many ways to bring the numbers together. The pragma names one of them. Here are three, two of them running in your browser.

## Broadcast and shift, side by side

<div class="pair"><div><h3>Broadcast</h3><canvas class="live" data-mode="broadcast" role="img" aria-label="One column and one row send their blocks to everybody in each round"></canvas><p>One column sends its blocks of A along the rows. One row sends its blocks of B down the columns. Everybody multiplies the same pair of block numbers.</p></div><div><h3>Shift</h3><canvas class="live" data-mode="shift" role="img" aria-label="Every processor passes its blocks to the left and up in each round"></canvas><p>Every processor passes A to the left and B up. Everybody multiplies a different pair, and after four rounds everybody has seen all of them.</p></div></div>

Both are real calculations: 64 × 64 matrices, cut into tiles for 4 × 4 processors. The four small dots in each tile show which of the four products are already in the sum.

```cpp
// Broadcast, known as SUMMA
#pragma csl dataflow rows=4 cols=4 broadcast=rows_columns reduce=local fp=relaxed compute=vector

// Shift, known as Cannon's algorithm
#pragma csl dataflow rows=4 cols=4 exchange=cyclic initial_align=host reduce=local fp=relaxed compute=vector
```

| | Broadcast | Shift |
|---|---|---|
| In each round | One column and one row send to everybody | Every processor sends both blocks to a neighbour |
| Before round 1 | Nothing to prepare | The host places the blocks along diagonals |
| Extra memory per processor | 2,048 bytes: one block of A and one of B | 1,024 bytes: one block that takes turns |
| Who uses a connection | One sender at a time, over the whole row or column | Everybody at once, over one hop |
| Why messages do not collide | A round starts only after both broadcasts and the product are finished | Even processors send first and odd ones receive first |
| Shapes today | M × K times K × N, on 2 × 2 to 8 × 8 processors | Square matrices on 4 × 4 or 8 × 8 processors |
| Order of the sum | Blocks 1, 2, 3, 4 everywhere | Starts at a different block in each processor |

The last row is why both pragmas say `fp=relaxed`. Floating-point sums depend on the order, so the two programs differ in the last digits. [Precision and error](../precision/) says how much is accepted.

## Two steps at a time

Shifting has one ugly spot. The block at the left end has to go back to the right end, across the whole row. The third way removes this long trip. It comes from [WaferLLM](https://www.usenix.org/conference/osdi25/presentation/he) and folds the ring, so that nobody sends further than two processors:

<figure>{{figure:two-hop}}<figcaption>Eight processors form the ring 0, 2, 4, 6, 7, 5, 3, 1.</figcaption></figure>

```cpp
auto a = spatial::input<256,256,spatial::f16>("a");
auto b = spatial::input<256,256,spatial::f16>("b");
#pragma csl dataflow rows=8 cols=8 exchange=two_hop initial_align=bidirectional reduce=local overlap=double_buffer fp=relaxed compute=dsr
auto c = spatial::matmul(a, b);
```

`overlap=double_buffer` adds the second idea. While a processor multiplies with one block, the next one already arrives in a second buffer. When both the product and the transfer are finished, the buffers change roles.

`initial_align` says who puts the blocks into their starting places. The host can do it. The processors can do it themselves, which is needed when the matrix is the result of an earlier step and the host has never seen it.

## When the result is short

For a matrix times a vector, the matrix should not move at all. The vector goes down the columns and the partial results are added along the rows:

```cpp
#pragma csl dataflow rows=8 cols=8 broadcast=columns reduce=rows fp=relaxed compute=vector
auto y = spatial::matmul(a, x);
```

Adding along a row of eight processors one after the other takes seven steps. With `reduce=grouped_two_tree groups=4` the processors first add inside small groups and then between the groups, at the same time in several places.

## How to choose

- **The matrices are used once and come from the host:** broadcast. It needs no preparation and takes rectangular shapes.
- **Memory is short and the matrices are square:** shift.
- **Half precision, large meshes, or the matrix comes from an earlier step:** two steps at a time.
- **One factor is a vector or a short batch:** leave the matrix in place and reduce.

The compiler will not choose for you. It checks your choice against the shapes, the types and the memory, and tells you what does not fit.

<script src="../grid.js"></script>
<script>document.querySelectorAll('canvas.live').forEach(c=>{const g=MIMD.grid(c,{});g.set(c.dataset.mode);if(matchMedia('(prefers-reduced-motion: reduce)').matches)g.finish();else new IntersectionObserver(([e])=>{e.isIntersecting?g.play():g.pause()},{threshold:.2}).observe(c)})</script>
