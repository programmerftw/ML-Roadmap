export const advanced = {
  workflows: {
    walkthrough: 'A photo editor normally crops every image and then adjusts the exposure. An agent could inspect the image after each edit and choose what to do next. Here a small lookup table stands in for that decision, and two lists replay what the agent sees.',
    python: `fixed = ["crop", "brighten"]
choices = {"tilted": "rotate", "dark": "brighten", "clear": "stop"}
print("Fixed:", *fixed)
for observations in [["dark", "clear"], ["tilted", "dark", "clear"]]:
    edits = []
    for observation in observations:
        action = choices[observation]
        if action == "stop":
            break
        edits.append(action)
    print("Replay:", *edits)`,
    output: `Fixed: crop brighten
Replay: brighten
Replay: rotate brighten
`,
    takeaway: 'The first photo skipped an unnecessary crop, while the second needed a rotation. Try adding another dark observation before the final clear one. The flexible path can also cost more than the fixed one.',
  },
  tools: {
    walkthrough: 'A poster assistant asks a print shop for a price. The model supplies a copy count, but the shop sets the price and accepts only whole batches of 1 to 50 copies. The dispatcher checks the proposed arguments before calling the pricing function.',
    python: `def quote(copies):
    return 25 * copies

calls = [{"copies": 8}, {"copies": 8, "price": 1}, {"copies": 51}]
for args in calls:
    n = args.get("copies")
    valid = set(args) == {"copies"} and type(n) is int and 1 <= n <= 50
    if valid:
        print(quote(**args), "cents")
    else:
        print("Rejected")`,
    output: `200 cents
Rejected
Rejected
`,
    takeaway: 'The extra price field failed the shape check, while 51 failed the range check. Try True as the copy count: an exact type check rejects it even though Python treats booleans as a kind of integer.',
  },
  mcp: {
    walkthrough: 'A trip planner connects to two MCP servers that both advertise a tool named forecast. One needs a city and the other needs a trail ID. This mock discovery result keeps the server name alongside each tool so the host can show the right input form.',
    python: `servers = {
    "city": [{"name": "forecast", "inputSchema": {"required": ["city"]}}],
    "park": [{"name": "forecast", "inputSchema": {"required": ["trail_id"]}}],
}
menu = {}
for server, tools in servers.items():
    for tool in tools:
        key = (server, tool["name"])
        menu[key] = tool["inputSchema"]["required"]
for key in sorted(menu):
    print("/".join(key), "needs", *menu[key])`,
    output: `city/forecast needs city
park/forecast needs trail_id
`,
    takeaway: 'A server and tool name together identify the destination. Try keying the menu by tool name alone and see which entry disappears. A real client also validates inputs against the full schema.',
  },
  state: {
    walkthrough: 'A scheduling assistant pauses until a colleague replies. When it resumes, the latest message contains only a time, but a saved record still holds the room. The assistant can stop collecting details as soon as both fields are present.',
    python: `import json
required = {"room", "time"}
saved = '{"room": "Cedar"}'
state = json.loads(saved)
for message in [{"time": "14:00"}, {"time": "16:00"}]:
    state.update(message)
    if required <= state.keys():
        print("Ready:", state["room"], state["time"])
        break`,
    output: `Ready: Cedar 14:00
`,
    takeaway: 'Restoring the checkpoint made the first reply sufficient, so the loop left the second reply untouched. Try starting with an empty JSON object and report which field is still missing after the loop.',
  },
  traces: {
    walkthrough: 'A timetable assistant reports the wrong departure platform. Did it fetch a stale timetable or misread the correct one? Compare two failed runs against a verified platform, then inspect the first stage that reported the wrong number.',
    python: `expected = 4
runs = {"A": [("lookup", 6), ("reply", 6)],
        "B": [("lookup", 4), ("reply", 6)]}
for run, trace in runs.items():
    if trace[-1][1] != expected:
        first = next(step for step, value in trace if value != expected)
        print(run, "first mismatch:", first)`,
    output: `A first mismatch: lookup
B first mismatch: reply
`,
    takeaway: 'Both replies failed, but only A already had a bad lookup. Change A’s reply to 4 and notice how an outcome-only check can miss an upstream error that later got corrected.',
  },
  dataset: {
    walkthrough: 'A support team teaches an assistant to route tickets to a department. Two annotators gave the same short request different destinations, and a capitalization difference hid the conflict. Grouping normalized prompts reveals where the training instructions need more context.',
    python: `rows = [("Change plan", "sales"), (" change PLAN ", "billing"),
        ("Lost parcel", "shipping"), ("Lost parcel", "shipping")]
targets = {}
for prompt, answer in rows:
    key = prompt.strip().casefold()
    targets.setdefault(key, set()).add(answer)
for prompt, answers in sorted(targets.items()):
    if len(answers) > 1:
        print(prompt, "->", ", ".join(sorted(answers)))`,
    output: `change plan -> billing, sales
`,
    takeaway: 'Identical labels collapsed into one set entry, leaving only contradictory targets to review. Try adding “before purchase” and “on my invoice” to the two ambiguous prompts and rerun the audit.',
  },
  sft: {
    walkthrough: 'A subtitle model gets one short correction and one longer correction. Suppose it assigns the correct next token a probability of 0.25 in the short answer and 0.8 at each step of the long one. Using those invented probabilities, compute the average negative log probability two ways.',
    python: `from math import log
from statistics import mean
answers = [[0.25], [0.8, 0.8, 0.8]]
losses = [[-log(p) for p in answer] for answer in answers]
by_token = mean(x for row in losses for x in row)
by_answer = mean(mean(row) for row in losses)
print(f"Per token: {by_token:.3f}")
print(f"Equal answer weights: {by_answer:.3f}")`,
    output: `Per token: 0.514
Equal answer weights: 0.805
`,
    takeaway: 'The easier answer supplies three of four tokens, so it pulls the token average down. Try doubling its length with more 0.8 entries and see which average stays fixed.',
  },
  lora: {
    walkthrough: 'A frozen layer produces two scores. A rank-one adapter first compresses two input features into one number, then adds a different multiple of that number to each score. Use hand-picked weights to see the forward pass without training or quantization.',
    python: `x = [3, 1]
base = [[2, 0], [0, 2]]
a, b = [1, -1], [2, -1]
def dot(u, v):
    return sum(i * j for i, j in zip(u, v))
original = [dot(row, x) for row in base]
signal = dot(a, x)
adapted = [y + scale * signal for y, scale in zip(original, b)]
print("Base:", original)
print("With adapter:", adapted)`,
    output: `Base: [6, 2]
With adapter: [10, 0]
`,
    takeaway: 'The shared signal is 3 − 1 = 2, so the adapter adds 4 to one score and subtracts 2 from the other. Try equal input features: the adapter contributes nothing even though its weights are nonzero.',
  },
  dpo: {
    walkthrough: 'A reader prefers a direct answer over a vague one. The reference model already favors the direct answer by 2 to 1, so matching those odds earns no improvement. For a single pair and a DPO scale of 1, compare the loss at three different chosen-to-rejected odds.',
    python: `from math import log, log1p, exp
reference_odds = 2
for odds in [1, 2, 6]:
    margin = log(odds) - log(reference_odds)
    loss = log1p(exp(-margin))
    print(f"{odds}:1 -> loss {loss:.3f}")`,
    output: `1:1 -> loss 1.099
2:1 -> loss 0.693
6:1 -> loss 0.288
`,
    takeaway: 'At 6:1 the preference odds are three times the reference odds, which lowers the loss. Try a reference of 6:1 and check where the neutral loss of 0.693 moves.',
  },
  grpo: {
    walkthrough: 'A code tutor samples three solutions per problem and rewards each by the number of tests passed out of ten. A score of seven is strong in one group and weak in another. This example isolates the group-normalized advantage used in one GRPO variant, without updating a model.',
    python: `from statistics import mean, pstdev
groups = {"hard": [3, 5, 7], "easy": [7, 8, 9]}
for problem, rewards in groups.items():
    spread = pstdev(rewards)
    advantage = (7 - mean(rewards)) / spread if spread else 0
    print(f"{problem}: {advantage:+.2f}")`,
    output: `hard: +1.22
easy: -1.22
`,
    takeaway: 'Seven sits above the hard group’s mean of five but below the easy group’s mean of eight. Try replacing 9 with 10 to see how both the mean and the spread affect the advantage.',
  },
  inference: {
    walkthrough: 'A chat service needs to reserve memory for a growing conversation. Each cached token stores a key and a value for every KV head in every layer. Estimate the raw cache for one sequence using two bytes per element, excluding model weights and allocation overhead.',
    python: `layers, kv_heads, head_width = 16, 4, 64
bytes_per_element = 2
per_token = 2 * layers * kv_heads * head_width * bytes_per_element
for tokens in [1024, 1536, 2048]:
    mib = tokens * per_token / (1024 ** 2)
    print(f"{tokens} tokens: {mib:.1f} MiB")`,
    output: `1024 tokens: 16.0 MiB
1536 tokens: 24.0 MiB
2048 tokens: 32.0 MiB
`,
    takeaway: 'Each additional 512 tokens costs 8 MiB because every token adds the same number of cached elements. Try halving the KV head count while keeping the head width fixed.',
  },
  serving: {
    walkthrough: 'Three requests arrive together, but the server has only two decoding slots. Request A needs three tokens, B needs one and C needs two. In this toy scheduler each active request gets one token per tick, with no time charged for prefill or scheduling.',
    python: `waiting = [("A", 3), ("B", 1), ("C", 2)]
active = []
tick = 0
while waiting or active:
    while waiting and len(active) < 2:
        active.append(waiting.pop(0))
    tick += 1
    print(tick, *(name for name, left in active))
    active = [(name, left - 1) for name, left in active if left > 1]`,
    output: `1 A B
2 A C
3 A C
`,
    takeaway: 'C entered as soon as B finished, so all three requests completed in three ticks. Try moving B to the end of the queue and check which request now waits longer to start.',
  },
  deployment: {
    walkthrough: 'Two builds of a help assistant use the same model and prompt, but one points to a newer document index. A release manifest should flag that difference while ignoring the order in which settings were written. Here the version labels stand in for immutable artifact IDs.',
    python: `import json
from hashlib import sha256
def fingerprint(manifest):
    data = json.dumps(manifest, sort_keys=True).encode()
    return sha256(data).hexdigest()
old = {"model": "m1", "prompt": "p3", "index": "i4"}
rebuilt = {"index": "i4", "prompt": "p3", "model": "m1"}
print("Reordered:", fingerprint(old) == fingerprint(rebuilt))
rebuilt["index"] = "i5"
print("New index:", fingerprint(old) == fingerprint(rebuilt))`,
    output: `Reordered: True
New index: False
`,
    takeaway: 'Sorting keys makes equivalent manifests produce the same bytes. Try adding the decoding temperature to only one build. A fingerprint can reveal changes only to settings you record.',
  },
  monitoring: {
    walkthrough: 'A translation service sometimes retries a request after a formatting error. The dashboard counts only the final attempt, but the provider bills both. Reconstruct each request’s bill from attempt logs using fictional rates of one credit per input token and four per output token.',
    python: `attempts = [("A", 80, 20), ("B", 80, 15), ("B", 80, 20)]
total, last = {}, {}
for request, inputs, outputs in attempts:
    cost = inputs + 4 * outputs
    total[request] = total.get(request, 0) + cost
    last[request] = cost
for request in sorted(total):
    missed = total[request] - last[request]
    print(request, "billed:", total[request], "missed:", missed)`,
    output: `A billed: 160 missed: 0
B billed: 300 missed: 140
`,
    takeaway: 'Both final attempts cost 160 credits, but B also paid for the discarded output and its input. Try changing the failed attempt’s output count from 15 to zero and check whether the hidden cost disappears.',
  },
  release: {
    walkthrough: 'A new receipt parser gets more cases right overall, but a customer depends on handwritten receipts. The release rule allows no drop in the number of correct handwritten results on a fixed test set. Compare the versions by receipt type before expanding the rollout.',
    python: `baseline = {"printed": 6, "handwritten": 4}
candidate = {"printed": 9, "handwritten": 3}
gain = sum(candidate.values()) - sum(baseline.values())
print("Net correct:", f"{gain:+d}")
critical = "handwritten"
change = candidate[critical] - baseline[critical]
print(critical, "change:", change)
print("Pause rollout" if change < 0 else "Gate passed")`,
    output: `Net correct: +2
handwritten change: -1
Pause rollout
`,
    takeaway: 'Three extra printed successes hid one lost handwritten success. Try raising the handwritten count to four to see the boundary of this gate. Passing it alone does not establish readiness for a full rollout.',
  },
};

export const advancedVideos = [
  {
    phaseId: 'agents',
    title: 'How We Build Effective Agents',
    author: 'Barry Zhang, Anthropic',
    url: 'https://www.youtube.com/watch?v=D7_ipDqhtwk',
    focus: 'Apply Zhang’s checklist to a support request. Which decisions can you write down in advance, and when would the value of exploration justify another model call?',
  },
  {
    phaseId: 'fine-tuning',
    title: 'CS336 Spring 2026 · Lecture 15: Mid/Post-Training',
    author: 'Stanford Online',
    url: 'https://www.youtube.com/watch?v=2oH6PWPrYFo',
    focus: 'Follow the shift from demonstrations to preference pairs. In the DPO derivation, identify where the reference policy enters and why a separate reward model is no longer needed.',
  },
  {
    phaseId: 'production',
    title: 'Web Deployment (5) · Testing & Deployment',
    author: 'Full Stack Deep Learning',
    url: 'https://www.youtube.com/watch?v=1BegV7gjqDo',
    focus: 'Compare adding server instances with batching requests on one GPU. In the adaptive batching example, ask what happens to the first request while the server waits for more work.',
  },
];
