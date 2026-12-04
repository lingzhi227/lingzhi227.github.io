# Order of events

On a spatial chip nothing happens "at the same time". Every message takes its own time, and every processor continues when it is ready. A program is right only if it is right for every order in which things can happen.

## One round, three actors

Look at one processor during the product with broadcasts. Two transfers fill its buffers, and a task multiplies:

<figure>{{figure:order}}<figcaption>A and B arrive independently, in any order. The product waits for both. The next blocks wait for the product.</figcaption></figure>

Each arrow is a promise. Leave one out, and the program may still work nearly always.

## Try every order

The plan is turned into a small model. It knows who writes which buffer, who reads it, who signals and who waits. It does not know numbers or cycles. A checker then visits every state that can be reached, in every order:

| Model | States | Verdict |
|---|---:|---|
| Four rounds as planned | 131 | **PASS.** Every order ends, and nobody reads a wrong block |
| Without waiting for B | 21 | **UNSAFE** |
| Next round starts without waiting for the product | 95 | **UNSAFE** |

For a wrong model the checker prints the shortest way into trouble. Without the wait for B it has six steps:

1. The transfer starts writing A.
2. The transfer has finished A.
3. It signals "A is here".
4. The product has waited for this signal and goes on.
5. It takes A.
6. It takes B, and B has never been written.

You can read this list, find the missing arrow and repair it. A failed run on the chip would show a wrong number, on some days.

## A deadlock in three lines

The second kind of error is waiting in a circle. One processor sends to another over two channels. Each channel holds one message.

| Sender | Receiver |
|---|---|
| put a | get b |
| put a | get a |
| put b | get a |

The number of messages is right: two on channel a, one on channel b. There is no circle in the graph of the data. It still stops after the first step. The sender wants to put a second message on channel a, which is full. The receiver wants a message from channel b, which is empty. Both wait forever.

With room for two messages on channel a, it passes. With another order of the sender, *a, b, a*, it passes too. If you know FPGA HLS, this is the FIFO depth you found in co-simulation after an hour.

## What this proves, and what it does not

- The checker covers bounded examples, at the moment the product with broadcasts. If there are too many states, it answers **INCONCLUSIVE** and never PASS.
- The model is written next to the program template and compared by reading. It is not extracted from the CSL text. A later change by hand in the CSL would not be noticed.
- It assumes that the library for broadcasts tells the truth when it reports "finished".
- It says nothing about rounding. That is [another check](../what-a-pass-means/).

The goal is to make this a normal step of the compiler: every plan carries its promises, and no program is written before they are checked.

```sh
python tools/check_spatial_contracts.py --output build/research/spatial-contracts.json
```
