import type { InferencePhase } from './types';

export const engines: InferencePhase[] = [
  {
    id: 'engines',
    title: 'LLM Inference Engines',
    summary: 'Choose a runtime for a chat service, a GPU fleet or an offline app. Test the choice on the same work.',
    model: 'Workload → Hardware constraints → Engine → Measured service',
    lessons: [
      {
        id: 'service-contract',
        title: 'What would make this engine fast enough?',
        body: [
          'A support agent waits for the first words of an answer. A nightly job waits for the last of a million summaries. Both can use the same weights, but an engine that packs more work into each GPU pass can finish the nightly job sooner while making the agent wait longer.',
          'Trace one streaming request. Time to first token (TTFT) includes waiting in the queue and processing the prompt. Inter-token latency measures the gaps that follow. Count goodput as correct requests per second that also meet your latency targets. Keep model revision, tokenized inputs, output limits and arrival pattern fixed when comparing engines.',
        ],
        example: 'In 10 seconds, A finishes 100 correct replies but 28 miss the deadline. B finishes 85 and only 5 miss. A wins on completions, 10 versus 8.5 per second. B wins on goodput, 8 versus 7.2.',
        question: 'The deadline disappears for an overnight run. Which result would you follow?',
        answer: 'A, if the work per reply and resources are comparable. All 100 correct completions now count. Check that neither engine got shorter outputs by truncating the summaries.',
      },
      {
        id: 'branching-prompts',
        title: 'One queue of strangers or a tree of related prompts?',
        body: [
          'For a shared chat endpoint, start with vLLM as a baseline. Its scheduler can replace finished sequences between model iterations. Its paged allocator grows the key/value (KV) state for each conversation in blocks, so a short answer need not occupy space for the longest answer the service allows.',
          'Now consider a code reviewer that asks several questions about the same file. SGLang’s RadixAttention indexes paths of token IDs in a tree, so a new branch can pick up the state of its longest cached prefix. Test SGLang on this branching workload and on constrained outputs such as JSON. vLLM also supports prefix caching and structured outputs; compare both with the same constraints and traffic order.',
        ],
        example: 'A 3,000-token file is followed by four different 50-token questions. Processing each separately costs 12,200 prompt tokens. With the file cached after the first request and fully reusable, only 3,200 need fresh processing, ignoring block boundaries.',
        question: 'What happens if every request starts with a unique ticket number before the file?',
        answer: 'The paths split before the expensive text. Ordinary prefix reuse cannot skip that file because its token states now depend on different earlier tokens. Move the number later only if the task still means the same thing.',
      },
      {
        id: 'kernel-or-capacity',
        title: 'Is the GPU slow, or is it out of room?',
        body: [
          'On a stable NVIDIA fleet, test TensorRT-LLM when profiling points to expensive model operations. It has specialized GPU kernels for different attention shapes. During generation, several query heads may read the same group of keys and values. A kernel that reuses those loads can cut memory traffic without changing the model.',
          'If long conversations instead exhaust the cache, try LMDeploy’s TurboMind backend on a supported model. It keeps a batch running as requests enter and leave, and can store KV entries at lower precision. Check the model’s head dimension and backend support before enabling this. Test long-context accuracy alongside capacity.',
        ],
        example: 'Suppose weights take 12 GiB, other buffers 2 GiB and live 16-bit KV data 8 GiB. That needs 22 GiB. Moving just KV to 8 bits gives about 18 GiB before scales and alignment, a possible fit on a 20 GiB device.',
        question: 'Will halving KV precision also halve the time for a short answer?',
        answer: 'No. It halves the raw KV payload, not weight traffic or all computation. A short context may save very little traffic, and converting cached values adds work. Measure at the context length that caused the problem.',
      },
      {
        id: 'local-residency',
        title: 'Who keeps the model warm on a laptop?',
        body: [
          'Choose llama.cpp for direct control over a local GGUF model file. Quantized weights reduce storage and memory traffic. You can run on CPU, offload selected layers to a supported GPU and inspect prompt processing separately from generation. More layers on the GPU only help if they fit alongside context and working buffers.',
          'Choose Ollama when several tools need a common local service. It handles model packaging, loading and an API. The keep_alive setting lets a model stay resident between calls, subject to memory pressure. Having the weights loaded saves a startup cost even when two prompts have nothing in common.',
        ],
        example: 'A writer alternates between a 5 GiB drafting model and a 4 GiB editor. With 7 GiB available for weights, each fits alone but the pair cannot stay resident. Six alternating calls can trigger six loads.',
        question: 'Would increasing keep_alive to an hour guarantee two loads for those six calls?',
        answer: 'No. A longer timeout cannot provide the missing 2 GiB. Smaller variants might fit together. If the jobs are independent, doing all drafts before all edits also reduces switches.',
      },
      {
        id: 'embedded-generation',
        title: 'Put generation inside the application',
        body: [
          'An offline caption editor may need to show one token at a time and stop immediately when the user types. With ONNX Runtime GenAI the app can own the generation loop: append token IDs, generate the next token, check cancellation and release the generator when the suggestion is stale.',
          'An execution provider runs supported parts of the ONNX graph on a device. Check the exported model, tokenizer and generation configuration together. If operators fall back to CPU, moving intermediate tensors across a device boundary every step can outweigh the accelerated work. Profile on the actual target.',
        ],
        example: 'Imagine a graph with two device crossings per generation step. A 64-step suggestion crosses 128 times. Moving a single unsupported operation onto the accelerator could remove both crossings per step.',
        question: 'A desktop GPU runs this graph well. Does that settle whether to ship it on a tablet?',
        answer: 'No. The tablet’s provider may support different operators or precisions. Test a full suggestion, a mid-stream cancellation and a second suggestion while watching memory and device placement.',
      },
      {
        id: 'tgi-cutover',
        title: 'Replace a working TGI endpoint without changing its answers by accident',
        body: [
          'Hugging Face Text Generation Inference (TGI) brought continuous batching, streaming and multi-GPU serving to many Transformers deployments. Hugging Face marks TGI as in maintenance mode, and the upstream repository is archived. Treat a working deployment as a migration baseline. For new hosted workloads, evaluate actively developed alternatives such as vLLM or SGLang.',
          'Start below the HTTP interface. A chat template converts roles and messages into the actual input tokens. A different template, stop sequence or generation default can change the work before the first GPU kernel runs. Replay a fixed, non-sensitive set of requests and compare rendered token IDs, stop reasons, streamed events and task scores before shifting traffic.',
        ],
        example: 'Of 100 migration cases, 12 return shorter answers. All 12 finish with a length limit of 128 tokens on the replacement, while the old service allowed 256. Its apparent throughput advantage includes work it never did.',
        question: 'Both servers return HTTP 200 on every case. Is that enough to start comparing speed?',
        answer: 'No. Match the output limits and verify the stop behavior first. A successful response can still contain a truncated document or an incomplete tool call.',
      },
    ],
    lab: {
      title: 'Count model loads before buying more memory',
      goal: 'Replay eight calls to two equal-sized models. Compare unloading after each call, keeping models warm and reordering independent work.',
      python: `from collections import OrderedDict

def loads(calls, slots):
    resident = OrderedDict()
    count = 0
    for model in calls:
        if model not in resident:
            count += 1
            resident[model] = None
        resident.move_to_end(model)
        if len(resident) > slots:
            resident.popitem(last=False)
    return count

trace = "AAABABBA"
for slots in (0, 1, 2):
    print(slots, "slots:", loads(trace, slots), "loads")
print("grouped:", loads(sorted(trace), 1), "loads")`,
      output: `0 slots: 8 loads
1 slots: 5 loads
2 slots: 2 loads
grouped: 2 loads`,
      takeaway: 'One slot already saves three loads. Grouping independent jobs can match two slots on load count, but it changes who waits. This counts weight loads, not prompt-cache hits or seconds.',
      steps: [
        'On a laptop with llama.cpp, Ollama and the Hugging Face CLI, run hf download Qwen/Qwen2.5-0.5B-Instruct-GGUF qwen2.5-0.5b-instruct-q4_k_m.gguf --local-dir . and name the downloaded file model.gguf. Record both runtime versions.',
        'Run llama-server -m model.gguf -c 2048 -np 1. After it is ready, try curl -s http://localhost:8080/completion -H "Content-Type: application/json" -d \'{"prompt":"How does a kite fly?","temperature":0,"n_predict":64,"cache_prompt":false}\'. Record timings.prompt_n and timings.predicted_n. Stop the server before testing Ollama.',
        'With Ollama running, create a Modelfile containing FROM ./model.gguf and run ollama create kite -f Modelfile. Try curl -s http://localhost:11434/api/generate -d \'{"model":"kite","prompt":"How does a kite fly?","raw":true,"stream":false,"keep_alive":"5m","options":{"num_ctx":2048,"temperature":0,"num_predict":64,"repeat_penalty":1}}\'.',
        'Replay five distinct raw prompts in both services. For Ollama, first run ollama stop kite before each call, then repeat with one warm-up and no stops. Check ollama ps between calls. Log load_duration separately from eval_duration, both in nanoseconds.',
        'Deliver five paired outputs, actual token counts and median client elapsed time per condition. Confirm the model is absent after a stop and resident between warm calls. Explain any early stops or cached inputs before attributing a timing difference to the engine.',
      ],
    },
    sources: [
      {
        title: 'Efficient LLM Inference with SGLang',
        author: 'Lianmin Zheng',
        format: 'Video',
        url: 'https://www.youtube.com/watch?v=Ny4xxErgFgQ',
        focus: 'Follow a request through tokenization and the model worker. Pause at the radix tree and predict where two conversations stop sharing state before watching the next insertion.',
      },
      {
        title: 'SGLang: Efficient Execution of Structured Language Model Programs',
        author: 'Lianmin Zheng et al.',
        format: 'Paper',
        url: 'https://arxiv.org/abs/2312.07104',
        focus: 'Read the fork example and the RadixAttention section together. Identify which optimizations need the program to expose its branches and which can work on ordinary API requests.',
      },
      {
        title: 'XQA: Throughput within a latency budget',
        author: 'NVIDIA TensorRT-LLM',
        format: 'Guide',
        url: 'https://nvidia.github.io/TensorRT-LLM/blogs/XQA-kernel.html',
        focus: 'Read the axes before the speedup. Compare the one-GPU and eight-GPU results, then list the prompt length, output length and hardware you would have to match to reproduce them.',
      },
      {
        title: 'llama-server completion tests',
        author: 'llama.cpp contributors',
        format: 'Code',
        url: 'https://github.com/ggml-org/llama.cpp/blob/master/tools/server/tests/unit/test_completion.py',
        focus: 'Search for prompt_n and predicted_n. Trace how the tests distinguish newly evaluated tokens from cached tokens and verify an output limit independently of the generated words.',
      },
      {
        title: 'Generate a response',
        author: 'Ollama',
        format: 'Guide',
        url: 'https://docs.ollama.com/api/generate',
        focus: 'Use raw to bypass prompt formatting in the lab. Locate the load, prompt and generation durations in a non-streaming response and check their units before comparing them with llama.cpp.',
      },
      {
        title: 'Text Generation Inference: maintenance notice and implementation',
        author: 'Hugging Face',
        format: 'Code',
        url: 'https://github.com/huggingface/text-generation-inference',
        focus: 'Read the project status, then scan the launcher and router directories. Make a migration checklist that separates model-loading options from request validation and streaming behavior.',
      },
    ],
  },
  {
    id: 'scheduling',
    title: 'Scheduling & Batching',
    summary: 'Trace a queue one iteration at a time and see how token budgets and free KV blocks limit admission.',
    model: 'Waiting requests → Admission → Model step → Release or continue',
    lessons: [
      {
        id: 'batch-boundaries',
        title: 'When can the next request join?',
        body: [
          'A static batch has a fixed roster. A dynamic batcher builds a roster from arrivals, often dispatching when it reaches a size limit or a short timer expires. If that roster then runs to completion as a group, a late arrival still waits for the longest generation.',
          'Continuous batching revisits the roster between model iterations. A finished sequence leaves and another can join while its neighbors keep generating. These terms sometimes overlap in product documentation. Ask two separate questions: when is a batch formed, and when can its membership change?',
        ],
        example: 'Two slots start A and B. A needs one decode step, B needs five. C is waiting and needs two. With no prefill cost, a closed batch starts C at step 6. Continuous batching starts C at step 2 and finishes it at step 3.',
        question: 'Does B now finish before step 5?',
        answer: 'No. Each ordinary decode step still depends on B’s previous token. The gain is that C uses a vacant slot. In real time B could even finish later if sharing makes individual steps longer.',
      },
      {
        id: 'wait-queue',
        title: 'Decide whose waiting time matters',
        body: [
          'The waiting queue holds requests that have arrived but cannot run yet. First-come, first-served gives predictable ordering. Strictly following it can leave capacity idle if the head request needs more space than is free. Letting smaller requests pass can improve utilization at the expense of that first caller.',
          'Shortest-job-first is attractive when jobs vary in size, but output length is unknown. A requested maximum is a ceiling, not a prediction. A service can raise priority with waiting time, reserve a share for long work or reject excess traffic before the queue grows without bound.',
        ],
        example: 'On one worker, three jobs arrive together needing 8, 1 and 1 steps. In arrival order their completion times are 8, 9 and 10, averaging 9. Shortest first gives 1, 2 and 10, averaging about 4.3. The long job finishes two steps later.',
        question: 'What if one new short job arrives at the start of every step?',
        answer: 'Strict shortest-first can starve the long job forever. Aging or a reserved turn eventually admits it. Track the oldest wait as well as the average so this failure is visible.',
      },
      {
        id: 'chunked-prefill',
        title: 'Keep a large upload from freezing an active chat',
        body: [
          'A scheduler can limit both active sequences and tokens processed in one iteration. A normal decode consumes one new input position per active sequence. A long prompt can consume thousands in prefill, the pass that processes the input. A sequence cap alone does not bound that work.',
          'Chunked prefill processes part of a prompt, retains its KV state and resumes later. A decode-first policy can spend the remaining token budget on those chunks. Smaller chunks usually shorten interruptions to active streams, but a new caller may wait more iterations for the first token.',
        ],
        example: 'A step has a 512-token budget and 32 streams each need one decode position. That leaves 480 positions. A 1,200-token upload fits as 480, 480 and 240 across three iterations if the streams stay active and there is room for another sequence.',
        question: 'What if the sequence limit is also 32?',
        answer: 'The upload cannot join those 32 streams even with 480 unused token positions. It needs a sequence slot and KV storage as well as token budget.',
      },
      {
        id: 'block-translation',
        title: 'Find token 9 without moving the conversation',
        body: [
          'PagedAttention splits a sequence’s KV state into fixed-size logical blocks. A per-sequence table maps each logical block to a physical block in a memory pool. The attention kernel follows this table when it reads the history, so neighboring tokens can live in distant parts of memory.',
          'Divide a zero-based token position by the block size. The quotient indexes the table; the remainder is the offset inside the chosen block. The table changes where data lives, not the order of the conversation or the set of past tokens that full attention reads.',
        ],
        example: 'With four tokens per block and table [7, 2, 11], position 9 gives quotient 2 and remainder 1. Table entry 2 is physical block 11. In a flat array of token slots that is 11 × 4 + 1 = 45.',
        question: 'The allocator moves physical block 11 to block 5 and updates the table. Where is position 9 now?',
        answer: 'Slot 21: block 5, offset 1. The logical position is still 9. Any other sequence sharing the moved block must also see the updated mapping.',
      },
      {
        id: 'fragmentation-and-forks',
        title: 'Count the holes that paging leaves behind',
        body: [
          'A contiguous allocator can have enough free memory in total but no single gap large enough. This is external fragmentation. Equal-sized pages let the allocator combine scattered free blocks. The last block of each sequence may still be partly empty, a cost called internal fragmentation.',
          'Separate sequences can point to the same read-only prefix blocks. A reference count tells the allocator when the last live user has released a block. If branches share a partly filled block, a copy-on-write design makes a private copy before a branch writes a different continuation.',
        ],
        example: 'Three independent sequences of lengths 5, 7 and 8 need two four-token blocks each. They occupy 24 slots for 20 tokens, leaving 4 empty. If all three share the same first full block, only four physical blocks are needed: one common block and three tails.',
        question: 'Would one-token blocks always be best?',
        answer: 'They eliminate unused tail slots but require more table entries and finer-grained allocation and addressing. The right size depends on the kernel and workload, including how often partial prefixes could be shared.',
      },
      {
        id: 'admission-pressure',
        title: 'Tell a full cache from a busy GPU',
        body: [
          'A request that fits now can outgrow its allocation during decode. When free blocks run out, the engine can defer admissions or preempt a running sequence, reclaim its blocks and reconstruct missing state later. Repeated preemptions can spend much of the GPU’s time redoing old work.',
          'Read queue depth, KV occupancy and preemption counts together. A growing queue with frequent preemption suggests a capacity problem. With spare blocks, compare time spent processing prompts against gaps during decode. Long prefills can saturate computation; small decode batches can spend much of each step reading weights and cached history.',
        ],
        example: 'A pool has 100 blocks. Ten requests hold nine each. If each grows by two blocks before any finish, demand reaches 110. Admitting only eight such requests would cap this particular peak at 88.',
        question: 'The queue shrinks after reducing concurrency from ten to eight. How can fewer slots help?',
        answer: 'If preemptions also fall, more iterations may now advance unfinished work instead of reconstructing it. Confirm with completed requests per second and tail latency. Occupancy by itself cannot prove that explanation.',
      },
    ],
    lab: {
      title: 'Print the roster of every decode step',
      goal: 'Run the same ten token updates through two slots. A dot marks a slot that could have carried useful work.',
      python: `from collections import deque

def run(refill):
    waiting = deque("ABCD")
    left = dict(A=1, B=5, C=2, D=2)
    slots = [".", "."]
    trace = []
    while waiting or any(s != "." for s in slots):
        if refill or slots == [".", "."]:
            for i, s in enumerate(slots):
                if s == "." and waiting:
                    slots[i] = waiting.popleft()
        trace.append("".join(slots))
        for i, s in enumerate(slots):
            if s != ".":
                left[s] -= 1
                if left[s] == 0:
                    slots[i] = "."
    print(*trace, "steps:", len(trace))

run(False)
run(True)`,
      output: `AB .B .B .B .B CD CD steps: 7
AB CB CB DB DB steps: 5`,
      takeaway: 'Refilling removes four empty slot-steps. Both schedules still advance B five times. The trace assumes no prefill or memory limits, so the step count is not a wall-clock speedup.',
      steps: [
        'On a supported Linux GPU with vLLM installed, run vllm serve Qwen/Qwen2.5-0.5B-Instruct --host 127.0.0.1 --max-model-len 4096 --max-num-seqs 16 --enable-chunked-prefill --max-num-batched-tokens 512 --no-enable-prefix-caching. Record the GPU and vLLM version.',
        'In another terminal run vllm bench serve --model Qwen/Qwen2.5-0.5B-Instruct --dataset-name random --random-input-len 1536 --random-output-len 128 --ignore-eos --num-prompts 100 --max-concurrency 32 --seed 7 --metric-percentiles 50,95. Use a short warm-up first and exclude it from the results.',
        'Restart with only --max-num-batched-tokens changed to 2048. Repeat the same warm-up and three measured trials per setting. During each trial sample curl -s http://127.0.0.1:8000/metrics for waiting requests, KV usage and changes in the preemption counter.',
        'Require 100 successful requests and 12,800 output tokens per trial. Compare median trial throughput, p95 TTFT and p95 inter-token latency. Choose the setting with the lower p95 gaps that still meets a first-token deadline you set in advance, or report that neither qualifies.',
      ],
    },
    sources: [
      {
        title: 'Orca: A Distributed Serving System for Transformer-Based Generative Models',
        author: 'Gyeong-In Yu et al. · OSDI 2022',
        format: 'Video',
        url: 'https://www.usenix.org/conference/osdi22/presentation/yu',
        focus: 'Watch the presentation on iteration-level scheduling. Sketch when a late arrival joins, then use the selective batching section to explain why different context lengths complicate attention.',
      },
      {
        title: 'Efficient Memory Management for Large Language Model Serving with PagedAttention',
        author: 'Woosuk Kwon et al. · SOSP 2023',
        format: 'Video',
        url: 'https://www.youtube.com/watch?v=UdNocRPQS3Y',
        focus: 'Pause when the presenter maps logical blocks onto GPU memory. Pick a token near a block boundary and predict which table entry must change as the sequence grows.',
      },
      {
        title: 'PagedAttention and vLLM',
        author: 'Woosuk Kwon et al.',
        format: 'Paper',
        url: 'https://arxiv.org/abs/2309.06180',
        focus: 'Work through the parallel sampling and beam search diagrams. Count physical blocks before and after a fork to separate savings from sharing from savings due to on-demand allocation.',
      },
      {
        title: 'Taming Throughput-Latency Tradeoff in LLM Inference with Sarathi-Serve',
        author: 'Amey Agrawal et al. · OSDI 2024',
        format: 'Paper',
        url: 'https://www.usenix.org/conference/osdi24/presentation/agrawal',
        focus: 'Compare the batch timelines for a long prefill arriving amid active decodes. Look for the chunk-size experiment and identify which latency metric pays for a larger chunk.',
      },
      {
        title: 'The vLLM V1 scheduler',
        author: 'vLLM contributors',
        format: 'Code',
        url: 'https://github.com/vllm-project/vllm/blob/main/vllm/v1/core/sched/scheduler.py',
        focus: 'Follow token_budget through the running and waiting queues. Find a failed slot allocation, then trace what happens to the preempted request and the budget it had been assigned.',
      },
      {
        title: 'Serving benchmark command reference',
        author: 'vLLM',
        format: 'Guide',
        url: 'https://docs.vllm.ai/en/stable/cli/bench/serve/',
        focus: 'Contrast request-rate with max-concurrency. Before running the lab, decide whether a client waiting for a concurrency slot is counted in the server latency you intend to report.',
      },
    ],
  },
  {
    id: 'cache',
    title: 'KV Cache Optimization',
    summary: 'Work out which prompt tokens can be reused, where to keep their state and when to recompute it.',
    model: 'Prompt → Prefill → KV cache → Decode',
    lessons: [
      {
        id: 'state-per-token',
        title: 'What does a conversation leave in memory?',
        body: [
          'During prefill, each attention layer computes keys and values for the prompt. During ordinary decode, a new query attends to those stored vectors and the engine appends new keys and values. The cache saves the work of rebuilding prior states. Full attention still reads a growing history.',
          'For a conventional decoder with equal key and value dimensions, multiply two vectors by layers, KV heads, head dimension and bytes per element. This gives the raw bytes per token across the whole model. Use the number of KV heads, which can be smaller than the number of query heads. Allow extra space for block rounding and metadata.',
        ],
        example: 'With 32 layers, 8 KV heads, 128 elements per head and two-byte values, each token needs 2 × 32 × 8 × 128 × 2 = 131,072 bytes, or 128 KiB. A 4,096-token history takes 512 MiB. Eight independent histories take 4 GiB.',
        question: 'If the weights are converted to 4 bits but the KV data stays at 16 bits, what happens to that 4 GiB?',
        answer: 'It stays 4 GiB. Weight storage and per-token state have separate precisions. Smaller weights may leave more room for histories without changing the cost of any one history.',
      },
      {
        id: 'exact-prefix',
        title: 'Why the same document can miss the cache',
        body: [
          'A key or value deep in a causal transformer depends on the tokens before it. An identical paragraph following a different question generally has different state. Ordinary prefix caching reuses the uninterrupted match from the beginning, not every repeated passage.',
          'A block-based implementation can hash each full block together with its parent hash. A change in one block changes the identities of all its descendants. When the task allows it, put stable instructions and reference material first and volatile fields later. Compare actual token IDs after applying the chat template.',
        ],
        example: 'Two 100-token prompts first differ at zero-based position 70. The first 70 tokens match, but a cache that shares only complete 16-token blocks can skip 64. The second request processes 36 tokens, including six that looked reusable.',
        question: 'The last 29 tokens match again. Can a normal prefix lookup skip them too?',
        answer: 'No. Their parent history includes the changed token. Even a perfect text match at the end does not restore the earlier computation. Techniques that reuse non-prefix fragments need additional work to handle that dependence.',
      },
      {
        id: 'reuse-domain',
        title: 'Which replica is allowed to reuse the prefix?',
        body: [
          'Matching token IDs are only part of the contract. The model revision, adapter, positions and any image inputs must agree. A service can isolate trust groups with separate cache namespaces or a server-assigned cache salt. Keep that boundary intact even if combining groups would improve the hit rate.',
          'A worker-local cache is invisible to an unrelated replica. Routing a conversation back to a warm worker can save prefill, but a long queue there may cost more than a fresh start elsewhere. Compare predicted time to first token, including both waiting and the remaining work.',
        ],
        example: 'For one permitted conversation, a warm worker has 90 ms of waiting and 10 ms of remaining prefill. A cold worker has 5 ms of waiting and 70 ms of prefill. With other costs equal, the cold route starts answering 25 ms earlier.',
        question: 'What if the warm worker’s queue drops to 40 ms?',
        answer: 'Now the warm route costs 50 ms versus 75 ms cold. The break-even wait is 65 ms. A policy that always maximizes hits would miss the first decision.',
      },
      {
        id: 'eviction-economics',
        title: 'Spend the last free block on the right history',
        body: [
          'Distinguish active KV from retained KV. An active request needs its blocks to continue. When its last reference disappears, a block can remain indexed for reuse until the allocator needs the space. Replacing an idle block loses a possible future hit; dropping live state requires a way to resume the request.',
          'Least recently used (LRU) favors recent conversations. Least frequently used (LFU) favors repeated access but can protect yesterday’s popular document for too long. A stream of one-off reports can flush a useful LRU cache. Admission rules can skip retaining such reports, and a prefix tree can evict unused leaves before a shared ancestor.',
        ],
        example: 'A two-entry cache sees A, B, A, C, B, A. Under LRU, C pushes out B, the next B pushes out A, and only the third request hits. If C is known to be a one-off and bypasses retention, requests 3, 5 and 6 hit.',
        question: 'Would bypassing every newly seen document solve the problem?',
        answer: 'No. A and B were also new once. Try a small probationary area or track repeat visits cheaply. Evaluate tokens of prefill avoided as well as hits, since a long prefix can be worth many short ones.',
      },
      {
        id: 'offload-threshold',
        title: 'Would it be faster to fetch the KV or rebuild it?',
        body: [
          'LMCache connects an inference engine to additional KV storage. A GPU can release blocks after their contents have been saved to CPU RAM or a local SSD. A later request can load matching chunks back into GPU memory. A disk hit may still require staging in RAM and a transfer across the device link.',
          'Estimate restore time from bytes divided by effective bandwidth, plus lookup, staging and queue delays. Compare the part that cannot overlap useful work against the prefill it replaces. Include the initial write when budgeting a whole session. A large cold tier is useful only if enough saved prefixes return.',
        ],
        example: 'Suppose 512 MiB must cross a link sustaining 8 GiB/s. That is 62.5 ms plus, say, 5 ms of setup. With no overlap it beats a 90 ms recompute. At an effective 2 GiB/s the same restore takes 255 ms, so recomputing wins.',
        question: 'Saving that prefix initially costs 45 ms of unhidden work. At 8 GiB/s, how many restores make the total saving positive?',
        answer: 'Three. Each restore saves 90 − 67.5 = 22.5 ms. Two repay the write exactly. The third creates a net saving, assuming the prefix survives and the link stays equally fast.',
      },
      {
        id: 'prefill-handoff',
        title: 'Split prefill from decode without moving the bottleneck',
        body: [
          'In disaggregated serving, one worker processes the prompt and hands its KV state to another that continues generation. This lets operators size the two pools separately and protects active streams from long prompt work. Unlike a future cache hit, this handoff is necessary even for a brand-new prompt.',
          'The sender and receiver must agree on layout, precision and which blocks have arrived. Keep the source state valid until the transfer completes. If the first token comes from the prefill worker, a slow handoff can hide behind a good first-token metric and show up as a long pause before token two.',
        ],
        example: 'At 512 MiB per prompt and 12 new prompts per second, the handoff needs 6 GiB/s before overhead. A path delivering 4 GiB/s can carry at most eight such prompts per second. The backlog grows by four prompts per second at steady input.',
        question: 'Would doubling the decode pool fix this queue if both pools share that same 4 GiB/s path?',
        answer: 'No. Decode workers still receive at most eight complete histories per second. Reduce transferred bytes, add independent bandwidth or keep some requests colocated. Check the first-to-second-token gap as well as sustained throughput.',
      },
    ],
    lab: {
      title: 'Make one token spoil a cache hit',
      goal: 'Treat each letter as one token ID. Compare early and late edits, then replay an identical prefix in a different cache namespace.',
      python: `block = 4
cached = set()

def prefill(scope, tokens):
    reused = 0
    for end in range(block, len(tokens) + 1, block):
        key = (scope, tokens[:end])
        if key in cached:
            reused = end
        cached.add(key)
    print(scope, tokens, "reuse", reused, "compute", len(tokens) - reused)

prefill("red", "ABCDEFGHxy")
prefill("red", "ABCDEFGHpq")
prefill("red", "ABCDXFGHpq")
prefill("red", "ZBCDEFGHpq")
prefill("blue", "ABCDEFGHpq")`,
      output: `red ABCDEFGHxy reuse 0 compute 10
red ABCDEFGHpq reuse 8 compute 2
red ABCDXFGHpq reuse 4 compute 6
red ZBCDEFGHpq reuse 0 compute 10
blue ABCDEFGHpq reuse 0 compute 10`,
      takeaway: 'The key includes the entire path to a block, not just its last four tokens. A real engine can represent that path with a parent hash. The toy cache has no eviction and never shares a partial block.',
      steps: [
        'On a supported Linux GPU with vLLM installed, run vllm serve Qwen/Qwen2.5-0.5B-Instruct --host 127.0.0.1 --max-model-len 4096 --enable-prefix-caching. Use a single replica with no other traffic.',
        'After an unrelated warm-up, sample curl -s http://127.0.0.1:8000/metrics before and after the run. Record the changes in the prefix_cache_hits and prefix_cache_queries token counters, not their cumulative ratio since startup.',
        'Run vllm bench serve --model Qwen/Qwen2.5-0.5B-Instruct --dataset-name random --random-prefix-len 1024 --random-input-len 128 --random-output-len 32 --ignore-eos --max-concurrency 1 --num-prompts 50 --seed 9 --metric-percentiles 50,95. Serial requests give the first prefix time to populate the cache.',
        'Restart and repeat with --random-prefix-len 0 --random-input-len 1152 for equally long, unrelated inputs. Then restart with --no-enable-prefix-caching and replay the original shared-prefix run. Keep the warm-up, concurrency and output lengths fixed.',
        'Report 50 successful replies per run, token hit fraction, median TTFT and p95 inter-token gap. Expect more hit tokens with the shared prefix than with unrelated prompts. If query counts are zero, report the ratio as undefined. Explain whether the hits reduced TTFT without assuming faster decode.',
      ],
    },
    sources: [
      {
        title: 'Accelerating vLLM with LMCache',
        author: 'Kuntai Du · Ray Summit 2025',
        format: 'Video',
        url: 'https://www.youtube.com/watch?v=TwLd15HE6AM',
        focus: 'Follow the split between scheduler lookups and worker data transfers. Listen for how layer-wise loading can overlap computation, then mark which costs in the restore example could be hidden.',
      },
      {
        title: 'Automatic prefix caching: design and block lifecycle',
        author: 'vLLM',
        format: 'Guide',
        url: 'https://docs.vllm.ai/en/stable/design/prefix_caching/',
        focus: 'Rebuild the example block hashes by hand. Read the multimodal input and cache isolation examples to see why a key made solely from visible prompt text is insufficient.',
      },
      {
        title: 'Inside the vLLM block pool',
        author: 'vLLM contributors',
        format: 'Code',
        url: 'https://github.com/vllm-project/vllm/blob/main/vllm/v1/core/block_pool.py',
        focus: 'Trace free_blocks and get_new_blocks. Identify the interval in which a block has zero references, remains discoverable by its hash and can still be reclaimed for another request.',
      },
      {
        title: 'Local storage for KV offloading',
        author: 'LMCache',
        format: 'Guide',
        url: 'https://docs.lmcache.ai/kv_cache/storage_backends/local_storage.html',
        focus: 'Find the disk path and capacity settings. Draw the path from NVMe to a GPU and decide which other traffic could share that path before using a drive’s advertised bandwidth in a cost estimate.',
      },
      {
        title: 'DistServe: Disaggregating Prefill and Decoding for Goodput-optimized Large Language Model Serving',
        author: 'Yinmin Zhong et al. · OSDI 2024',
        format: 'Paper',
        url: 'https://www.usenix.org/conference/osdi24/presentation/zhong-yinmin',
        focus: 'Compare placement under high and low interconnect bandwidth. Explain how the authors count requests that satisfy both latency objectives and why peak tokens per second can rank placements differently.',
      },
      {
        title: 'Automatic prefix caching: measuring the hit rate',
        author: 'vLLM',
        format: 'Guide',
        url: 'https://docs.vllm.ai/en/stable/features/automatic_prefix_caching/',
        focus: 'Use the counter definitions to check the lab. Contrast one long-document query with a multi-round conversation and predict when output generation will hide most of the prefill savings.',
      },
    ],
  },
];
