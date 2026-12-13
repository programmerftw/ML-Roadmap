export const language = {
  tokens: {
    walkthrough: 'A tiny tokenizer splits both “replay” and “rebuild” after “re”. The prefix has one ID, so both words look up the same row of the embedding table. We can see what a training update would affect by editing that row by hand.',
    python: `vocab = {"re": 0, "play": 1, "build": 2}
table = [(1, 0), (0, 2), (3, 1)]
words = [("re", "play"), ("re", "build")]
ids = [[vocab[piece] for piece in word] for word in words]
print(ids)
table[0] = (1, 5)
for row in ids:
    print([table[i] for i in row])`,
    output: `[[0, 1], [0, 2]]
[(1, 5), (0, 2)]
[(1, 5), (3, 1)]`,
    takeaway: 'Both prefixes changed because the table stores one vector per token, not per occurrence. Edit row 2 instead and predict which word will change.',
  },
  attention: {
    walkthrough: 'In “red glass”, imagine a head updating “glass” from two visible tokens. Give “red” a scaled attention score higher by the natural log of 3. Softmax exponentiates that gap, so “red” gets three times the weight of “glass”. We use one invented value coordinate per token to make the mix visible.',
    python: `from math import exp, log
scores = [log(3), 0]
values = [8, 0]
mass = [exp(s - max(scores)) for s in scores]
weights = [m / sum(mass) for m in mass]
update = sum(w * v for w, v in zip(weights, values))
print([round(w, 2) for w in weights])
print("update:", round(update, 2))`,
    output: `[0.75, 0.25]
update: 6.0`,
    takeaway: 'Scores decide how much to read, while values supply the content. Change the first value to 4 and check which line of output stays the same.',
  },
  decoder: {
    walkthrough: 'A travel assistant must distinguish “Rome to Lima” from “Lima to Rome”. Averaging the two cities gives the same result either way. To favor the destination, a decoder could use position information to put more weight on the second city. This toy example fixes those weights by hand and adds the result to the starting state.',
    python: `city = {"Rome": 2, "Lima": 6}
state = 10
for route in ["Rome to Lima", "Lima to Rome"]:
    start, _, end = route.split()
    a, b = city[start], city[end]
    uniform = state + 0.5 * a + 0.5 * b
    positional = state + 0.2 * a + 0.8 * b
    print(route, uniform, round(positional, 1))`,
    output: `Rome to Lima 14.0 15.2
Lima to Rome 14.0 12.8`,
    takeaway: 'The residual path preserves 10 in both cases. The unequal weights make order visible; swap them to favor the departure city instead.',
  },
  pretraining: {
    walkthrough: 'Two imaginary models predict the next three tokens in a story. Both assign the first two correct tokens a probability of one half, but one gives the last correct token only one chance in sixteen. Taking the negative base-2 logarithm of each probability measures surprise in bits. The mean gives the training loss in bits per token.',
    python: `from math import log2
for name, probs in [("A", [0.5, 0.5, 0.5]), ("B", [0.5, 0.5, 1/16])]:
    bits = [-log2(p) for p in probs]
    loss = sum(bits) / len(bits)
    print(name, bits, "mean:", loss)`,
    output: `A [1.0, 1.0, 1.0] mean: 1.0
B [1.0, 1.0, 4.0] mean: 2.0`,
    takeaway: 'A single unlikely target doubled the mean loss. Replace 1/16 with 1/8 and see how doubling a target probability saves one bit on that token.',
  },
  decoding: {
    walkthrough: 'After “the sky turned”, suppose four colors have the probabilities below, sorted from highest to lowest. With top-p set to 0.8, the first two cover only 75%, so the third must stay. The sampler then divides each retained probability by the total it kept.',
    python: `colors = [("blue", 0.45), ("gray", 0.30), ("pink", 0.15), ("gold", 0.10)]
kept = []
mass = 0
for color, p in colors:
    kept.append((color, p))
    mass += p
    if mass >= 0.8:
        break
for color, p in kept:
    print(color, f"{p / mass:.1%}")`,
    output: `blue 50.0%
gray 33.3%
pink 16.7%`,
    takeaway: 'Blue became more likely because the remaining colors share all the probability mass. Lower the cutoff to 0.75 and check what happens at an exact boundary.',
  },
  models: {
    walkthrough: 'You have 4 GiB free and are comparing two versions of a three-billion-parameter instruction model. Multiplying the parameter count by bits per weight gives an ideal storage estimate. Reserve 1 GiB for other work before deciding which version to try; actual memory also depends on the runtime, quantization metadata and context length.',
    python: `parameters = 3_000_000_000
budget_gib = 4 - 1
for bits in [16, 4]:
    weight_gib = parameters * bits / 8 / 2**30
    print(f"{bits}-bit: {weight_gib:.2f} GiB, within budget: {weight_gib <= budget_gib}")`,
    output: `16-bit: 5.59 GiB, within budget: False
4-bit: 1.40 GiB, within budget: True`,
    takeaway: 'Four bits per weight cuts ideal storage to a quarter of the 16-bit version. Try eight billion parameters to see whether the smaller format still clears this first check.',
  },
  chat: {
    walkthrough: 'A date formatter gets two example conversations before the real request. A short prompt budget may cut off the question if you simply keep the first part of the text. Reserve space for the request and add only complete example pairs, using word counts here as a stand-in for the model tokenizer.',
    python: `examples = ["User: May 2 Assistant: 05-02", "User: Dec 9 Assistant: 12-09"]
request = "User: Apr 3 Assistant:"
budget = 10
prompt = [request]
for pair in reversed(examples):
    candidate = [pair] + prompt
    if len(" ".join(candidate).split()) <= budget:
        prompt = candidate
print(*prompt, sep="\\n")`,
    output: `User: Dec 9 Assistant: 12-09
User: Apr 3 Assistant:`,
    takeaway: 'The request uses four words and each demonstration needs five, so only the most recent pair fits. Raise the budget to 14 and check the order of the restored turns.',
  },
  schemas: {
    walkthrough: 'A room booking assistant returns two integer hours on a 24-hour clock. Both can be valid on their own even when the meeting ends before it starts. For same-day bookings, check the fields first and then check their relationship.',
    python: `import json
for raw in ['[9, 11]', '[14, 10]', '[9, "11"]']:
    hours = json.loads(raw)
    pair = isinstance(hours, list) and len(hours) == 2
    if not pair or not all(type(h) is int and 0 <= h < 24 for h in hours):
        print("invalid fields")
    elif hours[1] <= hours[0]:
        print("invalid interval")
    else:
        print("book", hours[1] - hours[0], "hours")`,
    output: `book 2 hours
invalid interval
invalid fields`,
    takeaway: 'The second pair passes the field checks but fails the time rule. Add a minimum duration of two hours and test a booking from 9 to 10.',
  },
  vision: {
    walkthrough: 'A chart reader needs to locate a thin vertical line. Imagine two four-pixel strips with the dark pixel at different positions, where 0 is black and 255 is white. Averaging adjacent pixels simulates one way to shrink the image before a model sees it.',
    python: `strips = [[0, 255, 255, 255], [255, 0, 255, 255]]
for pixels in strips:
    small = []
    for i in range(0, len(pixels), 2):
        small.append(sum(pixels[i:i+2]) / 2)
    print(pixels, "->", small)`,
    output: `[0, 255, 255, 255] -> [127.5, 255.0]
[255, 0, 255, 255] -> [127.5, 255.0]`,
    takeaway: 'Both strips shrink to identical inputs, so even a perfect reader cannot tell which pixel was dark. Move the second strip’s dark pixel to position three and compare again.',
  },
  evals: {
    walkthrough: 'A revised calendar prompt gets three of four dates right, just like the original. Did it fix the leap-day bug without breaking anything? Compare the two sets of fictional predictions case by case against the same expected dates.',
    python: `cases = ["plain", "leap day", "month end", "holiday"]
expected = ["01-04", "02-29", "04-30", "12-25"]
old = ["01-04", "03-01", "04-30", "12-25"]
new = ["01-04", "02-29", "05-01", "12-25"]
for case, target, a, b in zip(cases, expected, old, new):
    if (a == target) != (b == target):
        print(case, "fixed" if b == target else "regressed")`,
    output: `leap day fixed
month end regressed`,
    takeaway: 'One fix canceled one regression in the overall score. Change the new holiday prediction to a wrong date and see which cases the comparison flags.',
  },
  index: {
    walkthrough: 'A transit guide mentions “night trains” across a three-word chunk boundary. An exact phrase search misses it when the first chunk ends at “night” and the next begins at “trains”. Reuse the last word of each chunk and store the starting word offset so a hit leads back to the guide.',
    python: `words = "Tickets for night trains cost extra".split()
width = 3
for overlap in [0, 1]:
    chunks = {}
    for start in range(0, len(words), width - overlap):
        chunks[f"guide:{start}"] = " ".join(words[start:start+width])
    hits = [key for key, text in chunks.items() if "night trains" in text]
    print("overlap:", overlap, "hits:", hits)`,
    output: `overlap: 0 hits: []
overlap: 1 hits: ['guide:2']`,
    takeaway: 'The overlapping window starts at “night” and contains the full phrase. Try “for night trains” and work out how much overlap that longer query needs.',
  },
  semantic: {
    walkthrough: 'For a query about trains, imagine two hand-made vector coordinates measuring rail and bus content. A long general guide scores higher on the rail coordinate than a short rail-only note. Compare the raw dot product with cosine to see how vector length changes the winner.',
    python: `from math import hypot
query = (1, 0)
docs = {"guide": (3, 4), "rail note": (2, 0)}
for name, vector in docs.items():
    dot = sum(a * b for a, b in zip(query, vector))
    cosine = dot / (hypot(*query) * hypot(*vector))
    print(name, "dot:", dot, "cosine:", round(cosine, 2))`,
    output: `guide dot: 3 cosine: 0.6
rail note dot: 2 cosine: 1.0`,
    takeaway: 'Cosine rewards the rail note for pointing in exactly the query direction. Double both coordinates of the guide to see which score depends on magnitude.',
  },
  hybrid: {
    walkthrough: 'A search for “N8 overnight fare” gives two fictional rankings: keyword search favors a route map and vector search favors a night timetable. Both put the fare page second. Reciprocal rank fusion gives each page a vote of 1 divided by a constant plus its rank, so we can combine the lists without comparing incompatible scores.',
    python: `rankings = [["map", "fares"], ["timetable", "fares"]]
scores = {}
for ranking in rankings:
    for rank, page in enumerate(ranking, start=1):
        scores[page] = scores.get(page, 0) + 1 / (60 + rank)
for page in sorted(scores, key=scores.get, reverse=True):
    print(page, f"{scores[page]:.4f}")`,
    output: `fares 0.0323
map 0.0164
timetable 0.0164`,
    takeaway: 'Two second-place votes outweigh a single first-place vote. Replace “fares” in the second list with “schedule” and see what a downstream reranker would receive if it saw only the top two.',
  },
  citations: {
    walkthrough: 'A rider asks for the fare on route N8. Two published fare sheets give different prices, and neither lists an effective date. With prices already extracted into a small table, we can attach a source to each price and report the disagreement instead of picking the first result.',
    python: `sheets = {"A": {"N8": 4}, "B": {"N8": 6}, "C": {"N9": 5}}
route = "N8"
evidence = {}
for source, prices in sheets.items():
    if route in prices:
        evidence.setdefault(prices[route], []).append(source)
for price, sources in evidence.items():
    print(price, "credits:", ", ".join(sources))
print("conflict" if len(evidence) > 1 else "supported" if evidence else "unknown")`,
    output: `4 credits: A
6 credits: B
conflict`,
    takeaway: 'Grouping sources by price exposes conflicting evidence even when both citations are genuine. Change the route to N7 to test the no-evidence path.',
  },
  'retrieval-evals': {
    walkthrough: 'In two sample rankings, both search systems return the right fare sheet somewhere in their top three results. A rider who opens only the first result would still notice a difference. For each query, give the first relevant hit a score of one divided by its rank, or zero for a miss, then average those scores.',
    python: `gold = ["fares", "hours"]
runs = {"A": [["fares", "map", "hours"], ["map", "hours", "fares"]],
        "B": [["map", "hours", "fares"], ["map", "hours", "fares"]]}
for name, results in runs.items():
    scores = []
    for target, pages in zip(gold, results):
        scores.append(1 / (pages.index(target) + 1) if target in pages else 0)
    print(name, "MRR:", round(sum(scores) / len(scores), 3))`,
    output: `A MRR: 0.75
B MRR: 0.417`,
    takeaway: 'Mean reciprocal rank favors A because its fare sheet appears first instead of third. Score only the first two results per query and see how a missing hit affects B.',
  },
};

export const languageVideos = [
  {
    phaseId: 'transformers',
    title: 'Visualizing transformers and attention',
    author: 'Grant Sanderson',
    url: 'https://www.youtube.com/watch?v=KJtZARuO3JY',
    focus: 'Follow “fluffy blue creature” through one attention head. Identify which vectors determine the weights and which vectors carry information into “creature”.',
  },
  {
    phaseId: 'applications',
    title: 'The prompting playbook',
    author: 'Margot van Laar · Anthropic',
    url: 'https://www.youtube.com/watch?v=G2B0YWuJUgI',
    focus: 'Pause at the five Meridian Mobile test cases. Pick out the control, the billing calculation and the human handoff, then track which prompt changes help each one.',
  },
  {
    phaseId: 'rag',
    title: 'Stanford CS329Z Lecture 3: RAG Explained, from BM25 to Agentic RAG',
    author: 'Diyi Yang · Stanford',
    url: 'https://www.youtube.com/watch?v=psLc-46GqY0',
    focus: 'Start at 23:28 for chunking. At 48:42, compare keyword and dense retrieval, then follow how the lecture evaluates a ranked list and introduces reranking.',
  },
];
