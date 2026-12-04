# Thinking in space

A CPU asks *when* something is computed. A spatial chip also asks *where*. Every number has an owner, and a computation happens where its numbers meet.

## The chip in four facts

- It is a grid of small processors. Each one runs its own program.
- Each has 48 KB of memory for code and data. There is no shared memory and no cache.
- A processor sends data to its neighbours, and routers pass it on in the same direction without disturbing the processors in between.
- A program is a set of small tasks. A task starts when the data it waits for has arrived.

Computer architects call this MIMD, *multiple instruction streams, multiple data streams*: everybody may do something different at the same time.

## Cut the matrices, give every piece an owner

`rows=4 cols=4` cuts each 64 × 64 matrix into sixteen tiles of 16 × 16 numbers. The tile in row 2, column 3 belongs to the processor in row 2, column 3.

<figure>{{figure:tiles}}<figcaption>Each processor keeps one tile of A, one of B, and the tile of C that it has to compute (dark).</figcaption></figure>

The tile of the result also has an owner, and it never moves. The processor collects its sum in place. This is what `reduce=local` in the pragma means.

Now look at what the marked processor needs. Its tile of C is the sum of four products:

<p class="eq">C<sub>2,3</sub> = A<sub>2,1</sub>B<sub>1,3</sub> + A<sub>2,2</sub>B<sub>2,3</sub> + A<sub>2,3</sub>B<sub>3,3</sub> + A<sub>2,4</sub>B<sub>4,3</sub></p>

It owns one tile of A and one tile of B, and these two do not even belong to the same product. All the rest has to come from other processors in its row and its column. The whole question of a spatial program is in this sentence: **in which order do they come, and who sends them?**

## Three questions for every operator

| Question | In the pragma | Example |
|---|---|---|
| Who owns what? | `rows`, `cols`, `partition`, `result` | `partition=tiles`, `result=replicated_columns` |
| How do the other numbers arrive? | `broadcast`, `exchange`, `initial_align` | `exchange=two_hop initial_align=forward` |
| Where do the sums meet? | `reduce` | `reduce=local`, `reduce=rows`, `reduce=max_sum` |

A matrix product with a vector answers them differently. Its result is short, so it is better to leave the matrix where it is, send the vector down the columns, and add the partial results along the rows:

```cpp
auto a = spatial::input<256,256>("a");
auto x = spatial::input<256,1>("x");
#pragma csl dataflow rows=8 cols=8 broadcast=columns reduce=rows fp=relaxed compute=vector
auto y = spatial::matmul(a, x);
```

The operator is still `matmul`. The shapes and the pragma select another algorithm.

## Why not let the compiler choose?

Because the best answer depends on things that the program does not say: what comes next, how much memory is left, which precision is enough. An expert often knows. The compiler's job is to make the choice cheap to change and safe to use: it checks that the choice is possible, and plans every route and buffer that follows from it.

Next: [Moving the data](../moving-data/), where you can watch two answers to the same product.
