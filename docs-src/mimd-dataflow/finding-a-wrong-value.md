# Finding a wrong value

Three errors that really happened. All three gave perfect results at first.

## The second call

Attention on 64 processors, three calls with different inputs. The first call is right. In the second one, 3,584 numbers of the score matrix are wrong. The third call is right again.

The third input had zeros for Q, so every score was zero, whatever the program did. That call could not fail. The first one could, and did not.

The reason: the last step of attention reads its matrix with jumps, one number in every eight. The processor has a descriptor for this, a small record that says "start here, jump this far". After the first call the descriptor still had the jump. The first step of the second call changed the start and the length, but not the jump, and read every eighth number.

**What it taught:** each step sets its descriptors completely and trusts nothing from before. And the tests always include a second call with dense random inputs.

## Right on sixteen processors, wrong on sixty-four

The product that shifts its blocks passed on 4 × 4 processors, four calls in a row. On 8 × 8 processors the first call was right and the next three were wrong.

The program has three buffers that take turns. After each shift the roles move on by one. With four rounds there are three shifts, and three buffers are back in their first roles at the end. With eight rounds there are seven shifts, and they are not. The host sent the next matrix to the buffer that was the input *now*, and the program then started with the buffer that had been the input at the beginning.

**What it taught:** the address that the host writes to never changes. The program has its own pointers for buffers that take turns. A test on the smallest size can hide an error by accident of arithmetic, so each movement is tested with two sizes.

## All bits right, result wrong

The feed-forward network with 512 hidden features matched the model of the chip's arithmetic in every bit and was 5.4% off. The story is in [Precision and error](../precision/).

**What it taught:** one reference is not enough. You need one that does what the chip does, and one that does what the mathematics says.

## How to look

When a check fails, the folder of the run still has everything: the inputs, the plan, the programs, and what each processor recorded. One command shows a single place and moment:

```sh
python tools/hls_debug.py path/to/run --node p3_2 --epoch 0 --step 2
```

`p3_2` is the processor in column 3 and row 2, counted from 0. `epoch` is the call and `step` the round. The answer has the block that should be there, the tile that was expected and the tile that was found, and the times.

A good order for the search:

1. **Which call?** If the first is right and a later one is wrong, something was not reset.
2. **Which round?** The first wrong round tells you whether the start, a transfer or the sum is the problem.
3. **Which processors?** One row, one column, an edge or every second one: the pattern is usually the route.
4. **Which numbers?** All of a tile means a wrong block. The last digits mean another order of the sum.

A run that does not end is a different case. The run is stopped after a time that was set before, and its state is kept. A long simulation is not a deadlock, and the report does not call it one.
