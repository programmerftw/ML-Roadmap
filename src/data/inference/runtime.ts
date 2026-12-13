import type { InferencePhase } from './types';

export const runtime: InferencePhase[] = [
  {
    id: 'pytorch',
    title: 'PyTorch Execution',
    summary: 'Follow a tensor operation from Python to the device, then explain the gaps in a trace.',
    model: 'Tensor → Operator → Dispatcher → Kernel → Result',
    lessons: [
      {
        id: 'tensor-layout',
        title: 'Find the bytes behind a tensor',
        body: [
          'A dense strided tensor describes how to read a block of storage. Its shape gives the length of each axis, its strides give the distance between neighbors in elements, and its storage offset locates the first element. The dtype tells you how many bytes to read there.',
          'A transpose can swap shape and stride entries without moving any values. A later operation may handle that layout directly, read it less efficiently, or need a contiguous copy. Check stride() and is_contiguous() before blaming the transpose for a slow operation.',
        ],
        example: 'x = torch.arange(6, dtype=torch.float32).view(2, 3) has strides (3, 1). For y = x.T the strides are (1, 3), so y[2, 1] reads element 2 × 1 + 1 × 3 = 5, exactly 20 bytes from the start.',
        question: 'After z = y.contiguous(), what happens to y[2, 1] and z[2, 1] if you set x[1, 2] = 99?',
        answer: 'y shows 99 because it still points to the same storage. Here y was noncontiguous, so z needed new storage and still shows 5. On an already contiguous input, contiguous() can return the input itself.',
      },
      {
        id: 'eager-dispatch',
        title: 'Count operations, dispatches and kernels',
        body: [
          'In eager execution, Python asks PyTorch to run each operation as it reaches it. For an operator such as add, the dispatcher uses properties of the tensors and active modes to choose an implementation. The backend can then select a kernel for the dtype, shape and layout. One operator can launch several kernels; a view may launch none.',
          'A CPU can start a small calculation quickly using vector instructions and worker threads. A GPU needs enough parallel work to repay launch and transfer costs. Keep inputs and weights on the same device across calls, and time transfers separately if the real client supplies CPU data.',
          'For inference, model.eval() changes the behavior of modules such as dropout. The torch.inference_mode() context separately suppresses gradient recording and extra bookkeeping. Neither one moves the model to a GPU.',
        ],
        example: 'For x shaped (32, 1024) and bias shaped (1024,), torch.relu(x + bias) broadcasts one bias across 32 rows. In ordinary eager CUDA execution, add writes 32,768 intermediate values and ReLU reads them back. The bias need not be copied 32 times.',
        question: 'If you replace 32 individual one-row calls with one 32-row call, which cost can fall even though the number of additions is unchanged?',
        answer: 'Python, dispatch and launch overhead are paid for one pair of operations instead of 32 pairs. Larger kernels may also occupy more of the GPU. The improvement depends on how much time the original calls spent outside arithmetic.',
      },
      {
        id: 'cuda-ordering',
        title: 'Time completion instead of submission',
        body: [
          'A CUDA stream is an ordered queue of device work. Python usually gets control back after submitting a kernel. A consumer on the same stream waits its turn automatically. For consumers on other streams, record an event after the producer and make each consumer stream wait for it. Independent work may overlap if resources allow.',
          'For end-to-end wall time, warm up, call torch.cuda.synchronize() before starting the clock and again before stopping it. For one stream, record two torch.cuda.Event(enable_timing=True) markers around the work, synchronize the end event and read start.elapsed_time(end) in milliseconds. Other streams count only if you join them into the measured interval.',
        ],
        example: 'Suppose Python returns 40 µs after submission and the result becomes ready 2,040 µs after submission. Reading a CUDA scalar with .item() immediately afterward can absorb the remaining 2,000 µs. The scalar conversion did not perform all that computation.',
        question: 'You remove .item() from every iteration and read only the final scalar. Should you expect the last read to be faster?',
        answer: 'It may wait longer because more work is queued. Total loop time can still fall: the CPU can now submit later kernels while earlier ones execute. Compare synchronized whole-loop timings, not just the last read.',
      },
      {
        id: 'allocation-lifetimes',
        title: 'Explain memory that stays reserved',
        body: [
          'PyTorch’s CUDA caching allocator keeps blocks so a later tensor can reuse them without another driver allocation. memory_allocated() measures memory occupied by tensors; memory_reserved() includes memory the allocator still holds for reuse. Driver tools can also see the CUDA context and allocations outside PyTorch.',
          'A view keeps its underlying storage alive, even when the original variable is gone. A list of outputs can do the same across requests. Reset peak statistics after warm-up and compare max_memory_allocated() with the live count after each request. A rising live count calls for a search for references.',
        ],
        example: 'x = torch.empty((4096, 4096), device="cuda", dtype=torch.float32) needs 64 MiB. Keeping row = x[0] and deleting x can pin all 64 MiB for just 16 KiB of useful values. Keeping x[0].clone() instead gives the row independent storage.',
        question: 'Will torch.cuda.empty_cache() recover the 64 MiB while the original row view is still referenced?',
        answer: 'No. The allocator cannot release storage that a live view can read. After the last reference goes away, the block can be reused even if the reserved count stays high. Flushing unused blocks on every request can add allocation overhead.',
      },
      {
        id: 'profiler-trace',
        title: 'Read a PyTorch profiler trace',
        body: [
          'Wrap a short, warmed-up run in torch.profiler.profile. Record CPU activities and, on CUDA, device activities. Use record_function to label stages such as input copy and forward. The key_averages() table groups repeated calls: self time excludes nested work, while total time includes it.',
          'Export a Chrome trace and align the CPU launch rows with the device streams. Look for idle gaps on all streams, copies on the critical path and many tiny launches. Use record_shapes=True or profile_memory=True to investigate a suspect operation, then disable profiling to measure the fix.',
        ],
        example: 'A forward region spans 9 ms on the CPU. Its child calls account for 7 ms of that interval, leaving 2 ms of self time. Two GPU streams each run a 5 ms kernel with 3 ms of overlap. Together the kernels occupy 5 + 5 − 3 = 7 ms of wall time.',
        question: 'Can you report 9 + 5 + 5 = 19 ms of request latency from this trace?',
        answer: 'No. The GPU intervals overlap each other and may overlap the CPU region. Measure from request start to the required result becoming available. Use the trace to identify which dependency delayed that endpoint.',
      },
      {
        id: 'execution-graphs',
        title: 'Decide when torch.compile pays off',
        body: [
          'torch.compile wraps a callable. On a first call, TorchDynamo captures regions of tensor operations as graphs with edges for data dependencies. The default TorchInductor backend can fuse compatible operations into one loop or kernel, keeping intermediate values in registers instead of writing them to memory.',
          'Guards check assumptions such as dtype or shape before reusing compiled code. A failed guard can trigger recompilation. A graph break instead ends capture of a region, for example when Python branches on a tensor value. Run with TORCH_LOGS="graph_breaks,recompiles" to distinguish them.',
          'A CUDA Graph solves another problem: replaying a recorded device workload with less CPU launch overhead. Replay typically reuses fixed buffer addresses and shapes. A compiler can use replay, but capturing a PyTorch operation graph alone does not guarantee it.',
        ],
        example: 'Suppose compilation adds 600 ms once and fusion cuts a repeated forward from 5 ms to 3 ms. After 300 calls the 600 ms saved exactly repays compilation. The first net win is call 301, assuming the same variant is reused.',
        question: 'What if four input shapes each need their own 600 ms compilation and each appears only 100 times?',
        answer: 'The four variants cost 2,400 ms to build and save just 800 ms in execution. Try shape buckets or dynamic shapes, then retime including padding and compilation. A faster warm call alone does not justify this deployment.',
      },
    ],
    lab: {
      title: 'Schedule two streams and a join',
      goal: 'Predict when the host finishes submitting work and when the result is usable, with and without a wait after each launch.',
      python: `def simulate(blocking):
    host = 0
    ready = {"A": 0, "B": 0}
    jobs = [("A", 6, None), ("B", 4, None), ("A", 3, "B")]
    for stream, duration, wait_for in jobs:
        host += 1
        submitted = host
        start = max(host, ready[stream], ready.get(wait_for, 0))
        ready[stream] = start + duration
        print(stream, start, "to", ready[stream])
        if blocking:
            host = max(ready.values())
    print("last submission", submitted, "result", ready["A"])

for blocking in (False, True):
    print("wait each time:", blocking)
    simulate(blocking)`,
      output: `wait each time: False
A 1 to 7
B 2 to 6
A 7 to 10
last submission 3 result 10
wait each time: True
A 1 to 7
B 8 to 12
A 13 to 16
last submission 13 result 16`,
      takeaway: 'Each submission costs one tick. The final A job depends on both streams. Change B’s duration to 9 to make that dependency visible: the first result moves to tick 14. The model assumes enough hardware for perfect overlap.',
      steps: [
        'In a fresh environment install a matching PyTorch build. For Linux CPU use python -m pip install torch --index-url https://download.pytorch.org/whl/cpu. For CUDA verify torch.cuda.is_available() first. Record torch.__version__ and the device.',
        'In trace.py define f(x) as torch.relu(x + 1) * 2. Create one 1024 × 1024 FP32 input on the device, wrap f with torch.compile and use torch.inference_mode(). Time the first compiled call separately. Check both outputs with torch.testing.assert_close.',
        'Warm each path for 10 calls. Time five blocks of 50 calls with time.perf_counter(), synchronizing CUDA at both block boundaries. Report median milliseconds per call and the number of warm calls needed to repay startup, or explain why there is no break-even.',
        'Profile five more calls per path with torch.profiler.profile and export_chrome_trace("trace.json"). Run TORCH_LOGS="graph_breaks,recompiles" python trace.py. Open the trace in Perfetto and point to one loop or kernel count that supports or challenges your timing explanation.',
      ],
    },
    sources: [
      { format: 'Guide', title: 'Let’s talk about the PyTorch dispatcher', author: 'Edward Z. Yang', url: 'https://blog.ezyang.com/2020/09/lets-talk-about-the-pytorch-dispatcher/', focus: 'Trace the dispatch key set from tensor arguments to a backend implementation.' },
      { format: 'Guide', title: 'CUDA semantics', author: 'PyTorch', url: 'https://docs.pytorch.org/docs/stable/notes/cuda.html', focus: 'Study asynchronous execution, stream dependencies and the two allocator counters.' },
      { format: 'Code', title: 'CUDA caching allocator', author: 'PyTorch', url: 'https://github.com/pytorch/pytorch/blob/main/c10/cuda/CUDACachingAllocator.cpp', focus: 'Read the opening design notes on splitting blocks and tracking stream use.' },
      { format: 'Guide', title: 'PyTorch Profiler', author: 'PyTorch', url: 'https://docs.pytorch.org/tutorials/recipes/recipes/profiler_recipe.html', focus: 'Reproduce a grouped operator table and export a trace of a short run.' },
      { format: 'Video', title: 'Research seminar: the torch.compile stack', author: 'Jason Ansel', url: 'https://www.youtube.com/watch?v=WxYEoTLgdLo', focus: 'Watch how data-dependent control flow splits capture into several graphs.' },
      { format: 'Paper', title: 'PyTorch 2: Faster Machine Learning Through Dynamic Python Bytecode Transformation and Graph Compilation', author: 'Ansel et al.', url: 'https://docs.pytorch.org/assets/pytorch2-2.pdf', focus: 'Compare Dynamo’s guards with Inductor’s decisions about loop fusion.' },
    ],
  },
  {
    id: 'compression',
    title: 'Model Compression',
    summary: 'Price each saved bit in memory, execution time and error on the tasks you care about.',
    model: 'Values → Scale → Codes → Reconstruction → Quality check',
    lessons: [
      {
        id: 'floating-point-range',
        title: 'Choose between FP16 and BF16',
        body: [
          'A floating-point number spends bits on a sign, an exponent that sets the scale and a fraction that sets the spacing within that scale. FP16 uses 5 exponent bits and 10 fraction bits. BF16 uses 8 and 7. Both cost two bytes; BF16 covers a much wider range while FP16 resolves smaller differences near 1.',
          'Storage and arithmetic can differ. A matrix multiply may read 16-bit inputs, accumulate products in FP32 and round again when writing the result. Wider accumulation reduces summation error but cannot recover an input already rounded away. Check what the target device accelerates.',
        ],
        example: 'Between 1 and 2 the FP16 spacing is 1/1024 and BF16 spacing is 1/128. Rounded to nearest, 1.002 becomes 1.001953125 in FP16 and 1.0 in BF16. Conversely, 100,000 exceeds FP16’s largest finite value of 65,504 but is in BF16 range.',
        question: 'A model has large activation spikes and nearly fills memory in FP16. What should switching to BF16 change?',
        answer: 'The wider exponent can prevent overflow on spikes, but the tensor payload stays the same size. Check small differences in logits too: a wider range comes with coarser rounding at the same magnitude.',
      },
      {
        id: 'integer-roundtrip',
        title: 'Build an integer quantizer',
        body: [
          'An affine quantizer chooses a positive step s and an integer zero point z. Encode x as q = clamp(round(x / s) + z, qmin, qmax). Decode as x̂ = s × (q − z). The zero point lets real zero land exactly on a code even when the data range is asymmetric.',
          'Signed INT8 has 256 codes and signed INT4 has 16. A common symmetric scheme sets z = 0 and uses only −127 to 127 or −7 to 7. For a nonzero group, set s to the largest absolute value divided by 127 or 7. An all-zero group can use s = 1 and all zero codes.',
        ],
        example: 'With a calibrated range of ±3.5, symmetric INT4 uses s = 0.5. An input of 1.3 maps to 3 and returns as 1.5. An input of 5 maps to the maximum code 7 and returns as 3.5. The errors are 0.2 and 1.5 respectively.',
        question: 'If you switch to INT8 but keep the same calibrated range, which error will remain large?',
        answer: 'The value 5 still clips to 3.5. More codes shrink the rounding step inside the range, but the endpoints do not move. The usual half-step error bound applies only to values inside the representable interval.',
      },
      {
        id: 'group-cost',
        title: 'Account for scales and unpacking',
        body: [
          'A single outlier can set a coarse step for an entire tensor. Per-channel or groupwise quantization gives smaller neighborhoods their own scales. These scales, any zero points and padding share the memory budget with the codes. Smaller groups can improve fidelity while increasing metadata and reads.',
          'W4A16 means four-bit weights and 16-bit activations. A suitable kernel reads packed weights, unpacks and scales tiles near the compute units and multiplies them by activations. Expanding the entire matrix to FP16 in device memory before every call can erase the bandwidth saving.',
        ],
        example: 'For 128 weights, packed INT4 needs 64 bytes. One FP16 scale brings the total to 66 bytes, or 4.125 bits per weight. Four groups of 32 need 72 bytes, or 4.5 bits per weight. The original FP16 block cost 256 bytes.',
        question: 'Does a smaller weight file guarantee lower latency for both single-token decode and a long prompt?',
        answer: 'No. Decode at small batch often spends much of its time reading weights. Prompt processing reuses those weights across many tokens and may be limited by arithmetic. Unpacking, kernel support and transfer costs can change the winner. Time the two stages separately.',
      },
      {
        id: 'gptq-awq',
        title: 'Protect the outputs a layer actually produces',
        body: [
          'Let a linear layer produce Y = WX, with calibration inputs in the columns of X. Two weight errors of equal size can change Y very differently. GPTQ approximately minimizes the squared output error between WX and the quantized layer. It uses curvature information from XXᵀ to adjust the remaining weights as columns are quantized.',
          'AWQ uses activation statistics to find important input channels and searches for channel scales. With an invertible diagonal scale D, WX = (WD)(D⁻¹X). Scaling selected weight columns before group quantization can reduce their effective rounding error after compensation. The equality holds before rounding; group scales can change too.',
          'Both methods use calibration examples. Include the prompt styles and lengths you expect, then reserve different examples for evaluation. A calibration win on ordinary prose may miss a channel that matters for code or a particular language.',
        ],
        example: 'For one input x = [20, 1], adding 0.1 to the first weight shifts the output by 2; the same error on the second shifts it by 0.1. Multiplying the first weight by 4 and dividing its input by 4 makes a 0.1 error in the scaled weight contribute 0.5.',
        question: 'If two input channels are identical on the calibration set, how could GPTQ compensate for rounding the first weight up by 0.1?',
        answer: 'Reducing the second by 0.1 would cancel that error before the second weight is rounded. Correlations in XXᵀ expose this possibility. Compensation may fail on new inputs where the channels differ, or if the second change cannot survive quantization.',
      },
      {
        id: 'gguf-layout',
        title: 'Inspect what a GGUF file contains',
        body: [
          'GGUF is a container. Its header and metadata describe properties such as the architecture and tokenizer. A tensor directory gives each tensor a name, dimensions, storage type and offset into aligned tensor data. A runtime must understand both the model architecture and the stored block types.',
          'A label such as Q4_K_M describes a quantization preset, not a promise of four bits for every parameter. Selected tensors may use higher precision. Inspect the loader’s tensor type counts and tokenizer settings before comparing two files. A different chat template can change the input before any arithmetic runs.',
        ],
        example: 'In the simpler Q4_0 block format, 32 weights share a two-byte scale and 16 bytes of packed codes. A 4,096-weight row uses 128 blocks × 18 bytes = 2,304 bytes before alignment. Its four-bit codes alone would need 2,048 bytes.',
        question: 'A 4 GiB GGUF loads on a machine with 5 GiB free. Can you promise a long-context request will fit?',
        answer: 'No. Memory mapping can make file pages resident on demand, and some tensors may move to another device. The runtime also needs a KV cache, temporary buffers and other state. Measure peak memory at the requested context and concurrency.',
      },
      {
        id: 'weight-vs-cache',
        title: 'Decide whether to compress weights or KV',
        body: [
          'Model weights are usually shared across requests. Attention keys and values are produced at runtime and grow with the number of retained tokens. For ordinary dense attention without sharing, KV payload per token is 2 × layers × KV heads × head width × bytes per element. Use the number of KV heads, not query heads.',
          'Key errors perturb attention scores before softmax; value errors change the vectors mixed by those scores. KIVI groups keys across tokens by channel and values within a token, keeping a recent window at higher precision. Actual cache savings depend on scales, that window and page allocation.',
          'Lower KV precision can fit more active sequences or reduce long-context reads. It also adds conversion work during writes and attention. Compare latency and retrieval at several depths with the same weights before changing both formats at once.',
        ],
        example: 'For 32 layers, 8 KV heads and width 128, FP16 KV costs 2 × 32 × 8 × 128 × 2 = 131,072 bytes per token. At 8,192 tokens that is 1 GiB per sequence. Ideal eight-bit KV cuts it to 512 MiB before overhead.',
        question: 'With eight such sequences, what saves more payload: cutting 6 GiB of shared weights to 3 GiB or halving the FP16 cache?',
        answer: 'The weights save 3 GiB once. Halving eight independent 1 GiB caches saves 4 GiB in the ideal case. At one sequence the cache saving is only 0.5 GiB, so the preferred target depends on concurrency.',
      },
    ],
    lab: {
      title: 'Make a small weight error matter',
      goal: 'Compare a single INT4 scale, a single INT8 scale and two INT4 scales on the same dot product.',
      python: `w = [-7.0, 7.0, -0.25, 0.25]
x = [1, 1, 8, -8]

def dot(weights):
    return sum(a * b for a, b in zip(weights, x))

print("reference", dot(w))
for bits, size in [(4, 4), (8, 4), (4, 2)]:
    limit = 2 ** (bits - 1) - 1
    restored = []
    for i in range(0, len(w), size):
        group = w[i:i + size]
        step = max(map(abs, group)) / limit or 1.0
        codes = [round(v / step) for v in group]
        restored.extend(q * step for q in codes)
    storage = len(w) * bits // 8 + 2 * (len(w) // size)
    error = abs(dot(restored) - dot(w))
    print(bits, "bits, group", size, "bytes", storage, "error", round(error, 3))`,
      output: `reference -4.0
4 bits, group 4 bytes 4 error 4.0
8 bits, group 4 bytes 6 error 0.409
4 bits, group 2 bytes 6 error 0.0`,
      takeaway: 'The shared INT4 scale rounds both small weights to zero, yet they determine the whole answer. Smaller groups win here at the same nominal byte cost as INT8. The budget counts packed codes and two bytes per scale; the arithmetic keeps Python precision.',
      steps: [
        'Install llama.cpp and the Hugging Face CLI. On macOS use brew install llama.cpp hf. Run hf download bartowski/Qwen2.5-0.5B-Instruct-GGUF Qwen2.5-0.5B-Instruct-Q8_0.gguf Qwen2.5-0.5B-Instruct-Q4_K_M.gguf --local-dir models. Record file sizes and the build ID in the benchmark output.',
        'Set M to each file path in turn. Run llama-bench -m "$M" -p 512 -n 128 -r 5 -t 4 -ngl 0. Keep the same machine and backend. Report prompt processing and generation tokens per second separately, with the spread across runs.',
        'Keep Q4_K_M fixed. Compare llama-server -m "$M" --alias local -c 4096 -np 1 -ngl 0 -ctk f16 -ctv f16 with the same command using -ctk q8_0. Only keys change; values stay FP16. Restart between runs. Verify the reported cache types and allocated MiB; if the backend rejects a type, record that limitation.',
        'Send ten prompts to /v1/chat/completions with model local, stream true, temperature 0 and max_tokens 32 under each supported configuration, including Q8_0 with FP16 cache. Hide a different four-digit code near the start or end of each long prompt and request only the code. Report exact matches out of ten and median time to first text. Which configurations meet your memory and quality limits?',
      ],
    },
    sources: [
      { format: 'Video', title: 'MIT 6.5940: LLM Deployment Techniques', author: 'MIT HAN Lab', url: 'https://www.youtube.com/watch?v=sTz2tXG1T0c', focus: 'Follow the low-batch bandwidth argument and the AWQ channel-scaling example.' },
      { format: 'Paper', title: 'GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers', author: 'Frantar et al.', url: 'https://arxiv.org/abs/2210.17323', focus: 'Trace one column update in Algorithm 1 and identify which weights can still compensate.' },
      { format: 'Paper', title: 'AWQ: Activation-aware Weight Quantization for LLM Compression and Acceleration', author: 'Lin et al.', url: 'https://arxiv.org/abs/2306.00978', focus: 'Check how amplification helps a salient channel and when the group scale also grows.' },
      { format: 'Guide', title: 'GGUF specification', author: 'ggml', url: 'https://github.com/ggml-org/ggml/blob/master/docs/gguf.md', focus: 'Locate the metadata, per-tensor types and alignment rules needed to read a file.' },
      { format: 'Code', title: 'Reference quantization kernels', author: 'llama.cpp', url: 'https://github.com/ggml-org/llama.cpp/blob/master/ggml/src/ggml-quants.c', focus: 'Pair quantize_row_q4_0_ref with dequantize_row_q4_0 to see how two codes share a byte.' },
      { format: 'Paper', title: 'KIVI: A Tuning-Free Asymmetric 2bit Quantization for KV Cache', author: 'Liu et al.', url: 'https://arxiv.org/abs/2402.02750', focus: 'Compare the key and value outlier plots and account for the residual window.' },
    ],
  },
  {
    id: 'serving',
    title: 'Serving Architecture',
    summary: 'Trace a chat request through admission, model scheduling, token streaming and cancellation.',
    model: 'Client → API → Queue → Scheduler → Model → GPU → Stream → Client',
    lessons: [
      {
        id: 'chat-contract',
        title: 'Define the API boundary with FastAPI',
        body: [
          'An API server turns HTTP into work for a model engine. In FastAPI, register POST /v1/chat/completions and accept a Pydantic body with model, messages, a generation limit and stream. Validate message roles, nonempty content and supported options before allocating engine state. Use a request ID to correlate logs and responses.',
          'OpenAI-compatible describes a wire contract. In a basic nonstreaming chat response the assistant text lives in choices[0].message.content, with finish_reason on the choice. Supporting this route does not imply tool calling, structured output or every sampling option. Document the subset and reject unsupported options explicitly.',
          'An async route can await an engine without tying up the event loop. Calling a blocking model.generate() inside async def still stalls other requests. Keep a long-lived engine behind the route; loading a separate GPU model in every web worker can multiply weight memory.',
        ],
        example: 'A minimal body is {"model":"local","messages":[{"role":"user","content":"Name a moon"}],"max_tokens":8,"stream":false}. A client can read “Europa” from the assistant message and check whether generation stopped normally or hit the length cap.',
        question: 'If you add three more API processes to one process that loads a 5 GiB model at startup, what memory cost should you plan for without weight sharing?',
        answer: 'Four independent copies can take 20 GiB just for weights. More web workers help only if the bottleneck is in the frontend. Multiple frontends can instead submit requests to a shared engine with one scheduling policy.',
      },
      {
        id: 'request-clock',
        title: 'Locate the wait before the first token',
        body: [
          'The frontend applies the model’s chat template and tokenizer, checks the resulting prompt length and enqueues a request. The scheduler admits work and reserves cache space. During prefill the model processes prompt tokens on the accelerator and the final position supplies logits for the first sampled token.',
          'During ordinary decode, each next step consumes the previously sampled token and extends the KV cache. The engine returns token IDs to a detokenizer, which releases text to the response stream. Stop conditions include an end token, a stop string and the output budget.',
          'Measure client time to first text from request submission to the first nonempty content delta. A response header or role announcement can arrive earlier. Record queue wait and prefill with server-side spans, and measure the remaining gaps at the client without subtracting unsynchronized clocks.',
        ],
        example: 'In a serial example, inbound transport takes 4 ms, preparation 6 ms, queueing 35 ms, prefill and sampling 40 ms, and delivery 5 ms. First text arrives at 90 ms. Four more single-token events 12 ms apart put the fifth at 138 ms.',
        question: 'If you halve the four decode gaps but leave everything before the first text unchanged, when do the first and fifth pieces arrive?',
        answer: 'The first still arrives at 90 ms. The fifth arrives at 90 + 4 × 6 = 114 ms. A faster decode kernel cannot repair a slow queue or long prefill in this example.',
      },
      {
        id: 'queue-admission',
        title: 'Bound the queue before overload',
        body: [
          'The waiting queue holds accepted work that is not yet running. Bound it by request count and consider token cost too: one long prompt may consume more prefill work than dozens of short ones. Reject impossible requests before queueing and expire requests that can no longer meet their deadlines.',
          'Set an admission policy for scarce capacity. A full service can return HTTP 503 before streaming starts; a per-client rate limit can return 429. A client should limit retries and add jitter so a burst of failures does not return as a synchronized burst of retries.',
        ],
        example: 'Suppose a busy engine completes 20 similar requests per second while 25 arrive each second. Without rejection, the backlog grows by about 5 per second. An initially empty 40-place waiting queue fills in roughly 8 seconds at those steady rates.',
        question: 'If you double the queue to 80 places but keep the same rates, what happens to a request joining the back of the nearly full FIFO queue?',
        answer: 'With 80 jobs ahead and 20 completions per second, its wait approaches 4 seconds instead of 2. The larger queue absorbs a longer burst, but sustained throughput is unchanged. Variable lengths make a simple count less predictive.',
      },
      {
        id: 'continuous-batches',
        title: 'Rebuild the batch at each model step',
        body: [
          'A static batch starts a group together and may hold its slots until the longest output finishes. Continuous batching lets the scheduler retire completed sequences and admit others between iterations. Each sequence retains its own position, stopping rules and mapping to KV pages even when its row in the batch changes.',
          'A scheduler can cap active sequences, available cache pages and tokens processed per iteration. Decode often needs one input token per active sequence. A new prompt can need thousands. Chunked prefill divides that prompt across iterations to leave room for ongoing decodes, trading some new-request latency for smoother streams.',
        ],
        example: 'A step has a budget of 256 input tokens. With 64 active one-token decodes scheduled first, 192 slots remain for prefill. A 500-token prompt can enter as chunks of 192, 192 and 116 over three steps if the active count stays fixed and cache space is available.',
        question: 'A decode finishes after step one. With the same policy and no other arrivals, how large can the second prompt chunk be?',
        answer: 'There are now 63 decodes, so up to 256 − 63 = 193 prompt tokens fit. That leaves 115 for the third step. A free sequence slot alone is insufficient if the engine cannot allocate the needed KV pages.',
      },
      {
        id: 'stream-framing',
        title: 'Turn token IDs into a text stream',
        body: [
          'With stream set to true, a chat server can send server-sent events (SSE) over one HTTP response. FastAPI’s StreamingResponse can consume an async iterator with media_type="text/event-stream". Yield a data: line and a blank line per event. In a typical Chat Completions stream, JSON chunks carry choices[0].delta and a final data: [DONE] ends the stream.',
          'A sampled token may contain only part of a UTF-8 character, and a text delta can contain multiple tokens. Network reads can split or combine events. Buffer bytes until an event is complete or use an incremental decoder and a line parser. Append only content deltas for the chosen index; handle role, finish and optional usage events separately.',
        ],
        example: 'One event sets delta.role to assistant. The next two carry delta.content values "New" and " York". A finish event has an empty delta. The displayed text is "New York": preserve the leading space, and do not count the role or finish event as text.',
        question: 'A socket read ends in the middle of a JSON string. Should the client parse it now, retry the request or wait?',
        answer: 'Wait for the event delimiter, retaining the partial bytes. Parse each complete event once and keep any trailing fragment. If the connection closes before the expected terminator, mark the response incomplete instead of silently treating it as a normal stop.',
      },
      {
        id: 'cancel-work',
        title: 'Stop work when a client leaves',
        body: [
          'A slow reader can fill the server’s outgoing buffers. Give each request a bounded output channel. If a consumer falls behind, pause its work where supported or abort it after a deadline. Waiting on one full channel inside the shared scheduling loop can freeze unrelated streams.',
          'A disconnected socket does not automatically unschedule GPU work. Propagate transport cancellation to the engine using the request ID. In a generator’s cleanup path, close its upstream iterator and abort unfinished work. Remove queued jobs or stop active ones at a safe step boundary, then return their KV pages when no in-flight kernel uses them.',
          'Make cleanup safe to repeat: a disconnect and a normal finish can race. Once streaming headers are sent, a new HTTP status is too late. Record the terminal reason, and distinguish a partial stream from a clean finish at the client.',
        ],
        example: 'Request A closes after 12 of a possible 512 tokens. B shares the current GPU batch. The engine can let that step finish, discard A’s late output and omit A from the next batch. B keeps its own cache mapping and continues.',
        question: 'The API reports zero connected clients but engine metrics show ten active sequences for another minute. What would you check first?',
        answer: 'Join disconnect, abort and scheduler-retirement logs by request ID. Missing aborts suggest a broken cancellation path; acknowledged aborts without retirement point farther downstream. Check live page counts, since a reusable memory pool need not shrink after release.',
      },
    ],
    lab: {
      title: 'Reassemble a fragmented chat stream',
      goal: 'Recover text across a split UTF-8 character, multiple events per read and an interrupted response.',
      python: `import json

def event(delta):
    body = {"choices": [{"delta": delta}]}
    return ("data: " + json.dumps(body, ensure_ascii=False) + "\\n\\n").encode()

def read(chunks):
    buf, text = b"", ""
    for chunk in chunks:
        buf += chunk
        while b"\\n\\n" in buf:
            frame, buf = buf.split(b"\\n\\n", 1)
            data = frame.decode()[6:]
            if data == "[DONE]":
                return "complete: " + text
            delta = json.loads(data)["choices"][0]["delta"]
            text += delta.get("content", "")
    return "incomplete: " + text

wire = event({"role": "assistant"}) + event({"content": "café"})
cut = wire.index("é".encode()) + 1
end = event({"content": "!"}) + b"data: [DONE]\\n\\n"
print(read([wire[:cut], wire[cut:] + end]))
print(read([wire, end[:8]]))`,
      output: `complete: café!
incomplete: café`,
      takeaway: 'The parser waits for a complete frame before decoding. It models one data line per event with LF endings. For general SSE, handle CRLF, comments and multiple data lines too. A clean socket EOF alone does not prove generation finished.',
      steps: [
        'Run a local backend with llama-server -m "$M" --alias local --host 127.0.0.1 --port 8080 -c 4096 -np 2, where M points to the Qwen2.5 Instruct GGUF from the compression project. Confirm the model ID with curl http://127.0.0.1:8080/v1/models.',
        'Run python -m pip install fastapi uvicorn httpx. In gateway.py build a FastAPI app with a typed POST /v1/chat/completions route. Validate model, messages and a 1–256 output limit. Limit active streams to two. Use put_nowait on an asyncio.Queue(maxsize=1) for overflow and return 503 on QueueFull before sending headers.',
        'Forward with httpx.AsyncClient.stream to the backend. Keep the upstream context open for the full StreamingResponse iterator. On completion or cancellation, close the upstream response and release the slot in finally. Log request ID, enqueue, first content and cleanup times. Run uvicorn gateway:app --port 8000 --workers 1.',
        'Save a body with model local, stream true, max_tokens 256 and a long counting request in chat.json. Run curl -N -H "Content-Type: application/json" --data-binary @chat.json http://127.0.0.1:8000/v1/chat/completions from four terminals. Hold two active while testing the queue. Confirm two streams, one waiter and one 503.',
        'Interrupt one active curl after first text. Verify the waiting request starts, the other active stream reaches [DONE], and backend logs show the abandoned generation stops early. At rest require zero active and waiting IDs. Also test an empty messages array: reject it before contacting the model.',
      ],
    },
    sources: [
      { format: 'Guide', title: 'OpenAI-compatible server', author: 'vLLM', url: 'https://docs.vllm.ai/en/stable/serving/online_serving/openai_compatible_server/', focus: 'Check supported routes, chat template requirements and server-specific options.' },
      { format: 'Guide', title: 'Custom response: StreamingResponse', author: 'FastAPI', url: 'https://fastapi.tiangolo.com/advanced/custom-response/#streamingresponse', focus: 'Follow the iterator lifetime and set the response media type explicitly.' },
      { format: 'Paper', title: 'Orca: A Distributed Serving System for Transformer-Based Generative Models', author: 'Yu et al.', url: 'https://www.usenix.org/conference/osdi22/presentation/yu', focus: 'Walk through iteration-level scheduling as short requests leave a running batch.' },
      { format: 'Video', title: 'SOSP ’23: Efficient Memory Management for Large Language Model Serving with PagedAttention', author: 'Kwon et al.', url: 'https://www.youtube.com/watch?v=UdNocRPQS3Y', focus: 'Connect KV block allocation and reclamation to the number of requests that fit.' },
      { format: 'Guide', title: 'Server-sent events', author: 'WHATWG', url: 'https://html.spec.whatwg.org/multipage/server-sent-events.html', focus: 'Compare the lab parser with the event stream grammar and dispatch rules.' },
      { format: 'Code', title: 'AsyncLLM request lifecycle', author: 'vLLM', url: 'https://github.com/vllm-project/vllm/blob/main/vllm/v1/engine/async_llm.py', focus: 'Trace generate from registration to output delivery, generator exit and abort.' },
    ],
  },
];
