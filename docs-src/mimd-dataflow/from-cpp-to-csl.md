# From C++ to CSL

The compiler takes five steps. Each one writes its result into the output folder, so you can see where a decision was made.

## The five steps

| Step | What happens | File to look at |
|---|---|---|
| 1. Read | Clang parses the C++. Only `design()` is used. Every pragma is read word by word, and unknown words are errors | `00_clang_ast.json`, `01_frontend_ir.json` |
| 2. Check | Shapes, types, order of dependencies, ranges. Does the pragma fit the operator and its neighbours? | `02_checked_ir.json` |
| 3. Plan | Tiles and owners, rounds, buffers and their lifetimes, channels, memory per processor | `schedule.json` |
| 4. Write | CSL for the processors, the layout, the interface to the host | `pe.csl`, `layout.csl` |
| 5. Run in C++ | The same source, compiled for your computer, on test inputs | `native-output.txt`, `reference.json` |

## The graph

After step 1 your program is a list of nodes. The matrix product becomes four of them. This is the one in the middle:

```json
{
  "id": "c",
  "op": "matmul",
  "shape": [64, 64],
  "inputs": ["a", "b"],
  "line": 6,
  "dataflow": {"rows": 4, "cols": 4, "broadcast": "rows_columns",
               "reduce": "local", "fp": "relaxed", "compute": "vector"}
}
```

The compiler only looks at this structure. Names play no role: call a variable `attention` or `x`, the result is the same. A chain is recognized by its connections and shapes.

## The plan

Step 3 turns the node into work for sixteen processors. A part of the plan for the product with broadcasts:

```json
{
  "profile": "mesh_gemm.v1",
  "P": 4, "Mt": 16, "Kt": 16, "Nt": 16,
  "rounds": 4,
  "stages": [
    {"id": "broadcast_A", "axis": "row", "root": "round"},
    {"id": "broadcast_B", "axis": "column", "root": "round"},
    {"id": "compute", "after": ["broadcast_A", "broadcast_B"],
     "operation": "C += A_panel * B_panel"}
  ],
  "numeric_policy": "explicit relaxed FMA; increasing global K order"
}
```

`after` is the important word. The product of a round may start only when both blocks are there. [Order of events](../order-of-events/) takes this line and tests it.

The plan also gives every shared thing of a processor one owner at a time: the channels, the queues, the tasks, the registers that describe vectors. Two operators that would claim the same one at the same time cannot be chained.

## The programs

The compiler does not invent kernels. For each movement there is a template, a CSL program that starts from a published and tested one: the examples of the Cerebras SDK, the Matrix-algorithms collection or WaferLLM. The plan fills in sizes, types, channels and the connections between steps, and adds what a program needs to be run and checked many times. The original license texts stay in the files.

How much code that is:

| Program | C++ | CSL |
|---|---:|---:|
| Matrix product, broadcast | 8 lines | 264 lines |
| Matrix product, shift | 8 lines | 262 lines |
| Attention | 14 lines | 1,211 lines |

A processor program is small, and that is a good thing. All sixteen processors get the same text. Their position decides who sends and who receives.

## Why not MLIR?

The folders follow the usual structure: frontend, IR, analyses, transformations, conversion, runtime. The implementation is plain Python with a typed graph of its own, not MLIR dialects. While the question is still *which* facts a plan has to contain, a small compiler is easier to change.
