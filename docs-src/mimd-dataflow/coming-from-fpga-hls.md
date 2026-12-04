# Coming from FPGA HLS

If you have used Vitis HLS, you already know the way of working: C++ for the mathematics, pragmas for the hardware, a fast run in C++ first and a slow run close to the hardware later. What changes is the thing that comes out.

HLS for an FPGA turns C++ into a circuit. MIMD Dataflow turns C++ into **programs**, one for each processor of a chip that already exists. There is no synthesis, no placement of gates and no clock to meet. Instead of lookup tables and block RAM, you spend processors, 48 KB of memory in each of them, and connections between neighbours.

## What corresponds to what

| In Vitis HLS | Here | What is different |
|---|---|---|
| Top function | `void design()` | Contains tensors and operators, not free loops |
| `#pragma HLS array_partition` | `rows=4 cols=4` | An array is cut over processors. Each piece can only be read by its owner |
| `#pragma HLS unroll` | More rows and columns | Every copy runs its own program and can do something different |
| `#pragma HLS pipeline II=1` | `compute=vector`, `compute=dsr` | One instruction works through a whole vector inside a processor |
| `hls::stream`, depth of the FIFO | Routes and receive buffers | The compiler plans them for each operator. You do not declare streams |
| `#pragma HLS dataflow` | [Chained operators](../chaining/) | The results stay on the chip. Today one operator follows the other on the same processors; they do not overlap |
| C simulation | Native run | The same idea |
| C/RTL co-simulation | Run in the SDK simulator | Compared number by number, often with every intermediate tile |
| Deadlock found in co-simulation | [Protocol checker](../order-of-events/) | Tries every order of events in a small model, before any run |
| Synthesis report: II, latency, LUT, BRAM | `schedule.json`: rounds, memory per processor, channels | Cycles are measured in the simulator, not estimated |
| `ap_fixed`, `half` | `float`, `spatial::f16` | [Precision](../precision/) of the sums is a separate choice |

## What to keep in mind

**Memory is the first limit.** On an FPGA you often run out of block RAM ports or DSPs. Here you run out of the 48 KB of a processor, which hold code, matrices, receive buffers and everything else.

**Moving costs more thought than computing.** A processor reads its own memory at once. A number that belongs to somebody else has to be sent, and the sender must know when the old value is no longer needed. Most of the pragma is about this.

**The algorithm is in the pragma, not in the loop order.** In HLS you rewrite loops until the tool finds the structure you want. Here you name the structure: broadcast, shift to the neighbour, two steps at a time, reduce along a row. The compiler has a checked plan for each name and refuses combinations that it does not know.

**There is no general C++.** The compiler reads a fixed set of [operators](../operators/) and one loop form for stencils. A function that it does not know is an error. It never runs slowly in a corner of the chip without telling you.

## What feels the same

```cpp
// Vitis HLS
#pragma HLS array_partition variable=A cyclic factor=4 dim=2
#pragma HLS pipeline II=1

// MIMD Dataflow
#pragma csl dataflow rows=4 cols=4 broadcast=rows_columns reduce=local fp=relaxed compute=vector
```

In both you change one line, build again and look at the report. Start with [your first program](../first-program/), then read [Thinking in space](../thinking-in-space/).
