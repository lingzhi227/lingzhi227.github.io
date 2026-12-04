# Your first program

Multiply two matrices on sixteen processors. The program has eight lines, and one of them decides how the work is spread.

## Write it

Save this as `hls.cpp`:

```cpp
#include "spatial.hpp"

void design() {
  auto a = spatial::input<64,64>("a");
  auto b = spatial::input<64,64>("b");
  #pragma csl dataflow rows=4 cols=4 broadcast=rows_columns reduce=local fp=relaxed compute=vector
  auto c = spatial::matmul(a, b);
  spatial::output("result", c);
}
```

- `design()` is the top function. The compiler reads this function and nothing else.
- `spatial::input<64,64>("a")` is a matrix that the host sends to the chip. The size is part of the type, so every size is known before the program runs.
- `#pragma csl dataflow` belongs to the next statement. Here it asks for 4 × 4 processors, with blocks of A and B that are broadcast along rows and columns.
- `spatial::output` names the matrix that goes back to the host.

This is ordinary C++17. Any compiler can build and run it, because `spatial.hpp` also contains a plain implementation of every operator. That run is the first check of the program.

## Compile it

You need Python 3.10 to 3.13 with NumPy 2.2.6, and a Clang that knows the half-precision type `_Float16`. From the root of the repository:

```sh
python -m pip install -r requirements.txt
python tools/hls_compile.py hls.cpp -o build/my-first
```

The compiler builds the C++ natively, runs it on test matrices, checks the result, plans the sixteen processors and writes their programs. The output folder must be new, so an older result is never overwritten.

## Look at the result

| File in `build/my-first` | What is in it |
|---|---|
| `source.cpp` | The program you wrote |
| `01_frontend_ir.json` | The graph that was read from it: two inputs, one product, one output |
| `schedule.json` | The plan: who owns which tile, how many rounds, how much memory, which channels |
| `pe.csl` | The program of a processor |
| `layout.csl` | The arrangement of the sixteen processors on the chip and their connections |
| `native-output.txt` | What the C++ computed on your computer |
| `stage.json` | How far the program has come: `native_passed_sdk_pending` |

The last file is worth a look. It says that your C++ is right and that the programs for the processors are written, and also that nobody has run them yet.

## Run it on the simulator

The programs are written in CSL, the language of the Cerebras wafer-scale engine. To run them you need the Cerebras SDK 2.10.1, which you get from Cerebras. With its path set, the same test runs on simulated processors:

```sh
export PRAGMA_SDK_IMAGE=/absolute/path/to/sdk-2.10.1.sif
export PRAGMA_CS_PYTHON=/absolute/path/to/cs_python
python tools/run_profiles.py --sdk --sdk-suppress-trace \
  --select-exact sdk_examples/mesh_gemm_64x64x64_4x4_vector
```

This runs the matrix product above from the collection of [examples](../examples/), with four different pairs of matrices one after the other. [What a pass means](../what-a-pass-means/) tells you what is compared.

## Make a mistake

The compiler refuses what it cannot do well. Three edits of the program above, and the answers:

| Edit | Answer |
|---|---|
| `a` gets 65 rows | `SUMMA requires evenly divisible blocks` |
| `broadcast=everywhere` | `unsupported pragma at line 5: unsupported dataflow attributes or values` |
| Both matrices get 512 × 512 numbers | `SUMMA PE memory budget` |

The last one is the interesting one. A tile of 128 × 128 numbers needs 64 KB, and a processor has 48 KB for everything. [Fitting into 48 KB](../memory/) shows what does fit.

## Change how the data moves

Replace `broadcast=rows_columns` by `exchange=cyclic initial_align=host` and compile into a new folder. The C++ result is the same. The programs of the processors are different ones, and so is their traffic. That is the subject of [Moving the data](../moving-data/).
