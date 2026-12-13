import type { InferencePhase } from './types';

export const operations: InferencePhase[] = [
  {
    id: 'metrics',
    title: 'Performance Metrics',
    summary: 'Measure the wait, the pace of a stream and how much traffic a server can handle on time.',
    model: 'Send → First token → Token gaps → Last token',
    lessons: [
      {
        id: 'stream-clock',
        title: 'Put a clock on a streaming response',
        body: [
          'Record three timestamps on the same monotonic client clock: request sent, first generated content received and last generated content received. Time to first token (TTFT) includes transit, waiting for a batch, processing the prompt and delivering the first token. An HTTP header or an empty role update does not count as generated content.',
          'For N output tokens, there are N − 1 gaps after the first. Average time per output token (TPOT) is (last − first) / (N − 1). Report it as undefined for one token. End-to-end latency to the last token is TTFT + (N − 1) × TPOT for a multi-token response. If you time stream closure instead, label that extra wait.',
          'Keep the individual gaps too. A proxy can buffer several tokens into one event. The gap between events describes visible pauses, while TPOT divides by the actual token count. Use server usage counts when available; counting network chunks can make decode look much slower.',
        ],
        example: 'A request sent at 0 ms produces five tokens at 300, 320, 340, 440 and 460 ms. TTFT is 300 ms and TPOT is 160 / 4 = 40 ms, or 25 tokens/s after startup. The reader still hits a 100 ms pause.',
        question: 'If a queue adds 200 ms before these same five tokens, which numbers change?',
        answer: 'TTFT rises to 500 ms and total latency to 660 ms. The token timestamps all shift together, so TPOT stays at 40 ms and the longest pause stays at 100 ms.',
      },
      {
        id: 'throughput-and-concurrency',
        title: 'Separate the speed of one stream from the speed of the fleet',
        body: [
          'Throughput needs a numerator and a shared wall-clock interval. For a finite run, divide completed requests or their generated tokens by the time from first send to final completion. Report input tokens separately: a long prompt can inflate total tokens/s without delivering any more text.',
          'Concurrency counts requests in flight, including those waiting at the boundary you measure. Batch size counts work selected for one engine step. When several streams share a weight read, aggregate tokens/s can climb even as a larger step makes each reader wait longer.',
          'In steady state, Little’s law relates averages: in-flight requests = completions/s × seconds per request. Use the same population and boundary for all three terms. A growing backlog violates the steady-state assumption, and a p99 latency cannot replace the mean.',
        ],
        example: 'Over a steady 60 s, 240 requests finish with 120 output tokens each. That is 4 requests/s and 480 output tokens/s. At a mean latency of 3 s, expect about 12 requests in flight, even if the GPU usually decodes fewer streams at once.',
        question: 'Eight streams each decode at 30 tokens/s. Sixteen each decode at 22 tokens/s. Who benefits from doubling concurrency?',
        answer: 'During continuous decode the server rises from 240 to 352 tokens/s. Each reader slows from about 33 to 45 ms per token. A batch job may benefit while an interactive service with a 40 ms limit misses its target.',
      },
      {
        id: 'tail-and-goodput',
        title: 'Count requests that meet the promise',
        body: [
          'Sort latencies from fastest to slowest. With nearest-rank percentiles, p95 is observation number ceil(0.95 × count), starting at one; p99 reaches farther into the slow tail. A few long prompts can delay many short ones. Break out prompt-length groups before blaming decode.',
          'Choose a service level objective (SLO), such as first content within 500 ms and TPOT at most 50 ms. Goodput counts successful requests meeting both limits per second. Check both limits on each request. Separate percentile summaries lose the information about which requests failed both.',
          'Publish sample size, timeouts, errors and rejections alongside latency. Percentiles over successes can improve when the slowest requests time out. A p99 from 100 requests depends on just the last few observations; repeat longer runs to see whether the tail is stable.',
        ],
        example: 'In 20 s, 1,000 requests succeed. Of these, 40 miss TTFT, 30 miss TPOT and 10 miss both. Unique misses = 40 + 30 − 10 = 60. Throughput is 50 requests/s, but goodput is 940 / 20 = 47 requests/s.',
        question: 'Both p95 values meet their individual limits. Can you promise that 95% of requests met both?',
        answer: 'No. In this run each metric fails on less than 5% of requests, yet only 94% pass both. The two sets of slow requests overlap only partly.',
      },
      {
        id: 'device-signals',
        title: 'Read GPU and memory utilization together',
        body: [
          'In nvidia-smi, GPU utilization measures the fraction of a sample interval with a kernel running. A small kernel can keep that number high while using few compute units. Memory utilization measures time spent reading or writing device memory, not the fraction of peak bandwidth achieved.',
          'Memory used divided by memory total answers a different question: how much device capacity is occupied? An engine may reserve most memory for key/value (KV) cache blocks at launch. Compare live cache occupancy, waiting requests and preemptions with that reservation.',
          'Change one workload dimension to test a diagnosis. If adding streams raises output tokens/s at unchanged GPU utilization, the original workload had spare capacity. For a bandwidth claim, compare profiler bytes per second against sustainable bandwidth on that device.',
        ],
        example: 'A 24 GiB card shows 21 GiB used, 98% GPU utilization and 55% memory utilization. Capacity occupied is 87.5%. Neither 55% nor 87.5% tells you how many bytes per second moved.',
        question: 'After traffic stops, 21 GiB stays allocated while live cache occupancy falls to zero. Is this evidence of a leak?',
        answer: 'Not by itself. A reserved pool stays allocated so blocks can be reused. Repeat equal bursts and check whether the idle allocation grows or available blocks fail to return.',
      },
      {
        id: 'load-shape',
        title: 'Design a benchmark that can expose overload',
        body: [
          'A closed-loop client replaces each finished request. It is useful for sweeping concurrency, but when service slows, it sends less work. An open-loop client schedules arrivals independently. Record scheduled and actual send times so a saturated load generator cannot hide the wait before submission.',
          'Fix model revision, tokenizer, precision, engine version and cache policy. Warm up compilation separately. Start with fixed input and output lengths, then replay a representative mix including long prompts, shared prefixes and bursts. Record actual token counts and verify output quality when changing precision.',
          'Plot offered load against achieved throughput, goodput and tail latency. Choose the highest repeatable load that meets the objective without a growing queue. Keep a slower operating point for bursts. The fastest result from a short, already warm run is a poor capacity estimate.',
        ],
        example: 'At 8 requests/s a service completes 8/s with p95 TTFT of 350 ms. Offered 12/s, it completes 10/s with p95 of 1.4 s. With no drops, about 120 requests accumulate in a minute. A fixed-concurrency test could quietly slow its sends to 10/s.',
        question: 'The generator schedules 12 requests/s but sends only 9/s and the server queue is empty. Where should you look first?',
        answer: 'Measure send lag and client CPU, connection limits and concurrency caps. The server has only seen 9/s. Move or split the generator and verify the offered rate before attributing the limit to the GPU.',
      },
    ],
    lab: {
      title: 'Find the faster run that serves fewer readers on time',
      goal: 'Reconstruct request-level TPOT and compare tail latency, throughput and goodput for two synthetic runs.',
      python: `from math import ceil

def percentile(values, p):
    return sorted(values)[ceil(p * len(values) / 100) - 1]

# name, wall seconds, fast requests, fast TTFT, slow TTFT, gap in ms
runs = [("A", 10, 96, 120, 800, 30), ("B", 8, 70, 200, 900, 40)]
for name, seconds, fast, low, high, gap in runs:
    first = [low] * fast + [high] * (100 - fast)
    tokens = 11
    last = [t + (tokens - 1) * gap for t in first]
    tpot = [(b - a) / (tokens - 1) for a, b in zip(first, last)]
    good = sum(a <= 500 and b <= 50 for a, b in zip(first, tpot))
    print(name, "p95/p99 ms:", percentile(first, 95), percentile(first, 99))
    print("tokens/s:", len(first) * tokens / seconds, "good req/s:", good / seconds)`,
      output: `A p95/p99 ms: 120 800
tokens/s: 110.0 good req/s: 9.6
B p95/p99 ms: 900 900
tokens/s: 137.5 good req/s: 8.75`,
      takeaway: 'B delivers 25% more tokens per second but fewer timely responses. Change only the TTFT limit to 900 ms and predict which run wins.',
      steps: [
        'On a Linux host with a supported NVIDIA GPU and driver, create a clean environment with uv venv --python 3.12, then source .venv/bin/activate and run uv pip install vllm --torch-backend=auto. Record vllm --version, nvidia-smi and the downloaded model revision.',
        'Start vllm serve Qwen/Qwen2.5-0.5B-Instruct --host 127.0.0.1 --port 8000 --max-model-len 2048 --no-enable-prefix-caching. In another terminal check curl -fsS http://127.0.0.1:8000/health and sample nvidia-smi --query-gpu=timestamp,utilization.gpu,utilization.memory,memory.used,memory.total --format=csv -l 1 during the sweep.',
        'Activate the same environment in a client terminal. Run vllm bench serve --model Qwen/Qwen2.5-0.5B-Instruct --dataset-name random --random-input-len 256 --random-output-len 64 --ignore-eos --seed 7 --num-warmups 5 --num-prompts 200 --max-concurrency 1 --percentile-metrics ttft,tpot,e2el --metric-percentiles 50,95,99 --goodput ttft:500 tpot:50 --save-result. Repeat at 4 and 16 in flight.',
        'Remove --max-concurrency and try --request-rate at 80% and 110% of your best completed requests/s. Check actual sends, failures and the waiting queue at /metrics. Keep trials finite and stop if the queue keeps growing. Repeat the two settings nearest the limit three times with at least 1,000 requests each.',
        'Deliver a run sheet with versions, token counts, device samples, failures, p95/p99 TTFT, p95 TPOT, output tokens/s and goodput. Select a rate where at least 95% of attempts meet both limits and the queue stays bounded in every repeat, or report that none qualified.',
      ],
    },
    sources: [
      {
        format: 'Video', title: 'Are LLM Performance Benchmarks Reliable?', author: 'Ashok Chandrasekar & Jason Kramberger',
        url: 'https://www.youtube.com/watch?v=l1-D89bAuOA',
        focus: 'Watch the load generator fall behind its target. Identify the client timestamps needed to distinguish that delay from server queueing.',
      },
      {
        format: 'Guide', title: 'Benchmark CLI', author: 'vLLM',
        url: 'https://docs.vllm.ai/en/stable/benchmarking/cli/',
        focus: 'Recompute TPOT and inter-token latency for the example where a single streamed event contains several tokens.',
      },
      {
        format: 'Code', title: 'Online serving benchmark', author: 'vLLM',
        url: 'https://github.com/vllm-project/vllm/blob/main/vllm/benchmarks/serve.py',
        focus: 'Trace the request-rate generator, the concurrency limit and the calculation of goodput. Locate the timer used for the throughput denominator.',
      },
      {
        format: 'Guide', title: 'NVIDIA System Management Interface', author: 'NVIDIA',
        url: 'https://docs.nvidia.com/deploy/nvidia-smi/index.html',
        focus: 'Compare the definitions under Utilization and FB Memory Usage before interpreting a device sample.',
      },
      {
        format: 'Paper', title: 'The Tail at Scale', author: 'Jeffrey Dean & Luiz André Barroso',
        url: 'https://research.google/pubs/the-tail-at-scale/',
        focus: 'Follow the fan-out example. Explain why a request waiting for many workers sees slow responses more often than any one worker does.',
      },
    ],
  },
  {
    id: 'distributed',
    title: 'Distributed Inference',
    summary: 'Decide what to replicate, what to split and when moving data costs more than the compute saved.',
    model: 'Place weights → Route work → Exchange partial results → Reuse state',
    lessons: [
      {
        id: 'replica-or-shard',
        title: 'Choose between data and model parallelism',
        body: [
          'With data parallelism (DP), each replica can answer a different request using a complete model. During inference there are no gradient updates to synchronize. Independent dense replicas can run at different speeds, but each needs its own weights and room for active sequences.',
          'Model parallelism partitions the work of one model across devices. Tensor, pipeline and expert parallelism cut it along different boundaries. A replica can itself be a group of GPUs. Estimate weights, cache at target context and concurrency, temporary buffers and runtime overhead on the busiest device, not just total cluster memory.',
        ],
        example: 'Four 24 GiB GPUs must serve 32 GiB of weights. If a two-way split places 16 GiB of weights plus 6 GiB of cache and workspace on each card, two independent two-GPU replicas fit. Four single-GPU replicas do not.',
        question: 'One GPU in the first pair fails. How many complete copies can still accept new work?',
        answer: 'One. Its two ranks still hold every required shard. The healthy GPU in the broken pair holds only part of the model, so remove that entire replica from routing until it recovers.',
      },
      {
        id: 'tensor-split',
        title: 'Split a matrix multiplication across GPUs',
        body: [
          'Tensor parallelism (TP) splits a layer. Partition the columns of a first weight matrix so each GPU computes a different slice of the hidden vector from the same input. An elementwise activation can stay local because it does not mix those slices.',
          'Partition the rows of the next weight matrix to match. Each rank now computes a contribution to every output coordinate. A sum all-reduce adds the contributions and returns the full result to every rank. Pairing the two splits avoids gathering the entire intermediate vector between projections.',
        ],
        example: 'After activation the hidden vector is [2, 3, 5, 7]. For output weights [1, 4, 2, 3], rank 0 computes 2 × 1 + 3 × 4 = 14. Rank 1 computes 5 × 2 + 7 × 3 = 31. Summing gives 45 on both ranks.',
        question: 'If the output bias is 6 and each rank adds it before the sum, what goes wrong?',
        answer: 'The reduction returns 14 + 6 + 31 + 6 = 57 instead of 51. Apply the bias once after the reduction or deliberately partition its contribution.',
      },
      {
        id: 'pipeline-bubbles',
        title: 'Fill a pipeline with independent work',
        body: [
          'Pipeline parallelism (PP) assigns consecutive groups of layers to stages. Each stage passes activations to the next, which can mean fewer cross-node exchanges than splitting every layer. A single token still has to traverse all stages before the next token in that sequence is known.',
          'Split independent sequences into microbatches. Stage one can begin the next microbatch while stage two handles the previous one. Empty slots during fill and drain are pipeline bubbles. At steady load the slowest stage sets the pace, so balance measured stage time rather than layer count.',
        ],
        example: 'Four equal stages need 2 ms each. Ignoring transfers, one microbatch takes 8 ms. Eight microbatches finish in (4 + 8 − 1) × 2 = 22 ms. Only 8 of 11 slots per stage do useful work.',
        question: 'If the last stage takes 5 ms instead, when do the first and eighth microbatches finish?',
        answer: 'The first finishes at 2 + 2 + 2 + 5 = 11 ms. The last stage then releases one every 5 ms, so the eighth finishes at 46 ms. More queued work cannot shorten that stage.',
      },
      {
        id: 'expert-routing',
        title: 'Follow a token through a mixture of experts',
        body: [
          'In a mixture-of-experts layer a router picks the top k experts per token and assigns combination weights. Expert parallelism (EP) places different experts on different ranks. Group token activations by destination, dispatch them in an all-to-all exchange and run each local expert on its assigned rows.',
          'Send results back, restore token order and combine the outputs with the router weights. A popular expert can delay the entire step while other devices wait. Inspect assignments per rank and transfer sizes; a balanced count of stored experts says little about actual work.',
        ],
        example: 'With 128 tokens and top-2 routing, there are 256 assignments. Four ranks receive 112, 48, 48 and 48. The busiest rank gets 1.75 times the average of 64. For a token with weights 0.7 and 0.3, expert outputs 10 and 20 combine to 13.',
        question: 'Would doubling link bandwidth erase this imbalance?',
        answer: 'It can shorten dispatch and return, but the busiest rank still computes 112 assignments. If expert compute dominates, consider changing placement or replicating a hot expert and splitting its traffic where the runtime supports it.',
      },
      {
        id: 'collective-cost',
        title: 'Price communication on the actual topology',
        body: [
          'A rank is a participant in a communication group. NVIDIA’s NCCL library implements collective operations such as all-reduce and all-gather on GPUs. Ranks must agree on the collective sequence and compatible buffers. A late participant can leave peers waiting even on a fast link.',
          'Estimate exposed time as startup cost per exchange plus bytes moved divided by effective bandwidth, minus useful overlap. Small decode messages often pay mostly startup; long prompt batches move more bytes. Use measured collective times for the relevant message sizes because the algorithm and number of links change the traffic.',
          'On a multi-GPU node, inspect NVLink and PCIe paths. Across nodes, check the network interface selected by NCCL and measure it. Try TP within a fast group and PP across nodes, then compare against wider TP on the same prompts. Pipeline bubbles can outweigh a saving in network traffic.',
        ],
        example: 'A decode step has 40 layers and two exposed reductions per layer. If a reduction rises from 10 to 60 microseconds across nodes, the added delay is 80 × 50 microseconds = 4 ms per step.',
        question: 'A wider split saves 3 ms of matrix work but adds that 4 ms. Does the reader see faster decode?',
        answer: 'No. With no further overlap, each step takes 1 ms longer. The wider split might still be necessary for memory, but it has not improved single-stream latency.',
      },
      {
        id: 'kv-handoff',
        title: 'Move or recompute the distributed KV cache',
        body: [
          'For each cached token, every attention layer needs its keys and values. Pipeline stages keep state for their own layers. Tensor ranks may split KV heads or duplicate them when there are too few heads to divide evenly. Check the actual layout before dividing a memory estimate by GPU count.',
          'With separate prefill and decode workers, the prefill worker can send cache blocks instead of making decode process the prompt again. The receiver reserves space, maps the blocks to its layout and waits for completion before reading them. Keep the source blocks alive until transfer is acknowledged.',
          'Reuse requires the same token prefix, positions, model and adapter state, compatible cache representation and an allowed sharing scope. A remote hit is useful only if lookup, transfer, conversion and waiting beat local recomputation. Track time to the next token as well as first response time.',
        ],
        example: 'For 32 layers, 8 KV heads, 128 values per head and 2 bytes per value, keys plus values cost 2 × 32 × 8 × 128 × 2 = 131,072 bytes/token. A 4,096-token prefix takes 512 MiB. At an effective 16 GiB/s, payload alone takes 31.25 ms.',
        question: 'Local prefill takes 40 ms and remote lookup plus layout conversion takes 12 ms. Is this remote hit worth taking?',
        answer: 'With serial costs, no. The remote path takes at least 43.25 ms before queueing. Local prefill wins unless some transfer overlaps other work or the local queue changes the comparison.',
      },
    ],
    lab: {
      title: 'Find the break-even cost of a tensor split',
      goal: 'Check a split projection against the unsplit answer, then budget the reductions in one decode step.',
      python: `hidden = [2, 3, 5, 7]
weights = [1, 4, 2, 3]

def dot(x, w):
    return sum(a * b for a, b in zip(x, w))

parts = [dot(hidden[i:i+2], weights[i:i+2]) for i in (0, 2)]
assert sum(parts) == dot(hidden, weights)
print("partials:", parts, "sum:", sum(parts))

single_us = 8000
split_compute_us = 4800
calls = 40 * 2
print("break-even us:", (single_us - split_compute_us) // calls)
for cost in (10, 40, 60):
    step = split_compute_us + calls * cost
    print(cost, "us/call:", step, "us/step; saved:", single_us - step)`,
      output: `partials: [14, 31] sum: 45
break-even us: 40
10 us/call: 5600 us/step; saved: 2400
40 us/call: 8000 us/step; saved: 0
60 us/call: 9600 us/step; saved: -1600`,
      takeaway: 'A correct split can be slower. The break-even budget applies to exposed communication only; replace the assumed times with measurements from your own topology.',
      steps: [
        'Use a private Linux host with two supported NVIDIA GPUs and the vLLM environment from Performance Metrics. Run nvidia-smi topo -m and record the path between GPUs 0 and 1. Stop earlier servers so each run has exclusive use of its devices.',
        'With CUDA and NCCL development packages installed, run git clone https://github.com/NVIDIA/nccl-tests.git and then make -C nccl-tests -j4. Run nccl-tests/build/all_reduce_perf -b 8K -e 8M -f 2 -g 2. Record in-place time for 8 KiB and 8 MiB and check the wrong-result counts are zero.',
        'Start CUDA_VISIBLE_DEVICES=0 vllm serve Qwen/Qwen2.5-0.5B-Instruct --host 127.0.0.1 --max-model-len 2048 --no-enable-prefix-caching. Run the metrics sweep at concurrency 1 and 16. Stop the server, then repeat with CUDA_VISIBLE_DEVICES=0,1 and append --tensor-parallel-size 2 --disable-custom-all-reduce to exercise NCCL reductions.',
        'Keep requests, seed and warmups identical. For each layout, verify a fixed greedy prompt returns a valid response and inspect any text differences. Compare p95 TPOT, total output tokens/s and tokens/s per GPU over three runs. Report a slowdown if one occurs; this small model fits on one card.',
        'Submit the topology, two collective timings, correctness checks and a layout recommendation for each concurrency. Estimate the cost of 80 reductions using the small-message timing as a hypothetical case, not as the measured call count of this model.',
      ],
    },
    sources: [
      {
        format: 'Video', title: 'Understanding and Improving Communication Performance in Multi-node LLM Inference', author: 'Prajwal Singhania',
        url: 'https://www.youtube.com/watch?v=5ureekbyntM',
        focus: 'Compare the prefill-heavy and decode-heavy scaling results. Find where reducing network traffic makes matrix operations less efficient.',
      },
      {
        format: 'Guide', title: 'Parallelism and Scaling', author: 'vLLM',
        url: 'https://docs.vllm.ai/en/stable/serving/parallelism_scaling/',
        focus: 'Map tensor and pipeline sizes to nodes, then check how to verify the transport chosen for cross-node traffic.',
      },
      {
        format: 'Paper', title: 'Megatron-LM: Training Multi-Billion Parameter Language Models Using Model Parallelism', author: 'Mohammad Shoeybi et al.',
        url: 'https://arxiv.org/abs/1909.08053',
        focus: 'Follow only the forward pass in the transformer diagrams. Locate the two matrix partitions and the reductions needed at inference.',
      },
      {
        format: 'Code', title: 'NCCL Tests', author: 'NVIDIA',
        url: 'https://github.com/NVIDIA/nccl-tests',
        focus: 'Run all_reduce_perf and read the performance notes to distinguish elapsed time, algorithm bandwidth and bus bandwidth.',
      },
      {
        format: 'Guide', title: 'Expert Parallel Deployment', author: 'vLLM',
        url: 'https://docs.vllm.ai/en/stable/serving/expert_parallel_deployment/',
        focus: 'Trace the mapping of attention and expert ranks, then examine how redundant experts trade memory for better load balance.',
      },
      {
        format: 'Paper', title: 'DistServe: Disaggregating Prefill and Decoding for Goodput-optimized Large Language Model Serving', author: 'Yinmin Zhong et al.',
        url: 'https://arxiv.org/abs/2401.09670',
        focus: 'Compare placement under high and low interconnect bandwidth. Identify which cache transfers cross machines in each design.',
      },
    ],
  },
  {
    id: 'deployment',
    title: 'Production Deployment',
    summary: 'Run a streaming service, follow a slow request and keep latency and cost bounded during bursts.',
    model: 'Users → Load balancer → API servers → Scheduler → Inference engine → GPU cluster',
    lessons: [
      {
        id: 'request-path',
        title: 'Route a stream to a ready replica',
        body: [
          'The load balancer picks a ready API server. The API authenticates the caller, validates token limits and attaches a request ID and deadline. A scheduler decides which requests enter the next batch. The inference engine manages cache blocks and launches work on its GPU group. These roles can share a process.',
          'Round robin balances arrivals, not remaining work. For variable-length responses, compare active streams, estimated queued tokens and cache pressure. Prefer a matching cached prefix only when the saved prefill time exceeds the extra wait. Use fresh load estimates so routers do not all choose yesterday’s least busy worker.',
          'Keep the response on its selected backend for the lifetime of the stream. Disable proxy response buffering, choose an idle timeout longer than legitimate token gaps and propagate client disconnects so the engine can release cache and batch slots.',
        ],
        example: 'Replica A has a prefix hit saving 180 ms but a 300 ms queue. B has a 40 ms queue and needs the full prefill. With equal decode speed, A costs 300 − 180 = 120 ms relative to an idle cold replica. B is 80 ms faster.',
        question: 'If A’s queue falls to 100 ms, where should the next matching request go?',
        answer: 'Choose A. Its 60 ms extra wait over B is smaller than the 180 ms prefill saving, giving a predicted 120 ms advantage.',
      },
      {
        id: 'admission-control',
        title: 'Reserve a budget before admitting work',
        body: [
          'Request counts alone treat a short answer and a book-length prompt alike. Rate limit per tenant with a token bucket: refill credits at a fixed rate up to a burst ceiling, reserve prompt plus allowed output on admission and refund unused output on completion. Use an atomic shared reservation or partition the budget across API servers.',
          'Also bound live streams and queued work globally. A rate limit controls arrivals, but long generations can still occupy every slot. Reject requests that cannot start before their deadline. Return 429 with retry guidance for quota exhaustion and 503 for temporary service unavailability. Clients should back off with jitter.',
        ],
        example: 'A full 2,000-credit bucket admits 600 prompt tokens plus a 400-token output cap. It has 1,000 left. If only 150 tokens are generated, refund 250, leaving 1,250 before refill. At 100 credits/s, a 1,500-credit request needs another 2.5 s.',
        question: 'If two API servers each maintain an independent full 2,000-credit bucket for the same tenant, what burst can slip through?',
        answer: 'Up to 4,000 credits. Each instance can approve the entire allowance. A shared atomic debit or two separate 1,000-credit allocations keeps the combined burst at 2,000.',
      },
      {
        id: 'probe-and-drain',
        title: 'Handle cold starts, failed workers and partial replies',
        body: [
          'Use a startup check to allow time for weight loading and compilation. Readiness controls routing: require the expected model and a successful warmup, then withdraw the replica when draining or unable to serve. Liveness asks whether the process can recover without a restart. A busy queue alone should not cause a restart loop.',
          'On shutdown, fail readiness, wait for routing updates, stop admission and let existing streams finish up to a grace period. A failed rank can invalidate a whole sharded replica. Keep a separate healthy replica available and test whether it can carry the reduced load.',
          'Before any response is visible, a bounded retry on a healthy replica may be safe if the operation is idempotent and the deadline allows it. Once tokens have reached a user, silently starting over can duplicate or contradict text. Mark the stream interrupted unless the protocol supports verified resumption.',
        ],
        example: 'A model takes 95 s to load. A startup probe every 5 s with a failure threshold of 30 gives roughly 150 s to boot. During rollout, a 10 s routing delay plus up to 60 s to drain calls for more than 70 s of termination grace.',
        question: 'A replica dies after returning 40 tokens. Can the balancer simply replay the request and append the result?',
        answer: 'No. A replacement can regenerate the prefix or take another path. Close the interrupted stream explicitly and offer a fresh attempt, or resume from a validated checkpoint with a known output offset.',
      },
      {
        id: 'service-monitoring',
        title: 'Turn Prometheus samples into an actionable alert',
        body: [
          'Prometheus scrapes each replica directly. A gauge shows current waiting requests, a counter accumulates completions, and a histogram counts observations in cumulative latency buckets. Use rate on each counter before summing so a single process restart does not look like a fleet-wide reset.',
          'In Grafana, line up arrival rate, errors, waiting requests, cache occupancy and first-token latency. For a classic histogram, sum bucket rates by the upper bound label le before applying histogram_quantile. Averaging replica p95 values ignores both traffic volume and distribution shape.',
          'Page on sustained user impact. For a 99% timely-success objective, count failures and slow successes once each against all eligible attempts at the gateway. Check a short and a long window plus a minimum sample count. Include the model revision and a link to the queue and latency panels in the alert.',
        ],
        example: 'With 10,000 eligible attempts, 100 failures and 200 slow successes, 3% are bad. The 99% objective allows 1%, so the error budget is being spent at 3 times the planned rate. A server histogram of successful requests alone misses the 100 failures.',
        question: 'A small replica reports p95 of 5 s while a busy one reports 0.2 s. Is fleet p95 equal to 2.6 s?',
        answer: 'No. Quantiles cannot be averaged that way. Combine the bucket counts for the same time window and estimate the point containing 95% of the combined observations.',
      },
      {
        id: 'trace-the-wait',
        title: 'Explain a slow request with traces and logs',
        body: [
          'Distributed tracing carries a trace ID and parent span through the gateway, API and engine. Propagate the traceparent header and measure queue wait, prefill, first write and final write. Compare spans on the critical path; nested or concurrent spans must not be added twice.',
          'Write structured completion logs with request and trace IDs, model revision, token counts, timings, status and cancellation reason. Keep prompts, generated text and credentials out of routine logs. IDs belong in logs and traces, not Prometheus labels, where each new value creates another time series.',
          'Sample a small fraction of routine traffic and retain slow or failed traces with a collector that can decide after spans arrive. Compare a slow trace against a fast one with similar prompt length and cache status before changing the model or the batch policy.',
        ],
        example: 'The gateway measures 900 ms to first content. A nested engine span lasts 800 ms, including 620 ms queued and 180 ms of prefill. That leaves 100 ms outside the engine. Halving prefill alone would reduce the total to 810 ms.',
        question: 'If the engine writes at 250 ms but the client sees nothing until 1,200 ms, what should you measure next?',
        answer: 'Compare first-write and flush events across the API and proxy, then test the same stream directly. A 950 ms delivery gap points to buffering or transport delay downstream of generation.',
      },
      {
        id: 'scale-and-budget',
        title: 'Plan capacity and autoscale within a cost limit',
        body: [
          'Measure sustainable requests/s per replica at the target latency and production length mix. Divide peak demand by that rate times an operating fraction, then round up. Add capacity for the failure scenario you promise to survive. Count every GPU in a sharded replica and check that the cluster can place the entire group.',
          'Scale out on sustained queued work per ready replica or predicted demand. A queue of long prompts costs more than the same number of short ones. Track startup time and pending replicas, keep a warm floor for sudden bursts and cap scale-out at the budget. Scale in gradually after a stabilization window, draining one replica at a time.',
          'For cost optimization, divide total serving spend, including idle capacity, by successful on-time work. Compare configurations at equal quality, traffic and latency targets. A cheaper GPU that doubles the replica count may cost more per useful answer.',
        ],
        example: 'One replica sustains 5 requests/s. At an 80% operating fraction, plan for 4/s. A peak of 18/s needs ceil(18 / 4) = 5 replicas, or 6 to survive one loss. At $2 per replica-hour and 60,000 timely replies per hour, the fleet costs $0.20 per 1,000 timely replies.',
        question: 'Demand jumps to 26/s for 30 s, warm capacity is 20/s and a new replica takes 90 s to start. Can reactive scaling prevent a queue?',
        answer: 'No. The burst adds up to (26 − 20) × 30 = 180 waiting requests before the new replica is ready. Pre-scale for predictable bursts, keep a warm reserve or reject excess work within a bounded queue.',
      },
    ],
    lab: {
      title: 'Compare a warm spare with delayed autoscaling',
      goal: 'Simulate a bounded waiting room and count the requests lost while a second replica starts.',
      python: `arrivals = [4, 10, 10, 10, 6, 2, 0, 0]

def simulate(ready_at):
    queue = rejected = served = replica_ticks = 0
    history = []
    for t, incoming in enumerate(arrivals):
        replicas = 2 if ready_at is not None and t >= ready_at else 1
        replica_ticks += replicas
        work = queue + incoming
        done = min(work, 4 * replicas)
        served += done
        queue = min(8, work - done)
        rejected += work - done - queue
        history.append(queue)
        if queue and ready_at is None:
            ready_at = t + 2
    assert served + rejected + queue == sum(arrivals)
    print("queue:", history)
    print("served:", served, "rejected:", rejected, "replica-ticks:", replica_ticks)

simulate(None)
simulate(0)`,
      output: `queue: [0, 6, 8, 8, 6, 0, 0, 0]
served: 36 rejected: 6 replica-ticks: 13
queue: [0, 2, 4, 6, 4, 0, 0, 0]
served: 42 rejected: 0 replica-ticks: 16`,
      takeaway: 'The warm spare costs three extra replica-ticks and avoids six rejections. Increase the waiting room and compare how long the backlog lasts. Accepting more work does not guarantee timely replies.',
      steps: [
        'Use a private Linux GPU host and the environment from Performance Metrics. Run vllm serve Qwen/Qwen2.5-0.5B-Instruct --host 127.0.0.1 --port 8000 --max-model-len 2048 --max-num-seqs 8. Keep the unauthenticated demo on loopback. Check curl -fsS http://127.0.0.1:8000/v1/models and confirm the expected model ID.',
        `Send a warmup with curl -NfsS http://127.0.0.1:8000/v1/completions -H 'Content-Type: application/json' -d '{"model":"Qwen/Qwen2.5-0.5B-Instruct","prompt":"List three planets:","max_tokens":32,"stream":true}'. Require content and a final [DONE] event before marking the service ready.`,
        'Run Prometheus and Grafana on the same host, bound to loopback. In prometheus.yml add a scrape job named inference with scrape_interval: 5s and static_configs: [{targets: ["127.0.0.1:8000"]}]. Start prometheus --config.file=prometheus.yml --web.listen-address=127.0.0.1:9090 and add http://127.0.0.1:9090 as the Grafana Prometheus data source.',
        'Verify the metric names with curl -fsS http://127.0.0.1:8000/metrics. Plot sum(vllm:num_requests_waiting) and histogram_quantile(0.95, sum by (le) (rate(vllm:time_to_first_token_seconds_bucket[2m]))). Repeat the metrics workload at concurrency 4 and 16 for at least two minutes each. Compare server p95 with the client measurement.',
        'Create a local test alert for up{job="inference"} == 0 lasting 30 s. Stop only the test server after draining traffic, confirm the alert fires, then restart it and repeat the warmup. Record time from launch to first valid stream and confirm the alert clears. A successful scrape alone does not prove generation works.',
        'Deliver the working stream, two populated panels, alert and recovery times. Use the highest repeatable rate meeting your latency target, a measured cold start and your hourly cost to size a fleet for twice that rate with one replica down. State the warm floor, scale-out threshold and monthly spending ceiling.',
      ],
    },
    sources: [
      {
        format: 'Video', title: 'KV Cache-Aware Routing and P/D Disaggregation on Kubernetes', author: 'Yuchen Fama & Ashish Kamra',
        url: 'https://www.youtube.com/watch?v=YXowceUKYJI',
        focus: 'Follow a request from the gateway to the endpoint picker. Identify the signals that make a cache hit less attractive than a shorter queue.',
      },
      {
        format: 'Code', title: 'Prometheus and Grafana', author: 'vLLM',
        url: 'https://docs.vllm.ai/en/stable/examples/observability/prometheus_grafana/',
        focus: 'Inspect the sample scrape configuration and dashboard queries. Adapt the target address to where Prometheus runs relative to the engine.',
      },
      {
        format: 'Guide', title: 'Histograms and summaries', author: 'Prometheus',
        url: 'https://prometheus.io/docs/practices/histograms/',
        focus: 'Compare a fraction below a fixed latency threshold with an estimated percentile. Check how bucket boundaries affect both.',
      },
      {
        format: 'Code', title: 'Setup OpenTelemetry POC', author: 'vLLM',
        url: 'https://docs.vllm.ai/en/stable/examples/observability/opentelemetry/',
        focus: 'Run the example client and collector locally. Locate the request span under its caller and compare it with the client’s elapsed time.',
      },
      {
        format: 'Guide', title: 'Configure Liveness, Readiness and Startup Probes', author: 'Kubernetes',
        url: 'https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/',
        focus: 'Translate your measured cold start into a startup probe budget and distinguish the consequences of a failed readiness versus liveness check.',
      },
      {
        format: 'Guide', title: 'Autoscaling with KEDA', author: 'vLLM Production Stack',
        url: 'https://docs.vllm.ai/projects/production-stack/en/latest/use_cases/autoscaling-keda.html',
        focus: 'Trace the waiting-request metric into the scaler. Replace the tutorial threshold and replica bounds with values from your capacity test.',
      },
    ],
  },
];
