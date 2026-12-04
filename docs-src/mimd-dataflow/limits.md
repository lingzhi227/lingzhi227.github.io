# Limits and credits

What this project does not do, what it is for, and whose work it stands on.

## What it is not

- **Not a general C++ compiler.** It knows a fixed set of operators and 31 ways to spread them. Chains work if a plan for them exists.
- **Not tested on a real wafer.** All results come from the simulator of the Cerebras SDK, with at most 256 processors. The chip has about 900,000.
- **Not a language model.** Attention and feed-forward networks pass as pieces. My other project, [CSL-LLM-SDK](../../csl-llm-sdk/), runs whole models on a CS-3. It is written directly in CSL and does not use this compiler.
- **Not portable yet.** The only target is CSL for the Cerebras WSE-3. The ideas in the plan, tiles, rounds, lifetimes and promises about order, are not special to this chip. Nothing has been built for AMD's AI Engines or Tenstorrent.

## What I want to find out

Which facts does a compiler need to know about a spatial program so that it can be trusted? My present answer: who owns each number, when each buffer is free, which events wait for which, and how large an error may be. If a plan has these four, programs can be written from it, checked and chained.

The next steps follow from this: take the promises about order for every movement and not only for one, chain operators without a plan made by hand, and then run on the wafer.

## Background

The questions are older than the chips. Systolic arrays asked in the 1970s and 1980s how a calculation can be laid out so that data flows through it. Dataflow machines asked how a program can start each operation when its inputs are there. FPGA tools turned both into something that engineers use every day. I collected the papers, with a survey, in a [reading list on dataflow programming](https://github.com/lingzhi227/dataflow-programming-literatures).

Good places to start:

- H. T. Kung, [*Why Systolic Architectures?*](https://www.eecs.harvard.edu/~htk/publication/1982-kung-why-systolic-architecture.pdf), 1982
- E. A. Lee and T. M. Parks, [*Dataflow Process Networks*](https://ptolemy.berkeley.edu/publications/papers/95/processNets/), 1995
- C. He and others, [*WaferLLM*](https://www.usenix.org/system/files/osdi25-he.pdf), OSDI 2025

## Credits

The programs for the processors start from kernels that others have published:

- the **Cerebras SDK examples** (Apache 2.0) for the product with broadcasts, matrix times vector, Cholesky, sparse products and solvers; the Fourier transform calls the library of the SDK
- the **Matrix-algorithms** collection for Cannon's algorithm, LU and QR
- **WaferLLM** (Apache 2.0) for the product with two steps at a time, attention, normalization and the feed-forward network

The license texts stay in the files, and changes to the originals are described. None of these authors is involved in this project or responsible for its errors.

Cerebras, CSL and the Cerebras SDK belong to Cerebras Systems. Vitis is a trademark of AMD.
