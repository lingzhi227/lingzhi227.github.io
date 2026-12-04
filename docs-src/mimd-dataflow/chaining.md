# Chaining operators

One product is a warm-up. A real program is a chain, and the results between the steps should never leave the chip. Attention is a good example: three operators with three different ways to move data.

## The program

```cpp
#include "spatial.hpp"

void design() {
  auto q = spatial::input<64,128,spatial::f16>("q");
  auto k = spatial::input<64,128,spatial::f16>("k");
  auto v = spatial::input<64,128,spatial::f16>("v");
  auto kt = spatial::transpose(k);
  #pragma csl dataflow rows=8 cols=8 exchange=vertical_two_hop reduce=rotating_root order=east_first overlap=double_buffer compute=dsr fp=relaxed
  auto score = spatial::matmul(q, kt);
  #pragma csl dataflow rows=8 cols=8 partition=tiles reduce=max_sum accumulation=f16 math=sdk_half compute=dsr fp=relaxed elementwise=map
  auto probability = spatial::softmax(score, 0.08838834764831845);
  #pragma csl dataflow rows=8 cols=8 exchange=two_hop initial_align=both_axes reduce=local overlap=double_buffer compute=dsr fp=relaxed
  auto output = spatial::matmul(probability, v);
  spatial::output("output", output);
}
```

It computes softmax(Q·Kᵀ/√128)·V for 64 tokens with 128 features, on 64 processors. `1/√128` is the long number.

## Who owns what, step by step

Each processor keeps 8 tokens and 16 features of Q, K and V.

| Step | What stays | What moves | What it leaves behind |
|---|---|---|---|
| Q·Kᵀ | Q | K travels down the columns, two processors at a time. Partial sums are added along the rows | A tile of scores, 8 tokens × 8 tokens |
| softmax | The scores | Each row agrees on its maximum and then on its sum, two numbers per token | The same tile, now probabilities |
| probabilities · V | The sum | Probabilities along the rows, V along the columns | A tile of the output, 8 tokens × 16 features |

Two details show why this is worth a compiler.

**The transpose costs nothing.** `spatial::transpose(k)` does not move a number. The compiler sees Kᵀ as the second factor and picks a schedule in which tokens of K, not features, travel.

**The root rotates.** Every processor of a row has a part of each score, so the parts have to be added. If they always met in the same processor, that one would have to store the whole row. In round r they meet where the score tile of that round belongs. After eight rounds each processor was the meeting point once.

## Memory is handed over, not copied

The tile for the partial sums of step 1 is the workspace of the exponentials in step 2. The buffer in which K arrived is where V arrives in step 3. The inputs Q, K and V are never changed, so the same program can run again.

This saves memory and creates the typical error of such programs: a buffer, or a pointer into it, that is still set up for the step before. One real case is told in [Finding a wrong value](../finding-a-wrong-value/).

## How far it goes today

| Chain | Steps in the graph, inputs and outputs included | Passed in the simulator |
|---|---|---|
| Attention as above | 8 | yes, up to 128 tokens × 256 features |
| Gated feed-forward network | 10 | yes, up to 128 × 128 → 512 → 128 |
| Attention with output projection, residual, normalization and feed-forward | 23 | yes |
| One decoding step: normalized Q, K, V, rotation of pairs, attention over a cache, output, residual | 25 | yes, 3 sequences, 256 features, 512 cached positions |
| The same with the feed-forward part behind it | 35 | compiles, check in the simulator not finished |

The compiler accepts these chains because each has a checked plan. It does not combine arbitrary operators yet. That is the main thing between this project and a general tool.
