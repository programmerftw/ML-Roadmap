export const basics = {
  python: {
    walkthrough: 'A café sells 3, 5 and 2 rolls in its first three orders. The line starting with def names a recipe for adding up any list of orders. Each trip through the loop puts the next quantity in rolls, so total goes from 0 to 3 to 8 to 10. The return line sits outside the loop so it sends back the finished count.',
    python: `def count_rolls(orders):
    total = 0
    for rolls in orders:
        total = total + rolls
    return total

morning = [3, 5, 2]
print(count_rolls(morning))`,
    output: `10
`,
    takeaway: 'Each call starts with its own total of zero. Add print(count_rolls([4, 1])) at the end and check that the afternoon count starts fresh.',
  },
  vectors: {
    walkthrough: 'A customer orders two rolls, one tea and three apples. A roll costs $4, tea costs $3 and an apple costs $1. The loop visits positions 0, 1 and 2, starting with two rolls at $4 each. Adding all three contributions does the same work as quantities @ prices would with NumPy arrays.',
    python: `quantities = [2, 1, 3]
prices = [4, 3, 1]
bill = 0
for i in range(len(quantities)):
    bill = bill + quantities[i] * prices[i]
print("Dollars:", bill)`,
    output: `Dollars: 14
`,
    takeaway: 'The positions tell Python which values belong together. Swap just the first two prices and explain why the bill changes even though the order stayed the same.',
  },
  probability: {
    walkthrough: 'Three customers waited 2, 4 and 9 minutes. If you pick two different customers at random, each of the three possible pairs is equally likely. Only the pair who waited 2 and 4 minutes has an average below 5, even though all three customers together averaged exactly 5.',
    python: `pairs = [[2, 4], [2, 9], [4, 9]]
below = 0
for pair in pairs:
    average = sum(pair) / 2
    print("Mean:", average)
    if average < 5:
        below = below + 1
print("Below 5:", below, "of", len(pairs))`,
    output: `Mean: 3.0
Mean: 5.5
Mean: 6.5
Below 5: 1 of 3
`,
    takeaway: 'Counting equally likely samples gives an exact probability of one third. Change the cutoff to 6 in both the condition and the print label, then see which pair crosses it.',
  },
  calculus: {
    walkthrough: 'A café needs one posted wait estimate for two orders that took 4 and 8 minutes. At an estimate of 10, the squared errors are 36 and 4. Probe the total error just above and below 10, then divide the change by the distance between probes to estimate the slope. A positive slope tells us to lower the estimate.',
    python: `def loss(minutes):
    return (minutes - 4) ** 2 + (minutes - 8) ** 2

guess = 10
h = 0.5
slope = (loss(guess + h) - loss(guess - h)) / (2 * h)
better = guess - 0.125 * slope
print("Slope:", slope)
print("New estimate:", better)
print("Loss:", loss(guess), "to", loss(better))`,
    output: `Slope: 16.0
New estimate: 8.0
Loss: 40 to 16.0
`,
    takeaway: 'Moving against the slope reduced the combined error, even though the estimate still misses the faster order. Start at 6 instead and check why the two probes give identical losses.',
  },
  pandas: {
    walkthrough: 'A register exports the same receipt twice after a retry. Each dictionary below represents a row, with named columns for receipt ID and amount. Both customers spent 6 dollars, so removing duplicate amounts would erase a real sale. Keeping one row per ID mirrors drop_duplicates(subset="id") on a pandas DataFrame.',
    python: `rows = [{"id": 7, "amount": 6},
        {"id": 7, "amount": 6},
        {"id": 8, "amount": 6}]
seen = []
sales = 0
for row in rows:
    if row["id"] not in seen:
        seen.append(row["id"])
        sales = sales + row["amount"]
print("Sales:", sales)`,
    output: `Sales: 12
`,
    takeaway: 'The receipt ID identifies a transaction even when prices repeat. Change the second amount to 9 and decide what you would need to know before trusting the first copy.',
  },
  splits: {
    walkthrough: 'A delivery service wants to predict delays at restaurants it has never served. A random split puts different orders from Pine in training and validation. A model could remember that Pine is usually slow, a shortcut it will not have for a new restaurant. Check for shared names before fitting anything.',
    python: `train = ["Pine", "Oak", "Pine"]
validation = ["Elm", "Pine"]
test = ["Ash"]
print("Validation overlap:", sorted(set(train) & set(validation)))
known = set(train) | set(validation)
print("Test overlap:", sorted(known & set(test)))`,
    output: `Validation overlap: ['Pine']
Test overlap: []
`,
    takeaway: 'Sets collapse duplicates. The & operator finds shared names, while | collects names from either set. Move the Pine order from validation into training and check that both overlap lists are now empty.',
  },
  regression: {
    walkthrough: 'A courier needs two forecasts: travel time in minutes and the chance of arriving late. Suppose a fitted line allows 5 minutes for pickup plus 3 per kilometer. A separate logistic model gives a 4 km trip a score of zero, which its S-shaped sigmoid function converts to a 50% chance of delay.',
    python: `from math import exp

for km in [2, 4, 6]:
    minutes = 5 + 3 * km
    score = km - 4
    probability = 1 / (1 + exp(-score))
    print(km, "km:", minutes, "minutes,", round(100 * probability), "% late")`,
    output: `2 km: 11 minutes, 12 % late
4 km: 17 minutes, 50 % late
6 km: 23 minutes, 88 % late
`,
    takeaway: 'The line adds a fixed number of minutes per kilometer, while the sigmoid keeps the probability between zero and one. Add a 12 km trip and compare how much each prediction can still grow.',
  },
  trees: {
    walkthrough: 'Three tiny trees estimate delivery time for a rainy 4 km trip. Each asks one yes-or-no question and returns the average time from the training orders in the chosen branch, called a leaf. The first distance rule predicts 24 minutes, but the other distance rule sends this trip to its shorter branch.',
    python: `km = 4
rain = True
tree_a = 24 if km > 3 else 12
tree_b = 21 if rain else 15
tree_c = 27 if km > 5 else 15
times = [tree_a, tree_b, tree_c]
print("Trees:", times)
print("Mean minutes:", sum(times) / len(times))`,
    output: `Trees: [24, 21, 15]
Mean minutes: 20.0
`,
    takeaway: 'A regression forest averages predictions, so changing one leaf by 12 minutes shifts this three-tree estimate by only 4. Set km to 6 and identify which tree changes its answer.',
  },
  metrics: {
    walkthrough: 'A dispatcher flags orders likely to arrive late. Each pair below lists the actual late orders and the alerts from a model trained on the other fold. In the first fold, both alerts were right, but one late order went unnoticed. In the second, every late order got an alert at the cost of two false alarms.',
    python: `folds = [({1, 2, 3}, {1, 2}), ({5, 6}, {5, 6, 7, 8})]
for late, alerts in folds:
    hits = len(late & alerts)
    precision = hits / len(alerts)
    recall = hits / len(late)
    print("Precision:", precision, "Recall:", round(recall, 2))`,
    output: `Precision: 1.0 Recall: 0.67
Precision: 0.5 Recall: 1.0
`,
    takeaway: 'Both scores count the same hits, but only recall counts missed orders in its denominator. Remove alert 8 from the second fold and predict which score stays fixed.',
  },
  clustering: {
    walkthrough: 'A dispatcher wants two pickup hubs along a straight road. Start at kilometer markers 0 and 10, and assign each stop to its closer hub. The stops at 1, 3 and 4 pull the first hub toward their mean, while the stop at 9 gets the second hub to itself. This is one round of K-means.',
    python: `left, right = 0, 10
for step in range(2):
    a, b = [], []
    for stop in [1, 3, 4, 9]:
        if abs(stop - left) <= abs(stop - right):
            a.append(stop)
        else:
            b.append(stop)
    left, right = sum(a) / len(a), sum(b) / len(b)
    print(a, b, "centers:", round(left, 2), right)`,
    output: `[1, 3, 4] [9] centers: 2.67 9.0
[1, 3, 4] [9] centers: 2.67 9.0
`,
    takeaway: 'The centers stop moving when the assignments repeat. Start the right hub at 7 instead of 10 and see why the stop at 4 switches groups on the second pass.',
  },
  tensors: {
    walkthrough: 'A camera multiplies every pixel in a 2 × 2 image by the same gain, then sums the brightness. A small increase in gain changes the total through four separate paths, one per pixel. The derivative of gain times a pixel value with respect to gain is that pixel value. Here we add those contributions by hand, just as autograd would for a shared parameter.',
    python: `image = [[1, 2], [0, 4]]
gain = 3
brightness = 0
grad_gain = 0
for row in image:
    for pixel in row:
        brightness += gain * pixel
        grad_gain += pixel
print("Brightness:", brightness)
print("Gain gradient:", grad_gain)`,
    output: `Brightness: 21
Gain gradient: 7
`,
    takeaway: 'The gradient is 7 because all four pixels share the gain. Raise gain to 4 and verify that brightness increases by exactly 7 while the gradient stays fixed.',
  },
  backprop: {
    walkthrough: 'A brightness detector multiplies a pixel by a weight, subtracts 3 and applies ReLU, which clips negative values to zero. We want an output of 5 and use squared error. With a pixel value of 2, the detector produces 1, so the loss slope at the output is twice the error, or −8. Multiply by the ReLU slope and then by the pixel value to carry that slope back to the weight.',
    python: `weight = 2
target = 5
for pixel in [2, 1]:
    score = weight * pixel - 3
    output = max(0, score)
    grad_output = 2 * (output - target)
    grad_score = grad_output if score > 0 else 0
    grad_weight = grad_score * pixel
    print("Output:", output, "Weight gradient:", grad_weight)`,
    output: `Output: 1 Weight gradient: -16
Output: 0 Weight gradient: 0
`,
    takeaway: 'The darker pixel has a larger error but a zero weight gradient because ReLU is flat below zero. Replace the subtraction of 3 with a subtraction of 1 and check whether both pixels now send a learning signal.',
  },
  training: {
    walkthrough: 'A camera adds a learned correction to each raw reading. Two calibration shots need corrections of 2 and 4, so one shared value must compromise. Each pass computes fresh errors, averages their squared values for the loss and uses twice the mean error as the gradient. The final shot checks the learned correction without updating it.',
    python: `correction = 0
batch = [(3, 5), (4, 8)]
for step in range(3):
    errors = []
    for raw, target in batch:
        errors.append(raw + correction - target)
    loss = sum(e ** 2 for e in errors) / len(batch)
    gradient = 2 * sum(errors) / len(batch)
    print("Correction:", correction, "Loss:", loss)
    correction -= 0.25 * gradient
print("Held-out error:", 6 + correction - 9)`,
    output: `Correction: 0 Loss: 10.0
Correction: 1.5 Loss: 3.25
Correction: 2.25 Loss: 1.5625
Held-out error: -0.375
`,
    takeaway: 'Each update uses only the current errors. In PyTorch, zero_grad() clears old gradients before backward() adds new ones. Run six steps and see why the training loss approaches 1 even as the held-out error approaches zero.',
  },
  cnn: {
    walkthrough: 'Read one row of a grayscale photo from left to right. A two-pixel filter with weights −1 and 1 subtracts the left brightness from the right. Moving from 2 to 9 gives a strong positive response, while stepping back down from 9 to 2 gives a negative one. This is the one-dimensional version of sliding a CNN filter over an image.',
    python: `pixels = [2, 2, 9, 9, 2]
weights = [-1, 1]
edges = []
for i in range(len(pixels) - 1):
    response = weights[0] * pixels[i] + weights[1] * pixels[i + 1]
    edges.append(response)
print(edges)`,
    output: `[0, 7, 0, -7]
`,
    takeaway: 'The weights sum to zero, so a uniform patch gives no response regardless of brightness. Add 3 to every pixel and check whether even the two edge responses stay unchanged.',
  },
  generalization: {
    walkthrough: 'Two camera sensors always report the same value during training. With readings of 2 and 2, weights of 5 and −4 predict the target of 2 just as well as weights of 0.5 and 0.5. An L2 penalty adds a cost proportional to the sum of squared weights. Now suppose the second sensor reads 2.1 on a new shot whose true brightness is still 2.',
    python: `for a, b in [(5, -4), (0.5, 0.5)]:
    train_error = a * 2 + b * 2 - 2
    penalty = 0.1 * (a ** 2 + b ** 2)
    objective = train_error ** 2 + penalty
    new_prediction = a * 2 + b * 2.1
    print("Objective:", round(objective, 2))
    print("New prediction:", round(new_prediction, 2))`,
    output: `Objective: 4.1
New prediction: 1.6
Objective: 0.05
New prediction: 2.05
`,
    takeaway: 'The penalty favors the smaller weights, which amplify this sensor error less. Replace 2.1 with 1.9 to see whether that advantage depends on the direction of the error.',
  },
};

export const basicsVideos = [
  {
    phaseId: 'foundations',
    title: 'CS50P · Lecture 2: Loops',
    author: 'David J. Malan · Harvard',
    url: 'https://www.youtube.com/watch?v=-7xg8pGcP6w',
    focus: 'Watch Malan replace numbered lookups with a loop over students. When he switches to a list of dictionaries, pause and identify what represents one row and what selects a column.',
  },
  {
    phaseId: 'machine-learning',
    title: 'Machine Learning Fundamentals: Cross Validation',
    author: 'Josh Starmer · StatQuest',
    url: 'https://www.youtube.com/watch?v=fSytzGwwBVw',
    focus: 'Follow one of the four colored blocks through every split. Count how often it trains the model and how often it scores it, then explain why competing models should use the same folds.',
  },
  {
    phaseId: 'deep-learning',
    title: 'Backpropagation, intuitively | Deep Learning Chapter 3',
    author: 'Grant Sanderson · 3Blue1Brown',
    url: 'https://www.youtube.com/watch?v=Ilg3gGewQ5U',
    focus: 'Pause on the handwritten 2. Compare two connections into the output neuron for 2 and predict which weight should change more based on how active each incoming neuron is.',
  },
];
