import type { InferencePhase } from './types';

export const foundations: InferencePhase[] = [
  {
    id: 'transformers',
    title: 'Transformer Foundations',
    summary: 'Trace a prompt from raw bytes to next-token scores, then work out what the decoder can reuse.',
    model: 'Text → token IDs → vectors → attention blocks → logits',
    lessons: [
      {
        id: 'byte-pair-merges',
        title: 'Count tokens before counting words',
        body: [
          'The model receives a sequence of integers. A byte-level byte pair encoding tokenizer starts with UTF-8 bytes. During training it repeatedly assigns a new ID to a frequent adjacent pair, so a single token can eventually stand for a whole word or more.',
          'At inference the merge order is fixed. Within each permitted chunk, apply the highest-priority available merge and repeat until no rule applies. A space can be part of a token. Even adding one character can change how the end of a prompt splits, which matters when reusing a prefix.',
        ],
        example: 'Start with byte IDs for banana: [98, 97, 110, 97, 110, 97]. Merge (97, 110) into 256, then (256, 97) into 257. The result is [98, 256, 257], representing b, an and ana.',
        question: 'With just those rules, can you tokenize ban and ana separately and concatenate the IDs to get the same encoding as banana? What if the split is ba and nana?',
        answer: 'The first split gives [98, 256] plus [257], which works. The second gives [98, 97] plus [110, 257]. It misses the an crossing the boundary. Both decode to the same bytes, but only one matches the full prompt’s IDs.',
      },
      {
        id: 'embedding-lookup',
        title: 'Follow one ID through the network',
        body: [
          'An ID is a row address, not a measurement. The embedding table has one learned vector per vocabulary entry. Looking up four IDs selects four rows, including duplicates. Numerical closeness between two IDs says nothing about the similarity of their vectors.',
          'Each decoder block mixes information across positions with attention, then applies a small feed-forward network independently to each position. Residual additions let both operations update the incoming vectors. After the final normalization, a linear projection maps the last vector to one unnormalized score, or logit, per possible next token.',
        ],
        example: 'With a vocabulary of 32,000 and width 2,048, the table holds 65,536,000 numbers. Four IDs yield a 4 × 2,048 array. For next-token generation, projecting just its final contextualized row yields 32,000 scores.',
        question: 'The same ID occurs at positions 2 and 9. Which vectors must match: the embedding lookups or the final hidden states?',
        answer: 'Only the lookups must match. Position 9 has a longer visible prefix, so attention can add a different update even though both rows started from the same vector.',
      },
      {
        id: 'attention-weights',
        title: 'Separate the match from the message',
        body: [
          'One attention head makes three learned projections of each input vector. A query describes what a position is looking for. A key determines how strongly a position matches that query. A value carries the information that will actually be mixed into the result.',
          'Dot the query with each visible key and divide by the square root of the head width. This counteracts the tendency of dot products to grow in scale with width. Softmax exponentiates the scores and divides by their sum. Use those weights to average the values. Different heads learn different projections, and an output layer mixes their results.',
        ],
        example: 'For width 4, raw dot products of 0 and 2.1972 become 0 and about 1.0986. Their exponentials are 1 and about 3, so the weights are 0.25 and 0.75. A value coordinate of 8 at the first position and 4 at the second gives 0.25 × 8 + 0.75 × 4 = 5.',
        question: 'Keep the query and keys fixed but swap those two values. Which position gets more attention, and what is the new output?',
        answer: 'The second position still gets 75% of the weight because no score changed. It now carries 8, so the output becomes 0.25 × 4 + 0.75 × 8 = 7.',
      },
      {
        id: 'visibility-rules',
        title: 'Choose who can see which tokens',
        body: [
          'A bidirectional encoder lets each input position attend to the entire unmasked input. That helps it interpret an ambiguous word using clues on either side. A causal decoder lets each position see only itself and earlier positions, so its next-token prediction cannot depend on the answer it is supposed to predict.',
          'An encoder-decoder model keeps the two streams separate. The decoder first attends causally to its own output prefix. In cross-attention, its queries read keys and values projected from the encoder’s source states. A decoder-only model instead places the prompt and response in one causal stream.',
        ],
        example: 'Translate a six-token source after writing three target tokens. The third target query can read three target positions in self-attention and all six source positions in cross-attention. In a decoder-only layout with no separators it can read nine positions in one self-attention operation.',
        question: 'Append a seventh source token. Can you safely keep the first six bidirectional encoder states unchanged?',
        answer: 'No. Even the first source query may now attend to the new key, changing the softmax denominator and the weighted sum. A causal decoder’s earlier positions do not have this dependency on a later append.',
      },
      {
        id: 'rotary-position',
        title: 'Put distance into a dot product',
        body: [
          'If you permute the visible key-value pairs together, a weighted sum has no way to tell which pair came first. One way to supply order is to add a learned or sinusoidal position vector to each token embedding. Rotary position embeddings, or RoPE, instead modify the queries and keys used for scoring.',
          'RoPE groups coordinates into pairs and rotates each pair through an angle proportional to its token position. Different pairs turn at different rates. In a dot product, rotating both vectors by the same extra angle cancels out. For fixed content, the positional contribution therefore depends on the difference between positions.',
        ],
        example: 'Take a query and key that both start at (1, 0). In a toy pair turning 30° per token, a query at 5 and a key at 3 differ by 60°. Their dot product is cos(60°) = 0.5. Move them to 15 and 13 and the score is still 0.5.',
        question: 'A cache holds a rotated key from position 3. What happens if the next query at position 5 accidentally restarts its position counter at 0?',
        answer: 'The angle gap becomes 90° instead of 60°, so the dot product drops to zero. Only the query moved. A cached run must keep old keys and new queries in a consistent position system.',
      },
      {
        id: 'kv-cache',
        title: 'Keep the part a future query needs',
        body: [
          'With fixed weights and positions, appending a token cannot change earlier causal states. Each layer can save its own keys and values, including any rotation already applied to keys. For a new token, compute its query, key and value, append the new pair, then read the visible pairs. Earlier queries have already done their job.',
          'For one sequence, count two arrays × layers × cached tokens × key-value heads × head width × bytes per number. Grouped-query attention lets several query heads share one key-value head. Count the stored heads, not the number of queries. This gives the payload before padding or allocator overhead.',
        ],
        example: 'With 32 layers, 8 key-value heads, width 128 and 2-byte numbers, one token adds 2 × 32 × 8 × 128 × 2 = 131,072 bytes, or 128 KiB. A 4,096-token sequence occupies 512 MiB.',
        question: 'Double the context to 8,192 tokens and halve the key-value heads to four. Does this halve the cache? Does it halve the positions each query scores?',
        answer: 'Neither. The two changes cancel in the byte count, leaving 512 MiB. With full attention each query still scores every visible position, twice as many as before. Sharing keys reduces storage without shortening the sequence.',
      },
    ],
    lab: {
      title: 'Replay a prefix with and without a cache',
      goal: 'Check every output of a one-dimensional attention head and count how many key-value pairs it builds.',
      python: `from math import exp, isclose

def attend(q, pairs):
    scores = [q * k for k, v in pairs]
    peak = max(scores)
    weights = [exp(s - peak) for s in scores]
    return sum(w * v for w, (k, v) in zip(weights, pairs)) / sum(weights)

tokens = [-1, 0, 1, 2]
cache = []
rebuilt = 0
for n, x in enumerate(tokens, 1):
    full = [(t, t) for t in tokens[:n]]
    rebuilt += len(full)
    cache.append((x, x))
    result = attend(x, cache)
    assert isclose(result, attend(x, full))
    print(n, format(result, ".4f"))
print("pairs built:", rebuilt, "vs", len(cache))`,
      output: `1 -1.0000
2 -0.5000
3 0.5752
4 1.8448
pairs built: 10 vs 4`,
      takeaway: 'Here the query, key and value all equal the input. Caching cuts pair construction from ten to four, but both paths still score ten query-key pairs in total.',
      steps: [
        'In a fresh Python environment run python -m pip install torch transformers. Set torch.manual_seed(7) and create a CPU LlamaForCausalLM from LlamaConfig(vocab_size=64, hidden_size=64, intermediate_size=128, num_hidden_layers=2, num_attention_heads=4, num_key_value_heads=2). Random weights are enough to test equivalence.',
        'Call model.eval() and use torch.inference_mode(). Make a single row of 16 IDs with torch.arange(16).unsqueeze(0). Save the logits from one full pass with use_cache=False.',
        'Pass the first eight IDs with use_cache=True. Feed the rest one ID at a time with past_key_values set to the previous result’s cache. Concatenate all returned logits along dimension 1.',
        'Require torch.testing.assert_close on the two logit tensors with atol=1e-5 and rtol=1e-4. Check that the final cache reports get_seq_length() equal to 16. Repeat with a one-token initial prefix.',
      ],
    },
    sources: [
      {
        title: 'Let’s build the GPT Tokenizer', author: 'Andrej Karpathy', format: 'Video',
        url: 'https://www.youtube.com/watch?v=zduSFxRajkE',
        focus: 'Follow the byte-pair training loop, then compare its choice of merge with the encoder’s choice.',
      },
      {
        title: 'Attention in transformers, step-by-step', author: '3Blue1Brown', format: 'Video',
        url: 'https://www.youtube.com/watch?v=eMlx5fFNoYc',
        focus: 'Pause at the adjective and noun example. Predict the matching key before the value update appears.',
      },
      {
        title: 'The Annotated Transformer', author: 'Harvard NLP', format: 'Guide',
        url: 'https://nlp.seas.harvard.edu/annotated-transformer/',
        focus: 'Compare EncoderLayer and DecoderLayer. Track where the source memory enters the decoder.',
      },
      {
        title: 'RoFormer: Enhanced Transformer with Rotary Position Embedding', author: 'Su et al.', format: 'Paper',
        url: 'https://arxiv.org/abs/2104.09864',
        focus: 'Start with the two-dimensional derivation in section 3.2 and check why the angles subtract.',
      },
      {
        title: 'Llama 3 reference model', author: 'Meta', format: 'Code',
        url: 'https://github.com/meta-llama/llama3/blob/main/llama/model.py',
        focus: 'In Attention.forward, locate apply_rotary_emb, the cache writes and repeat_kv in execution order.',
      },
      {
        title: 'How caching works', author: 'Hugging Face', format: 'Guide',
        url: 'https://huggingface.co/docs/transformers/cache_explanation',
        focus: 'Trace the length of the attention mask when a cached prefix and a fresh token are combined.',
      },
    ],
  },
  {
    id: 'decoding',
    title: 'Autoregressive Decoding',
    summary: 'Turn logits into a sequence and verify when a faster generation loop preserves its distribution.',
    model: 'Prefill → next-token scores → choose → append → repeat',
    lessons: [
      {
        id: 'causal-offset',
        title: 'Align the mask with the prediction',
        body: [
          'Autoregressive generation factors a sequence probability into conditional probabilities, one per token given its prefix. The output at position i scores token i + 1. During a full pass, causal attention sets scores for keys after i to negative infinity before softmax, so those keys receive zero probability.',
          'A cached pass can have fewer queries than keys. Number a new query by its absolute position, not by its row in the new chunk. With P cached tokens, fresh row r can see keys 0 through P + r, counting from zero. A square triangular mask copied into the wrong corner silently hides useful history.',
        ],
        example: 'Cache A, B and C, then process D and E together. The two attention rows have five columns. D sees A through D and predicts E. E sees all five tokens and predicts the token after E.',
        question: 'If you want the probability of D itself, can you read it from the output row for D?',
        answer: 'No. That row has already seen D. Use the logits from C, the last position of the cached prefix. Saving those logits separately matters if the cache contains only keys and values.',
      },
      {
        id: 'prefill-decode',
        title: 'Why the first token costs differently',
        body: [
          'Prefill processes a known prompt. Within a layer, many prompt rows can use the same weight tile before it leaves fast memory. Large projections can keep the arithmetic units busy, although short prompts may not. Full causal attention still has a triangular number of query-key comparisons.',
          'The last prompt row supplies the first generated token. Ordinary cached decode then processes one new row per active sequence per step. At small batches, fetching weights can take longer than multiplying by them. Batching spreads those reads over more rows, while long contexts add substantial per-sequence cache traffic.',
        ],
        example: 'A 4,096 × 4,096 matrix of 2-byte weights occupies 32 MiB. Applying it to one row costs about 33.6 million floating-point operations. Applying it to 64 rows costs 64 times as much arithmetic but can reuse the same 32 MiB of weights. Actual traffic also includes inputs, outputs and any rereads.',
        question: 'For 128 prompt tokens and exactly 10 generated tokens, how many forward calls does a simple cached loop need if it stops immediately after selecting token 10?',
        answer: 'One prefill and nine decode calls. The first token comes from prefill, and there is no need to process token 10 to predict an eleventh. Report time to first token separately from the nine later intervals.',
      },
      {
        id: 'greedy-beam',
        title: 'Compare paths, not just next tokens',
        body: [
          'Greedy search appends the highest-scoring token and forgets the alternatives. Beam search keeps a limited number of prefixes. Extend them, add each next token’s log probability to its parent score, then retain the best candidates across parents. Adding logs ranks paths like multiplying probabilities without underflow.',
          'When a child survives, its cache must follow its parent. Two surviving children can even come from the same parent. Finished paths need a stopping rule, and raw probability products tend to favor shorter paths. Length normalization changes that ranking, so compare equal lengths first.',
        ],
        example: 'For a two-token task, A starts at 0.60 and B at 0.40. After A the best continuation has probability 0.51. After B it has 0.95. Greedy returns a path worth 0.306. A width-two beam sees the alternative worth 0.380 and chooses it.',
        question: 'If a third starting token is pruned at step one, can width-two beam search recover it when its next token is nearly certain?',
        answer: 'No. Only surviving prefixes are expanded. A wider beam explores more paths, but a finite beam can still discard the eventual best sequence before its strong continuation becomes visible.',
      },
      {
        id: 'temperature-odds',
        title: 'Predict how temperature changes the odds',
        body: [
          'Sampling draws from a distribution rather than always taking the maximum. For positive temperature T, divide each logit by T before softmax. The odds of token A against B are exp((score A − score B) / T). Only the gap matters, so subtracting the largest logit first is a safe way to avoid overflow.',
          'Low temperatures enlarge gaps and concentrate probability. High temperatures flatten them without reversing the ranking. A request for temperature zero is often implemented as a separate greedy branch. Direct division by zero is undefined, and some libraries require you to disable sampling explicitly.',
        ],
        example: 'Two logits differ by ln(4). At T = 1 the odds are 4:1, giving the favorite 80%. At T = 2 the odds are 2:1, giving it about 67%. At T = 0.5 the odds become 16:1, giving it about 94%.',
        question: 'If a third candidate enters the vocabulary, do those 4:1 odds at T = 1 survive? Does the 80% probability survive?',
        answer: 'The odds survive because the same softmax denominator cancels in the ratio. The probability falls below 80% if the new candidate has any mass, since all three now share the denominator.',
      },
      {
        id: 'nucleus-filter',
        title: 'Decide which tail to cut',
        body: [
          'Top-k keeps the k highest-scoring candidates. Top-p, also called nucleus sampling, sorts candidates by probability and keeps the smallest leading set whose cumulative mass reaches p. Include the token that crosses the threshold. Both methods renormalize the retained probabilities before drawing.',
          'A fixed k leaves the same number of options in an obvious completion and an ambiguous one, ignoring ties. A nucleus can shrink to one option or grow to hundreds. Temperature changes the masses, so applying it before top-p can change which tokens survive even when their order is unchanged.',
        ],
        example: 'With probabilities [0.55, 0.25, 0.12, 0.08], top-k with k = 2 keeps the first two. Top-p with p = 0.90 keeps three because 0.80 falls short and 0.92 crosses the threshold. The third token now has probability 0.12 / 0.92, about 13%.',
        question: 'On the next step the probabilities are [0.93, 0.04, 0.02, 0.01]. Which setting now makes the draw deterministic?',
        answer: 'Top-p at 0.90 retains just the first token because it already covers 93%. Top-k at two still gives the runner-up a chance of 0.04 / 0.97, or about 4.1%.',
      },
      {
        id: 'speculative-verification',
        title: 'Verify a draft without biasing the draw',
        body: [
          'A cheap draft model proposes several tokens in sequence. The target model can score the proposed path in parallel using causal attention and the prefix’s next-token scores. Verification still proceeds left to right. A later score is valid only if the earlier draft tokens became the actual prefix.',
          'Call the actual draft distribution q and the desired target distribution p, including any sampling filters. Accept a proposed token x with probability min(1, p(x) / q(x)). At the first rejection, sample a replacement from the positive parts of p − q divided by their sum. Discard the rejected suffix and roll its cache back.',
          'If the entire draft survives, the final target row supplies a bonus draw unless generation has ended. The method preserves the target distribution, not the exact random sequence. It saves time only if enough accepted tokens amortize drafting and verification.',
        ],
        example: 'For A and B, let q = [0.8, 0.2] and p = [0.5, 0.5]. Accept A with probability 0.5 / 0.8 = 0.625 and B always. This contributes 0.5 to A and 0.2 to B. The missing 0.3 goes entirely to B because only B has positive p − q.',
        question: 'What if you redraw from the original target distribution after rejection instead of using the correction?',
        answer: 'The rejected 0.3 would split evenly. A would end up at 0.65 and B at 0.35. Accepted draws have already supplied all of A’s target mass, so giving it another chance introduces bias.',
      },
    ],
    lab: {
      title: 'Audit a speculative sampler with exact fractions',
      goal: 'Account for every branch of a three-token draw. Compare corrected sampling with a naive retry.',
      python: `from fractions import Fraction as F

draft = [F(x, 10) for x in (6, 3, 1)]
target = [F(x, 10) for x in (3, 4, 3)]
accepted = [q * min(1, p / q) for q, p in zip(draft, target)]
reject = 1 - sum(accepted)
gap = [max(0, p - q) for p, q in zip(target, draft)]
assert sum(gap) == reject

def finish(retry):
    return [a + reject * r for a, r in zip(accepted, retry)]

correct = finish([g / reject for g in gap]) if reject else accepted
naive = finish(target)
print("accepted mass:", sum(accepted))
print("corrected:", *correct)
print("naive:", *naive)
assert correct == target`,
      output: `accepted mass: 7/10
corrected: 3/10 2/5 3/10
naive: 39/100 21/50 19/100`,
      takeaway: 'The accepted mass for each token equals the smaller of its draft and target probabilities. The missing target mass sums to exactly the probability of rejection.',
      steps: [
        'Run python -m pip install torch transformers. Load HuggingFaceTB/SmolLM2-135M with AutoTokenizer and AutoModelForCausalLM on CPU. Use eval mode, torch.inference_mode() and torch.manual_seed(7).',
        'For the prompt “The capital of France is”, take the final logits in float64. Use softmax(logits) for p and softmax(logits / 1.5) for q. This deliberately uses one model twice to test correctness, not speed.',
        'Use torch.multinomial(q, 100000, replacement=True) to draw proposals. Compare independent uniform draws to p[x] / q[x]. Replace rejected IDs with draws from (p - q).clamp_min(0), skipping the draw if none were rejected.',
        'Use torch.bincount to compare the ten most likely target tokens with p. Require each absolute frequency error below 0.01 and the acceptance rate within 0.01 of torch.minimum(p, q).sum(). Repeat with q = p and require zero rejections.',
      ],
    },
    sources: [
      {
        title: 'CS336: Inference, Spring 2025', author: 'Stanford Online', format: 'Video',
        url: 'https://www.youtube.com/watch?v=fcgPYo3OtV0',
        focus: 'Watch the prefill and generation comparison, then the speculative sampling derivation. Track which letter denotes the draft.',
      },
      {
        title: 'How to generate text', author: 'Patrick von Platen', format: 'Guide',
        url: 'https://huggingface.co/blog/how-to-generate',
        focus: 'Follow the greedy and beam search trees, then compare the candidate sets in the sampling examples.',
      },
      {
        title: 'Scaled dot product attention', author: 'PyTorch', format: 'Guide',
        url: 'https://docs.pytorch.org/docs/stable/generated/torch.nn.functional.scaled_dot_product_attention.html',
        focus: 'Check how is_causal aligns a non-square mask before using it with a cached prefix.',
      },
      {
        title: 'The Curious Case of Neural Text Degeneration', author: 'Holtzman et al.', format: 'Paper',
        url: 'https://arxiv.org/abs/1904.09751',
        focus: 'Compare the changing nucleus size with a fixed top-k cutoff in high- and low-confidence contexts.',
      },
      {
        title: 'Fast Inference from Transformers via Speculative Decoding', author: 'Leviathan, Kalman and Matias', format: 'Paper',
        url: 'https://proceedings.mlr.press/v202/leviathan23a.html',
        focus: 'Trace Algorithm 1 through one rejection and one fully accepted draft. Count target calls in each case.',
      },
      {
        title: 'Transformers generation loop', author: 'Hugging Face', format: 'Code',
        url: 'https://github.com/huggingface/transformers/blob/main/src/transformers/generation/utils.py',
        focus: 'Find _speculative_sampling and identify the probability ratio, first rejection and residual draw.',
      },
    ],
  },
  {
    id: 'gpu',
    title: 'GPU & CUDA Fundamentals',
    summary: 'Map a kernel to GPU hardware and estimate whether moving bytes or doing arithmetic limits it.',
    model: 'Launch grid → schedule warps → load tiles → compute → store',
    lessons: [
      {
        id: 'warp-scheduling',
        title: 'How the GPU keeps work in flight',
        body: [
          'An NVIDIA GPU contains many streaming multiprocessors, or SMs. CUDA groups threads into blocks. Each block runs on one SM, which divides it into groups of 32 threads called warps. Multiple blocks can reside on the same SM if their registers, shared memory and threads fit.',
          'A scheduler can issue work from another ready warp while one waits on a memory dependency. Threads in a warp execute a common instruction with a mask of active lanes. If lanes take different branches, the warp may need to execute both paths with different lanes active. This is called divergence.',
        ],
        example: 'A block of 256 threads contains eight warps. If even lanes do one operation and odd lanes do another, every warp splits 16 and 16. If the first 128 threads take one branch and the rest take the other, four whole warps take each path.',
        question: 'Both versions send 128 threads down each path. Which avoids divergence within a warp?',
        answer: 'The split at 128, because the boundary falls between warps. Counting threads per branch misses the cost of issuing instructions with only part of each warp active.',
      },
      {
        id: 'kernel-launch',
        title: 'Launch exactly enough blocks',
        body: [
          'A CUDA kernel is a GPU function marked __global__ in CUDA C++. The CPU launches a grid of blocks, for example add<<<blocks, threads>>>(a, b, out, n). Each thread executes the same function and uses its coordinates to decide which element to process.',
          'For a one-dimensional grid, i = blockIdx.x × blockDim.x + threadIdx.x. Round the block count up and guard the access with i < n. A launch usually returns before the GPU finishes. Operations in the same stream run in order, but the CPU needs a completion signal before it can safely consume the result.',
        ],
        example: 'For 1,000 elements and 256 threads per block, launch (1000 + 255) divided by 256 with integer division: four blocks. Thread 231 in block 3 writes index 999. The last 24 threads must skip the write.',
        question: 'You time only the CPU call that submits the launch and see 5 microseconds. Is that the kernel’s execution time?',
        answer: 'No. The call can finish while the kernel is still queued. Record CUDA events before and after the work in the same stream, wait for the end event, then read elapsed time. Warm up first to exclude one-time setup.',
      },
      {
        id: 'hbm-coalescing',
        title: 'Count the bytes a warp requests',
        body: [
          'On many data-center GPUs, high-bandwidth memory (HBM) holds weights, activations and caches. Capacity tells you how much fits. Bandwidth measures bytes transferred per second. A large model can fit comfortably and still spend most of each decode step reading weights.',
          'Global loads pass through caches. The hardware coalesces a warp’s addresses into memory transactions. On modern NVIDIA GPUs, counting distinct 32-byte sectors is a useful first approximation. Nearby aligned addresses use most of each sector. Strided addresses can ask for many sectors to deliver the same useful data.',
        ],
        example: 'A warp reading 32 consecutive 4-byte floats from a 32-byte boundary touches four sectors, or 128 bytes. Read every eighth float instead and the warp touches 32 sectors, or 1,024 bytes, for the same 128 useful bytes.',
        question: 'Does the strided version necessarily move eight times as many bytes from HBM over the whole kernel?',
        answer: 'No. That ratio describes sectors touched by this warp’s load. Nearby warps might reuse the same sectors from cache. Check actual device-memory traffic before treating the sector count as HBM bytes.',
      },
      {
        id: 'shared-tiles',
        title: 'Trade on-chip space for reuse',
        body: [
          'Registers hold private thread state such as running sums. Shared memory is a block-visible region of on-chip SRAM. Threads can cooperate to load a tile once, synchronize, then read the tile repeatedly while keeping their own partial results in registers.',
          'In a tiled loop, use a block barrier after loading and another before overwriting data that other threads may still read. Boundary threads can load zeros for missing inputs and still reach the barriers. Larger tiles use more shared memory, and too many live variables can spill from registers into memory backed by device DRAM.',
        ],
        example: 'A block loads a 16 × 16 tile from each of two FP16 matrices. The two tiles occupy 2 × 16 × 16 × 2 = 1,024 bytes. Computing 256 outputs with 16 multiply-adds each reuses those inputs for 4,096 multiply-adds before the next load.',
        question: 'If an SM offers 64 KiB of shared memory to blocks and a kernel reserves 24 KiB per block, can three blocks reside together?',
        answer: 'No. Three need 72 KiB. Two is the shared-memory upper bound, and registers or thread limits can reduce it further. A tile that saves loads can also leave fewer warps available to hide latency.',
      },
      {
        id: 'tensor-core-math',
        title: 'Feed the matrix units',
        body: [
          'Tensor Cores perform matrix multiply-accumulate operations on small tiles. A group of threads cooperatively supplies fragments of A, B and an accumulator C to compute A × B + C. A common inference path multiplies FP16 or BF16 inputs with FP32 accumulation, then converts the result for storage.',
          'Libraries such as cuBLAS break a large matrix product into supported tile shapes and arrange data movement around those instructions. Precision, dimensions, alignment and GPU generation affect the chosen kernel. A very narrow product can leave much of a tile idle, and an elementwise operation cannot use the matrix peak as its performance ceiling.',
        ],
        example: 'A 16 × 16 output tile with inner dimension 16 needs 16 × 16 × 16 = 4,096 multiply-adds. Counting one multiply and one addition per pair gives 8,192 floating-point operations, regardless of how many hardware instructions implement the tile.',
        question: 'If the inputs shrink from FP32 to FP16, must a projection run twice as fast?',
        answer: 'No. Input bytes halve, but output traffic, launch cost and tile utilization may still dominate. A different matrix instruction can also change the compute ceiling. Measure the actual shape and precision together.',
      },
      {
        id: 'roofline-bound',
        title: 'Estimate the limiting resource',
        body: [
          'Arithmetic intensity is work in floating-point operations divided by bytes crossing a chosen memory boundary. For an HBM roofline, multiply FLOP per byte by HBM bytes per second. The smaller of that rate and the applicable compute peak is the throughput ceiling. Their intersection is the ridge point.',
          'Equivalently, divide work by peak compute and bytes by peak bandwidth. The larger time is an optimistic lower bound if computation and transfers overlap perfectly. Below the ridge, reducing traffic can help most. Above it, examine math throughput. Either prediction can miss launch overhead, stalls or insufficient parallel work.',
        ],
        example: 'A hypothetical GPU offers 200 TFLOP/s and 2 TB/s, so the ridge is 100 FLOP/byte. A kernel doing 40 billion FLOPs and transferring 1 GB has intensity 40. Its compute floor is 0.2 ms and its memory floor is 0.5 ms. The HBM roof caps it at 80 TFLOP/s.',
        question: 'Keep the work fixed but cut HBM traffic to 250 MB. What is the new bottleneck, and how much does the ideal time improve?',
        answer: 'Intensity rises to 160 FLOP/byte. The memory floor falls to 0.125 ms, below the unchanged 0.2 ms compute floor. The ideal bound improves by 0.5 / 0.2 = 2.5 times, even though traffic fell fourfold.',
      },
    ],
    lab: {
      title: 'Find the batch size that crosses the ridge',
      goal: 'Model an FP16 projection with one weight read per batch. Calculate both time floors without a GPU.',
      python: `width = 4096
peak = 200 * 10**12
bandwidth = 2 * 10**12
print("rows FLOP/byte floor_us limit")
for rows in (1, 64, 256, 512):
    flops = 2 * rows * width * width
    weights = width * width
    inputs = outputs = rows * width
    traffic = 2 * (weights + inputs + outputs)
    math_s = flops / peak
    memory_s = traffic / bandwidth
    limit = "HBM" if memory_s > math_s else "compute"
    floor_us = max(math_s, memory_s) * 1e6
    print(rows, format(flops / traffic, ".2f"), format(floor_us, ".2f"), limit)`,
      output: `rows FLOP/byte floor_us limit
1 1.00 16.79 HBM
64 62.06 17.30 HBM
256 227.56 42.95 compute
512 409.60 85.90 compute`,
      takeaway: 'The first 64 rows share one weight read, so the modeled batch time barely rises. By 256 rows the compute floor dominates. These are bounds for ideal traffic, not measured GPU times.',
      steps: [
        'On an NVIDIA GPU with the CUDA Toolkit, save the linked vectorAdd.cu sample and run nvcc -O3 vectorAdd.cu -o vectorAdd. Run ./vectorAdd 1000 and ./vectorAdd 10000003. Require the CPU and GPU results to match for both uneven lengths.',
        'In a CUDA-enabled PyTorch environment, check torch.cuda.is_available(). Allocate FP16 tensors on the GPU for each lab shape: X with rows × 4096 entries, W with 4096 × 4096 and Y with rows × 4096. Use torch.mm(X, W, out=Y) outside autograd.',
        'Warm up with 20 multiplies. Record two torch.cuda.Event(enable_timing=True) events around 100 multiplies in the same stream. Synchronize the end event, divide elapsed milliseconds by 100, and take the median of five runs per shape.',
        'Report microseconds per batch and per row for all four sizes. Repeat while cycling through eight preallocated weight matrices to reduce L2 reuse. Explain one gap from the model using the GPU’s own bandwidth and dense FP16 peak, cache reuse or launch cost.',
      ],
    },
    sources: [
      {
        title: 'CS336: GPUs, Spring 2025', author: 'Stanford Online', format: 'Video',
        url: 'https://www.youtube.com/watch?v=6OBtO9niT00',
        focus: 'Follow the roofline sketch, then predict which matrix traversal coalesces each warp’s reads.',
      },
      {
        title: 'Intro to CUDA C++', author: 'NVIDIA', format: 'Guide',
        url: 'https://docs.nvidia.com/cuda/cuda-programming-guide/02-basics/intro-to-cuda-cpp.html',
        focus: 'Read the kernel launch and indexing examples. Identify what runs on the host and on the device.',
      },
      {
        title: 'CUDA Samples: vectorAdd.cu', author: 'NVIDIA', format: 'Code',
        url: 'https://github.com/NVIDIA/cuda-samples/blob/master/cpp/0_Introduction/vectorAdd/vectorAdd.cu',
        focus: 'Trace the block count, bounds check and synchronization before the CPU verifies the result.',
      },
      {
        title: 'Going Further with CUDA for Python Programmers', author: 'GPU MODE', format: 'Video',
        url: 'https://www.youtube.com/watch?v=wVsR-YhaHlM',
        focus: 'Watch the shared-memory matrix multiply. Count how many output threads use each loaded tile.',
      },
      {
        title: 'Matrix Multiplication Background', author: 'NVIDIA', format: 'Guide',
        url: 'https://docs.nvidia.com/deeplearning/performance/dl-performance-matrix-multiplication/index.html',
        focus: 'Reproduce the arithmetic intensity formula and check the effect of alignment on Tensor Core efficiency.',
      },
      {
        title: 'FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness', author: 'Dao et al.', format: 'Paper',
        url: 'https://arxiv.org/abs/2205.14135',
        focus: 'Compare the HBM reads and writes in standard attention with the tiled algorithm in section 3.',
      },
    ],
  },
];
