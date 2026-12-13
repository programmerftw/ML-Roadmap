import type { checks } from './checks';

export type Resource = {
  title: string;
  author: string;
  format: 'Course' | 'Guide' | 'Video' | 'Paper' | 'Code';
  url: string;
};

export type Lesson = {
  id: keyof typeof checks;
  title: string;
  insight: string;
  exercise: string;
  resource: Resource;
};

export type Phase = {
  id: string;
  title: string;
  summary: string;
  hours: number;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  lessons: Lesson[];
  project: { title: string; goal: string; steps: string[] };
};

function lesson(id: Lesson['id'], title: string, insight: string, exercise: string,
  format: Resource['format'], name: string, author: string, url: string): Lesson {
  return { id, title, insight, exercise, resource: { title: name, author, format, url } };
}

export const phases: Phase[] = [
  {
    id: 'foundations', title: 'Foundations', level: 'Beginner', hours: 24,
    summary: 'Python, math, and the tools you’ll use to work with real data.',
    lessons: [
      lesson('python', 'Python for beginners',
        'A variable gives a value a name. A list keeps values in order, a loop repeats an operation, and a function lets you reuse it. Together they’re enough to turn a column of numbers into a summary.',
        'Start with CS50P’s Functions, Conditionals and Loops units. In a Python file, write a function that ignores missing values and averages the rest. For [4, None, 8] it should return 6. Decide what an empty list should return and test it.',
        'Course', 'CS50’s Introduction to Programming with Python', 'Harvard', 'https://cs50.harvard.edu/python/'),
      lesson('vectors', 'Linear algebra & NumPy',
        'Think of a table as a matrix: each row describes one observation, each column one feature. A dot product multiplies corresponding features and weights, then adds them to get a single score.',
        'Make a NumPy array with three rows and two features. Multiply it by the weight vector [2, -1] using @. Verify the first result by hand and predict the output shape before running it.',
        'Guide', 'NumPy: the absolute basics for beginners', 'NumPy', 'https://numpy.org/doc/stable/user/absolute_beginners.html'),
      lesson('probability', 'Probability & statistics',
        'A sample mean changes when you collect new data. Repeating the same experiment helps you see how much of a difference could be down to chance.',
        'Simulate 100 groups of 10 fair coin flips. Plot each group’s fraction of heads. Repeat with 1,000 flips per group and explain why the second distribution narrows.',
        'Course', 'Introduction to Probability', 'Harvard Stat 110', 'https://stat110.hsites.harvard.edu/'),
      lesson('calculus', 'Derivatives & gradient descent',
        'A derivative measures how fast a function changes locally. To reduce an error, step opposite its derivative. The learning rate sets how large that step is.',
        'Minimize (x − 3)² from x = 0 using x ← x − η · 2(x − 3). Compare ten steps with learning rates 0.1, 0.5 and 1.1. Plot the error at each step.',
        'Video', 'Essence of calculus', '3Blue1Brown', 'https://www.3blue1brown.com/topics/calculus'),
      lesson('pandas', 'Data analysis with pandas',
        'A DataFrame pairs a table with named rows and columns. Check types, missing values and duplicates before drawing conclusions: a missing price is not a zero price.',
        'Load the Titanic CSV from the pandas tutorials. Count missing ages by passenger class, plot the available ages and describe one limitation of comparing the groups.',
        'Guide', 'Getting started tutorials', 'pandas', 'https://pandas.pydata.org/docs/getting_started/intro_tutorials/index.html'),
    ],
    project: {
      title: 'A passenger data notebook', goal: 'Use the Titanic dataset to investigate how passenger fares varied across classes.',
      steps: ['Load the CSV and document row counts, types, duplicates and missing fares.', 'Compare mean and median fare by class. Plot the distributions with units and labels.', 'Explain two findings and one limitation. Restart the notebook and run every cell in order.'],
    },
  },
  {
    id: 'machine-learning', title: 'Machine Learning', level: 'Beginner', hours: 28,
    summary: 'Train, evaluate, and improve models with scikit-learn.',
    lessons: [
      lesson('splits', 'Datasets, splits & leakage',
        'Train on one set, choose settings on a validation set and reserve the test set for the final estimate. Fitting even a scaler on all rows leaks information about future examples.',
        'Load scikit-learn’s wine dataset with load_wine. Make stratified train, validation and test splits. Check class frequencies and put preprocessing inside a Pipeline.',
        'Guide', 'Common pitfalls and recommended practices', 'scikit-learn', 'https://scikit-learn.org/stable/common_pitfalls.html'),
      lesson('regression', 'Linear & logistic regression',
        'Linear regression predicts a number. Logistic regression turns a linear score into a probability for a binary outcome. A threshold turns that probability into a decision.',
        'Work through the regression modules. Fit a logistic model for class 0 versus the rest of the wine dataset. List the predictions that change as the threshold moves from 0.5 to 0.8.',
        'Course', 'Machine Learning Crash Course', 'Google', 'https://developers.google.com/machine-learning/crash-course'),
      lesson('trees', 'Trees & ensembles',
        'A decision tree splits examples with simple questions. Deep trees can memorize noise. Random forests average many trees trained on different samples and feature subsets to reduce variance.',
        'Fit a shallow tree, an unrestricted tree and a random forest on the same split. Compare training and validation accuracy and identify the largest gap.',
        'Guide', 'Ensembles: gradient boosting and random forests', 'scikit-learn', 'https://scikit-learn.org/stable/modules/ensemble.html'),
      lesson('metrics', 'Metrics & cross-validation',
        'Precision asks how many positive predictions were right. Recall asks how many actual positives were found. Cross-validation gives multiple estimates instead of relying on one lucky split.',
        'Calculate precision and recall from a confusion matrix by hand. Run stratified five-fold validation on the training data and report the mean and spread of macro F1.',
        'Guide', 'Cross-validation: evaluating estimator performance', 'scikit-learn', 'https://scikit-learn.org/stable/modules/cross_validation.html'),
      lesson('clustering', 'Clustering without labels',
        'K-means alternates between assigning points to their nearest center and moving each center to the mean of its group. Large-scale features can dominate distance.',
        'Hide the wine labels. Run K-means before and after standardizing features. Compare cluster sizes and silhouette scores. Explain why a cluster need not correspond to a class.',
        'Guide', 'Clustering', 'scikit-learn', 'https://scikit-learn.org/stable/modules/clustering.html'),
    ],
    project: {
      title: 'Wine cultivar classifier', goal: 'Predict one of three wine cultivars from chemical measurements and explain where the model fails.',
      steps: ['Reserve a stratified test split. Establish a majority-class baseline.', 'Compare logistic regression and a random forest with cross-validation and macro F1.', 'Evaluate the selected pipeline once on the test set. Publish a confusion matrix and a reproducible training script.'],
    },
  },
  {
    id: 'deep-learning', title: 'Deep Learning', level: 'Intermediate', hours: 32,
    summary: 'Build neural networks from scratch and train them in PyTorch.',
    lessons: [
      lesson('tensors', 'Tensors & automatic differentiation',
        'A tensor generalizes a matrix to any number of dimensions. PyTorch records operations on tensors that require gradients, then walks this graph backward to compute derivatives.',
        'Create a tensor x with requires_grad=True, sum its squared entries and call backward(). Check that x.grad equals 2x. Clear gradients and repeat.',
        'Guide', 'Automatic differentiation with torch.autograd', 'PyTorch', 'https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html'),
      lesson('backprop', 'Neurons & backpropagation',
        'An affine layer mixes features. A nonlinear activation lets a stack of layers represent more than a single affine map. Backpropagation distributes the loss gradient through each operation via the chain rule.',
        'Follow the micrograd lecture. Trace a two-input neuron by hand, then perturb one weight slightly to check the sign of its gradient.',
        'Video', 'Neural Networks: Zero to Hero', 'Andrej Karpathy', 'https://www.youtube.com/playlist?list=PLAqhIrjkxbuWI23v9cThsA9GvCAUhRvKZ'),
      lesson('training', 'The PyTorch training loop',
        'Each batch needs a forward pass, a loss, fresh gradients and an optimizer step. Evaluation uses held-out data with training-only behavior disabled.',
        'Use the Fashion-MNIST quickstart. Overfit one batch on purpose, then restore the full loader. Plot train and validation losses for five epochs.',
        'Guide', 'Learn the basics: quickstart', 'PyTorch', 'https://docs.pytorch.org/tutorials/beginner/basics/quickstart_tutorial.html'),
      lesson('cnn', 'Computer vision with CNNs',
        'A convolution applies the same small filter across an image. Sharing parameters makes it possible to recognize a pattern at many locations without learning new weights for each pixel.',
        'Adapt the CIFAR tutorial to grayscale inputs. Print the shape after each layer and count the parameters in your first convolution.',
        'Guide', 'Training a classifier', 'PyTorch', 'https://docs.pytorch.org/tutorials/beginner/blitz/cifar10_tutorial.html'),
      lesson('generalization', 'Regularization & generalization',
        'A growing gap between training and validation performance often signals overfitting. Weight decay discourages large weights; dropout randomly removes activations during training.',
        'Repeat a baseline run with dropout and then weight decay. Keep the split, seed and batch size fixed. Choose a checkpoint by validation loss, not training accuracy.',
        'Course', 'Practical Deep Learning for Coders', 'fast.ai', 'https://course.fast.ai/'),
    ],
    project: {
      title: 'Clothing image recognizer', goal: 'Build a compact Fashion-MNIST classifier and compare it with a fully connected network.',
      steps: ['Create fixed train and validation loaders and train the dense baseline.', 'Train a CNN under the same epoch budget. Compare accuracy and parameter counts.', 'Export the best checkpoint. Reload it in a prediction script and annotate five misclassified images.'],
    },
  },
  {
    id: 'transformers', title: 'Transformers & LLMs', level: 'Intermediate', hours: 32,
    summary: 'From tokens and attention to a working language model.',
    lessons: [
      lesson('tokens', 'Tokenization & embeddings',
        'A tokenizer maps text into discrete IDs. An embedding table maps those IDs to learned vectors. The same sentence can cost very different numbers of tokens across languages and tokenizers.',
        'Encode a sentence, code snippet and multilingual phrase with two tokenizers. Inspect whitespace, count tokens and check that decoding recovers the input.',
        'Course', 'Tokenizers', 'Hugging Face', 'https://huggingface.co/learn/llm-course/en/chapter2/4'),
      lesson('attention', 'Self-attention from scratch',
        'Each query scores the available keys. Scale the scores by the square root of the key dimension, apply a causal mask and use softmax to mix value vectors. Future tokens must have zero weight.',
        'Implement one attention head for four tokens. Print the 4 × 4 weights. Check that rows sum to one and that changing token four cannot affect the output at token two.',
        'Paper', 'Attention Is All You Need', 'Vaswani et al.', 'https://arxiv.org/abs/1706.03762'),
      lesson('decoder', 'Decoder blocks & positional encoding',
        'A decoder alternates causal attention with a feed-forward network. Residual connections carry information across blocks. Position information lets the model distinguish different word orders.',
        'Follow the GPT build. Trace one batch through embeddings, attention, the MLP and the output projection. Annotate every shape, including the vocabulary dimension.',
        'Video', 'Let’s build GPT: from scratch, in code', 'Andrej Karpathy', 'https://www.youtube.com/watch?v=kCc8FmEb1nY'),
      lesson('pretraining', 'Pretraining & scaling',
        'In next-token prediction, the target is the input shifted by one position. Repeated text can make validation look better than it is. Compute, token count and model size all constrain a training run.',
        'Use the CS336 basics assignment as a reference. Deduplicate a small public-domain corpus, split by document and construct input/target pairs. Estimate tokens processed in 500 updates.',
        'Course', 'CS336: Language Modeling from Scratch', 'Stanford', 'https://cs336.stanford.edu/'),
      lesson('decoding', 'Decoding & sampling',
        'Greedy decoding always picks the highest logit. Temperature rescales logits before sampling. Top-p restricts the candidates to a set with enough cumulative probability.',
        'Generate three completions for a fixed prompt with greedy decoding and two sampling temperatures. Compare repeated phrases and factual errors separately.',
        'Guide', 'Generation strategies', 'Hugging Face', 'https://huggingface.co/docs/transformers/generation_strategies'),
    ],
    project: {
      title: 'A tiny GPT', goal: 'Train a character-level decoder on a short public-domain book. Keep it small enough to run locally.',
      steps: ['Create a reversible character vocabulary and a bigram baseline.', 'Train a two-block causal transformer with a short context window. Verify the mask with a unit test.', 'Compare held-out cross-entropy against the baseline and include samples at two temperatures.'],
    },
  },
  {
    id: 'applications', title: 'LLM Applications', level: 'Intermediate', hours: 18,
    summary: 'Design prompts, structured outputs, and multimodal workflows.',
    lessons: [
      lesson('models', 'Choose & run an open model',
        'A base model continues text; an instruction-tuned model is trained to follow requests. Check the model card for its license, language coverage and memory needs before downloading weights.',
        'Run a small instruction model locally, such as a quantized Qwen3 0.6B. Record the exact model tag, memory use and time to answer a short question. Keep this as your baseline.',
        'Guide', 'Quickstart', 'Ollama', 'https://docs.ollama.com/quickstart'),
      lesson('chat', 'Chat templates & prompting',
        'A chat template converts messages into the token sequence a model saw during training. Examples often clarify the intended output better than a long list of instructions.',
        'Classify ten fictional support messages into billing, technical or other. Compare a plain instruction with one example per class. Print the template and inspect the role markers.',
        'Guide', 'Chat templates', 'Hugging Face', 'https://huggingface.co/docs/transformers/chat_templating'),
      lesson('schemas', 'Structured outputs',
        'A schema constrains the shape of a response. It cannot guarantee that a value is correct. Validate business rules separately and give the model a way to express uncertainty.',
        'Define a JSON schema with a category enum, a summary and a nullable order number. Test five incomplete messages. Reject order numbers absent from the input.',
        'Guide', 'Structured outputs', 'Ollama', 'https://docs.ollama.com/capabilities/structured-outputs'),
      lesson('vision', 'Multimodal inputs',
        'A vision-language model combines visual features and text. Small print, crowded layouts and low-resolution images can obscure details even when the answer sounds confident.',
        'Create three synthetic receipts. Use a vision model to extract vendor and total, then compare against a text-only transcription. Count exact matches before and after cropping.',
        'Guide', 'Image-text-to-text', 'Hugging Face', 'https://huggingface.co/docs/transformers/tasks/image_text_to_text'),
      lesson('evals', 'Build a prompt evaluation set',
        'Write representative cases and expected results before optimizing a prompt. Use deterministic tests for exact fields and a short human rubric for subjective properties.',
        'Freeze a test set of 20 fictional tickets with a few ambiguous cases. Score category accuracy, valid JSON and invented fields separately. Keep examples used in prompts out of the test set.',
        'Guide', 'Evaluation best practices', 'OpenAI', 'https://developers.openai.com/api/docs/guides/evaluation-best-practices/'),
    ],
    project: {
      title: 'Support ticket triage', goal: 'Turn fictional messages into validated routing decisions with a human review queue.',
      steps: ['Label 30 synthetic tickets and reserve 20 for final evaluation.', 'Implement structured extraction, validation and a review path for missing information.', 'Compare two prompts on the same held-out inputs. Publish failure examples and the model version.'],
    },
  },
  {
    id: 'rag', title: 'Retrieval & RAG', level: 'Intermediate', hours: 20,
    summary: 'Ground answers in your documents with search and reranking.',
    lessons: [
      lesson('index', 'Chunking & indexing',
        'Retrieval-augmented generation (RAG) supplies relevant passages at answer time. Chunks should preserve enough context to stand alone and carry an ID that points back to the source.',
        'Split five public documentation pages by heading, then by fixed token count. Save the URL, section and chunk ID. Inspect cases where a code sample loses its explanation.',
        'Paper', 'Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks', 'Lewis et al.', 'https://arxiv.org/abs/2005.11401'),
      lesson('semantic', 'Embeddings & vector search',
        'Semantic search ranks passages by similarity to a query vector. With unit-normalized vectors the dot product equals cosine similarity. A high score signals similarity, not proof.',
        'Embed your passages and ten queries with a small Sentence Transformers model. Compute cosine similarity directly and save the top three IDs per query.',
        'Guide', 'Semantic search', 'Sentence Transformers', 'https://www.sbert.net/examples/sentence_transformer/applications/semantic-search/README.html'),
      lesson('hybrid', 'Hybrid search & reranking',
        'Lexical search is strong on exact identifiers, while vector search can recover paraphrases. A cross-encoder reads the query and passage together, trading extra latency for a more informed ranking.',
        'Combine keyword and semantic candidates, remove duplicates and rerank the first ten. Compare results for one exact function name and one paraphrase.',
        'Guide', 'Retrieve & re-rank', 'Sentence Transformers', 'https://www.sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html'),
      lesson('citations', 'Grounding & citations',
        'An answer can include real source IDs and still misrepresent the passages. Require evidence for each claim and an explicit response when the context is insufficient.',
        'Give your local model three numbered passages and require citations. Check cited IDs programmatically. Manually verify each claim, then remove the relevant passage and repeat.',
        'Guide', 'Contextual retrieval', 'Anthropic', 'https://www.anthropic.com/news/contextual-retrieval'),
      lesson('retrieval-evals', 'Evaluate the retrieval pipeline',
        'Retrieval and generation fail differently. Recall@k measures how many known relevant chunks were retrieved. Faithfulness asks whether the answer follows from the supplied context.',
        'Label relevant chunks for ten questions. Calculate recall@3. Run generation with retrieved passages and again with the correct passages to isolate the source of errors.',
        'Guide', 'RAG evaluation metrics', 'Ragas', 'https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/'),
    ],
    project: {
      title: 'A documentation copilot', goal: 'Answer questions about an open-source library with verifiable links back to its docs.',
      steps: ['Index five pages with stable section IDs and create 15 questions, including five unanswerable ones.', 'Compare keyword, vector and reranked retrieval on the answerable questions.', 'Display linked evidence and abstain on missing context. Report recall, citation correctness and abstention rate.'],
    },
  },
  {
    id: 'agents', title: 'AI Agents & Tools', level: 'Advanced', hours: 22,
    summary: 'Connect models to tools and test multi-step agent behavior.',
    lessons: [
      lesson('workflows', 'Workflows versus agents',
        'A workflow follows a path you define. An agent chooses the next action from observations. Use a fixed path when the steps are known; each extra model decision adds cost and uncertainty.',
        'Sketch a fixed search–summarize workflow and an agent that can choose a second search. Name three queries where the second search might change the answer.',
        'Guide', 'Building effective agents', 'Anthropic', 'https://www.anthropic.com/research/building-effective-agents'),
      lesson('tools', 'Function calling',
        'The model proposes a tool name and arguments. Your program validates the proposal, runs an allowed function and returns its result. A proposed call is not an executed action.',
        'Expose a local lookup_book(title) function over a fictional catalog. Handle unknown titles and malformed arguments explicitly, then test requests that need no lookup.',
        'Guide', 'Tool calling', 'Ollama', 'https://docs.ollama.com/capabilities/tool-calling'),
      lesson('mcp', 'Model Context Protocol',
        'MCP defines a shared interface between hosts, clients and servers. A client can discover available tools and their schemas instead of hard-coding each integration.',
        'Map a local catalog to a read-only MCP tool and a resource. Sketch initialization, tool discovery and a single lookup, labeling which component owns the data.',
        'Guide', 'MCP architecture overview', 'Model Context Protocol', 'https://modelcontextprotocol.io/docs/learn/architecture'),
      lesson('state', 'State, memory & stopping rules',
        'The context window is a working set, not permanent memory. Track completed actions and evidence outside the prompt. Stop when the task is complete, a call repeats or the budget runs out.',
        'Implement a three-call limit, track visited IDs and return partial evidence on timeout. Simulate a repeated response and confirm the loop terminates.',
        'Course', 'AI Agents Course', 'Hugging Face', 'https://huggingface.co/learn/agents-course/en/unit0/introduction'),
      lesson('traces', 'Agent traces & evaluations',
        'Several action sequences can solve the same task. Grade the outcome first and inspect traces to diagnose failures. Repeat each task to measure reliability across runs.',
        'Run five catalog queries three times each. Log tool names, durations and final item IDs. Compare success on at least one run with success on all three runs.',
        'Guide', 'Demystifying evals for AI agents', 'Anthropic', 'https://www.anthropic.com/research/demystifying-evals-for-ai-agents'),
    ],
    project: {
      title: 'A reading list agent', goal: 'Recommend books from a local catalog while respecting a reader’s constraints and a strict call budget.',
      steps: ['Create a small catalog and implement read-only search and detail tools.', 'Validate inputs, cap tool calls and return only catalog IDs with evidence.', 'Evaluate ten tasks across three runs. Include an impossible request and document one trace that explains a failure.'],
    },
  },
  {
    id: 'fine-tuning', title: 'Fine-tuning & Alignment', level: 'Advanced', hours: 28,
    summary: 'Adapt open models with LoRA, preferences, and feedback.',
    lessons: [
      lesson('dataset', 'Build an instruction dataset',
        'Fine-tuning is useful for consistent behavior or format. Frequently changing facts are usually better retrieved. Duplicate examples across splits can hide poor generalization.',
        'Create 30 fictional input/output pairs for rewriting product titles. Group near-duplicates before splitting, check usage rights and render three examples with the model’s template.',
        'Guide', 'Dataset formats', 'Hugging Face TRL', 'https://huggingface.co/docs/trl/dataset_formats'),
      lesson('sft', 'Supervised fine-tuning',
        'Supervised fine-tuning (SFT) increases the likelihood of demonstrated answers. For assistant-only training, mask other tokens out of the loss and confirm that the template supports the mask.',
        'Inspect labels for one tokenized conversation. Run a few training steps with a tiny model and confirm that one batch can be memorized before attempting a full run.',
        'Course', 'Supervised fine-tuning', 'Hugging Face', 'https://huggingface.co/learn/llm-course/en/chapter11/3'),
      lesson('lora', 'LoRA & quantization',
        'LoRA freezes the original weights and learns a low-rank update. QLoRA also quantizes the frozen base to reduce memory demand. Training fewer parameters does not remove activation memory costs.',
        'For a 512 × 512 matrix, calculate the trainable parameter count for rank 8 using two smaller matrices. Attach adapters to a tiny model and verify the reported counts.',
        'Course', 'LoRA: Low-Rank Adaptation', 'Hugging Face', 'https://huggingface.co/learn/llm-course/en/chapter11/4'),
      lesson('dpo', 'Preference learning with DPO',
        'Direct Preference Optimization learns from a preferred and rejected answer to the same prompt. It encourages a higher relative preference for the chosen answer compared with a reference policy.',
        'Construct five preference pairs with a written rubric. Reverse their display order and ask a second reader to label them. Resolve disagreements before training.',
        'Paper', 'Direct Preference Optimization', 'Rafailov et al.', 'https://arxiv.org/abs/2305.18290'),
      lesson('grpo', 'Reasoning rewards & GRPO',
        'Group Relative Policy Optimization compares rewards for multiple completions of a prompt. A flawed reward can improve measured scores without improving actual answers.',
        'Write a verifier for small arithmetic problems. Generate several candidates, score them and subtract the group mean. Include a well-formatted wrong answer to test the verifier.',
        'Course', 'Open R1 for Students', 'Hugging Face', 'https://huggingface.co/learn/llm-course/en/chapter12/1'),
    ],
    project: {
      title: 'A product title adapter', goal: 'Test whether a small LoRA adapter beats a few-shot prompt for rewriting product titles.',
      steps: ['Prepare train and test pairs with distinct product families and define format and factuality checks.', 'Run the baseline and train a low-rank adapter on a small open model. Save its config and seed.', 'Compare held-out scores and manually inspect invented specs. Document compute needs and when to keep the baseline.'],
    },
  },
  {
    id: 'production', title: 'Production AI', level: 'Advanced', hours: 24,
    summary: 'Serve, benchmark, and monitor an LLM application in use.',
    lessons: [
      lesson('inference', 'Inference & the KV cache',
        'Prefill processes the prompt; decoding generates one token at a time. Caching past keys and values avoids recomputation but consumes memory as context and concurrency grow.',
        'Watch the inference lecture. Hold output length constant and measure time to first token for three prompt lengths. Report decode tokens per second separately.',
        'Video', 'CS336 Spring 2026 · Lecture 10: Inference', 'Stanford', 'https://www.youtube.com/playlist?list=PLoROMvodv4rMqXOcazWaTUHhq-yembLCV'),
      lesson('serving', 'Serving & continuous batching',
        'Continuous batching lets new requests replace finished ones while others keep decoding. Throughput can rise even as an individual request waits longer.',
        'Use vLLM on supported hardware or your local runtime. Compare one and four simultaneous requests on a local model. Record throughput and per-request latency across repeated runs.',
        'Guide', 'vLLM quickstart', 'vLLM', 'https://docs.vllm.ai/en/latest/getting_started/quickstart/'),
      lesson('deployment', 'Package a reproducible service',
        'A service contract separates callers from model internals. Version the model, prompt and retrieval index together so a past response can be investigated.',
        'Wrap your local generator in a typed FastAPI route. Add input length limits, a timeout and a version field. Test a normal request and an empty prompt.',
        'Guide', 'FastAPI tutorial', 'FastAPI', 'https://fastapi.tiangolo.com/tutorial/'),
      lesson('monitoring', 'Observability & cost',
        'A trace connects retrieval, generation and validation for one request. Percentiles expose slow outliers that averages hide. Collect timings and token counts without storing private prompts.',
        'Instrument each stage locally and run 50 representative requests. Calculate p50 and p95 latency, errors and total tokens per successful response.',
        'Guide', 'Tracing concepts', 'OpenTelemetry', 'https://opentelemetry.io/docs/concepts/signals/traces/'),
      lesson('release', 'Release gates & rollback',
        'A release needs explicit quality and latency limits. Compare a candidate with a pinned baseline on the same cases, stage the rollout and retain a way to restore the last good version.',
        'Write a test that rejects a model update when citation accuracy drops or p95 latency exceeds your budget. Deliberately break the prompt and rehearse restoring the baseline.',
        'Course', 'Full Stack Deep Learning', 'Full Stack Deep Learning', 'https://fullstackdeeplearning.com/course/2022/'),
    ],
    project: {
      title: 'Production RAG service', goal: 'Package the documentation copilot as a versioned, measurable service with a rollback plan.',
      steps: ['Ship a locally runnable endpoint with source citations and reproducible setup instructions.', 'Automate the RAG evaluation set and collect latency and token counts without logging raw questions.', 'Compare two versions against a release budget. Demonstrate rollback and publish a short operations guide.'],
    },
  },
];

export const resources = phases.flatMap(phase =>
  phase.lessons.map(lesson => ({ ...lesson.resource, phase, lesson })));

export const numberLabel = (index: number) => String(index + 1).padStart(2, '0');
export const unitPath = (phase: Phase, unit: Lesson['id'] | 'project' = phase.lessons[0].id) => `/journey/${phase.id}/${unit}`;
export const units = phases.flatMap(phase => [
  ...phase.lessons.map(lesson => ({ phase, title: lesson.title, path: unitPath(phase, lesson.id) })),
  { phase, title: phase.project.title, path: unitPath(phase, 'project') },
]);
