# What a pass means

"It compiles" says little, and "the output looks right" does not say much more. A program counts as passed here only after all of the following, for one exact size, precision and number of processors.

## Six levels

| Level | What has been shown |
|---|---|
| 1 | The source exists |
| 2 | The C++ runs correctly on a normal computer, and CSL was written |
| 3 | The Cerebras compiler accepts the CSL |
| 4 | **The program runs in the simulator and all its checks pass** |
| 5 | A real model with real weights gives the right answer |
| 6 | A complete application runs on a real wafer |

141 programs have reached level 4. None of them has reached level 5 or 6. The count says how many combinations work, not how many applications.

## Three results and a fourth

For the same inputs there are three calculations:

1. **The C++** on your computer.
2. **The processors** in the simulator.
3. **A reference in double precision**, written separately from the compiler.

The results of 1 and 2 are compared with 3, within a limit that was set before the run. In half precision there is a fourth one: a model of the arithmetic of the chip that follows the planned order of the sum. The processors have to match it **bit for bit**.

Both kinds are needed. Exact agreement with a model finds errors in the program. The comparison with the reference finds errors in the idea, such as a sum that loses its digits. See [Precision and error](../precision/).

## Several times in a row

A program is called four to eight times without loading it again, with different inputs: random numbers, zeros after a large matrix, inputs that mark their position, values that hit the edge of rounding. Two of the worst errors of this project appeared in the second call. Once more: [Finding a wrong value](../finding-a-wrong-value/).

## Looking inside

Where the memory allows it, each processor also keeps its tile after every round. For the attention program on 64 processors, that is 1,661,952 recorded numbers over six calls. If the last digit of one number in round 3 is wrong, the check names the processor and the round.

## Checking the checks

A test that always says yes is worse than none. So the recorded results are damaged on purpose: one bit in a tile, a block of the wrong round, a missing message, an old result instead of a new one. The check has to refuse every damaged copy. For the attention program there are 78 of them, for the decoding step 107.

## What is written down

Each program has a contract, a page that says what is computed, for which inputs, with which limits, and what was seen. Failed runs stay there, with their inputs. A later success does not erase them.

Cycles come from the simulator. They are the longest time that a single processor was busy, without the transfers from and to the host. They are good for comparing two versions of a program. They are not the speed of a real machine.
