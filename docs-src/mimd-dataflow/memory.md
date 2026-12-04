# Fitting into 48 KB

A processor has 49,152 bytes. The program, the matrices, the receive buffers and the stack share them. The compiler adds everything up before it writes a program, and refuses a design that is too large.

## Where the bytes go

A matrix product in single precision on 4 × 4 processors:

<figure>{{figure:memory}}<figcaption><ul class="legend"><li><i style="background:var(--s1)"></i>tiles of A, B and C</li><li><i style="background:var(--s2)"></i>blocks on the way</li><li><i style="background:var(--s3)"></i>recorded steps for the check</li><li><i style="background:var(--muted);opacity:.45"></i>code, stack and transfers</li></ul></figcaption></figure>

| Bytes per processor | 64 × 64, broadcast | 64 × 64, shift | 128 × 128, broadcast | 128 × 128, shift |
|---|---:|---:|---:|---:|
| Tiles of A, B and C | 3,072 | 3,072 | 12,288 | 12,288 |
| Blocks on the way | 2,048 | 1,024 | 8,192 | 4,096 |
| Recorded steps | 4,096 | 4,096 | 16,384 | 16,384 |
| Time stamps and counters | 48 | 176 | 48 | 176 |
| Reserved for code, stack, transfers | 8,192 | 8,192 | 8,192 | 8,192 |
| **Total** | **17,456** | **16,560** | **45,104** | **41,136** |

Twice the size of the matrix is four times the memory. The next step, 192 × 192 on the same sixteen processors, is refused.

The third row may surprise you. While a design is being tested, each processor keeps a copy of its sum after every round, so that the check can say *which* round went wrong. For larger programs you can leave the copies out. The final result is then still checked, and the report says that the steps in between were not seen.

## What to do when it does not fit

- **Use more processors.** 8 × 8 instead of 4 × 4 leaves a quarter of the matrix for each of them.
- **Change the movement.** Shifting needs one spare block, broadcasting two.
- **Use half precision** where the result allows it. See [Precision and error](../precision/).
- **Record less.** Counters instead of copies.

## Memory in a chain

In a chain of operators the question is not how much memory each step needs, but which memory is free at which moment. For every step the compiler notes which arrays are read, written, or no longer needed. Two arrays may share the same place only if their lifetimes do not overlap.

The graph with attention and feed-forward network, 35 steps, shows why. Its plan has 23 phases. Placed one after the other, its arrays do not fit into 64 processors. On 256 processors and with shared places, the largest processor program has 42,064 bytes after linking.

!!! note "Two numbers, not one"
    The plan is an estimate made before compiling. After compiling, the linked program is measured again. Neither number includes the depth of the stack at run time, so some space always stays free.
