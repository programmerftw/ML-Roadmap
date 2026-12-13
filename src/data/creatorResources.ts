import type { Resource } from './roadmapData';
import { avbVideos } from './avbVideos.ts';
import { avbCompanions } from './avbCompanions.ts';

export const creator = {
  name: 'Neural Breakdown with AVB',
  authorName: 'Avishek Biswas',
  channelUrl: 'https://www.youtube.com/@avb_fj',
  websiteUrl: 'https://neuralavb.com',
  githubUrl: 'https://github.com/avbiswas',
  searchAliases: 'AVB avb_fj neural_avb Neural Breakdown Paper Breakdown Avishek Biswas',
  checkedAt: '2026-12-14',
};

export type CreatorResource = Resource & {
  id: string;
  focus: string;
  prerequisites: string;
  lessons: string[];
  tier: 'essential' | 'extension';
  duration?: string;
  series?: string;
};

type CreatorGroup = {
  id: string;
  title: string;
  href: string;
  description: string;
  items: CreatorResource[];
};

const core = (phase: string, ...lessons: string[]) => lessons.map(id => `/journey/${phase}/${id}`);
const inference = (phase: string, ...lessons: string[]) => lessons.map(id => `/inference/${phase}/${id}`);
const author = 'Avishek Biswas · Neural Breakdown with AVB';

function video(id: keyof typeof avbVideos, tier: CreatorResource['tier'], lessons: string[],
  focus: string, prerequisites: string, series?: string): CreatorResource {
  const { title, seconds } = avbVideos[id];
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);
  const duration = hours ? `${hours} hr ${minutes} min` : `${Math.max(1, minutes)} min`;
  return { id: `avb-${id}`, title, author, format: 'Video', url: `https://www.youtube.com/watch?v=${id}`,
    duration, tier, lessons, focus, prerequisites, ...(series ? { series } : {}) };
}

// Ordering is editorial: prerequisites first, then a build, then optional research.
// Only videos with public playback confirmed in the source audit enter this collection.
const videoGroups: CreatorGroup[] = [
  {
    id: 'pytorch', title: 'Neural networks & PyTorch', href: '/journey/deep-learning/tensors',
    description: 'Start after Python, vectors and derivatives. Connect tensor operations and gradients to a training loop before moving into architectures.',
    items: [
      video('_fZwxh2aro8', 'essential', core('deep-learning', 'tensors', 'backprop', 'training'),
        'At 1:40 trace tensor shapes; at 5:36 explain automatic differentiation. Rebuild the small linear model before moving to the image and text examples.',
        'Python functions, matrix multiplication and derivatives.'),
      video('kebSR2Ph7zg', 'essential', core('deep-learning', 'cnn', 'project'),
        'Follow the kernels and feature maps from 1:18 to the multi-kernel examples. Predict the output shape and describe what changes when another layer is added.',
        'Tensors, a training loop and the convolution lesson.'),
      video('N_PocrMHWbw', 'extension', core('deep-learning', 'cnn', 'generalization'),
        'Compare the purpose of Inception, batch normalization and residual connections. Choose one architectural change to test on the clothing classifier.',
        'Convolutions and validation metrics.'),
      video('FslFZx08beM', 'extension', [],
        'Sketch an encoder, latent representation and decoder. Distinguish reconstruction from generation when the discussion moves to variational autoencoders.',
        'Neural-network layers and basic probability.'),
      video('7zpz_AlFW2w', 'extension', [],
        'Compare a KAN layer with an MLP, then identify what the spline grid changes. Treat the reported comparisons as research results to inspect, not a universal replacement for MLPs.',
        'MLPs, activation functions and gradient descent.'),
    ],
  },
  {
    id: 'attention', title: 'Attention & language models', href: '/journey/transformers/attention',
    description: 'Build intuition for weighted averages, learn self-attention, then implement a causal decoder. Architectural research comes after the basic model.',
    items: [
      video('frosrL1CEhw', 'essential', [...core('transformers', 'attention'), ...inference('transformers', 'attention-weights')],
        'At 9:00 connect attention to a weighted mean, then follow the math at 10:30. Explain which part chooses the weights and which part supplies the information.',
        'Vectors, dot products and weighted averages.', 'Attention to Transformers · 1: attention'),
      video('4naXLhVfeho', 'essential', [...core('transformers', 'attention', 'decoder'), ...inference('transformers', 'visibility-rules')],
        'Trace self-attention at 5:26 and the causal mask at 9:25. Change a future input token and predict which earlier outputs must remain unchanged.',
        'The preceding attention introduction.', 'Attention to Transformers · 2: self-attention'),
      video('s3OUzmUDdg8', 'essential', [...core('transformers', 'attention', 'decoder', 'project'), ...inference('transformers', 'attention-weights', 'visibility-rules')],
        'Follow matrix multiplication at 3:00, PyTorch attention at 21:18, causal masking at 30:37 and decoder blocks at 33:37. Annotate shapes while rebuilding one block.',
        'PyTorch tensors, softmax and the two attention introductions.'),
      video('uocYQH0cWTs', 'extension', core('transformers', 'tokens', 'pretraining'),
        'Use the historical overview to connect embeddings, recurrent models, encoder-decoder models and GPT. Write down the limitation each transition tries to address.',
        'Embeddings and an introductory understanding of attention.'),
      video('0P6-6KhBmZM', 'extension', core('transformers', 'decoder'),
        'Compare the inductive biases of convolution, recurrence and attention. Identify which assumptions are still present in a transformer rather than taking the title literally.',
        'CNNs, sequence models and self-attention.', 'Attention to Transformers · 3: architectural choices'),
      video('hSJ-ZKBydXU', 'extension', [...core('transformers', 'tokens'), ...inference('transformers', 'byte-pair-merges', 'embedding-lookup')],
        'Compare subword tokenizers at 3:39 with bytes at 11:15. Explain how entropy-based patches change sequence length and compute allocation in BLT.',
        'Tokenization, embeddings and a standard transformer.'),
      video('rkNrmlDpTKE', 'extension', core('transformers', 'decoder'),
        'Start with the residual-connection review at 4:29, then compare ordinary residual additions with hyper-connections and the proposed constraint.',
        'Residual decoder blocks and matrix operations.'),
      video('z0Y8-IUwBKE', 'extension', [],
        'Sketch how a looped transformer reuses internal layers. Separate additional inference-time computation from adding more independently parameterized layers.',
        'Decoder blocks, training objectives and autoregressive generation.'),
    ],
  },
  {
    id: 'applications', title: 'LLM applications & evaluation', href: '/journey/applications/chat',
    description: 'Move from prompts to programs with explicit outputs and evaluations. Framework examples are optional extensions of the core concepts.',
    items: [
      video('_ROckQHGHsU', 'essential', core('applications', 'chat', 'schemas', 'evals'),
        'Compare basic QA with typed outputs at 11:43 and optimization at 20:33. Keep a held-out test set while changing prompts; check current DSPy APIs before reproducing this older tutorial.',
        'Chat messages, structured outputs and basic evaluation.'),
      video('5Bym0ffALaU', 'essential', [...core('applications', 'chat', 'evals'), ...core('agents', 'workflows', 'tools', 'traces')],
        'Follow prompt design at 4:27, evaluation at 43:00 and tool calling at 58:00. Record what improves on a fixed test set before adding multi-agent behavior.',
        'Python, a working model interface and basic prompt evaluation.'),
      video('6pyYc8Upl-0', 'extension', core('applications', 'evals'),
        'Inspect the feedback loop and prompt-optimization example at 24:32. Explain how textual feedback differs from numerical gradients, then measure held-out regressions.',
        'Prompt evaluation and the distinction between training weights and editing prompts.'),
      video('sF3CNPbWA8o', 'extension', [],
        'Follow the decision-head design and choice-order invariance discussion. Define a baseline and test whether permuting answer choices changes the prediction.',
        'Transformers, supervised training and model evaluation. Model training needs a separate environment.'),
    ],
  },
  {
    id: 'retrieval', title: 'Retrieval & RAG', href: '/journey/rag/index',
    description: 'Connect chunking, embeddings and lexical search before adding retrieval to an agent. Evaluate retrieval independently from generation.',
    items: [
      video('OHh_SByRYmQ', 'essential', core('rag', 'index', 'semantic', 'hybrid', 'project'),
        'Trace chunking at 4:00, embeddings at 6:54, BM25 at 8:29 and rank fusion at 16:00. Draw the pipeline and test one retrieval change on the same questions.',
        'Embeddings, basic LLM prompting and the retrieval lessons.'),
    ],
  },
  {
    id: 'agents', title: 'Agents, tools & memory', href: '/journey/agents/workflows',
    description: 'Build one bounded loop before persistent memory, recursive calls or swarms. Read the code before running tools that can act on files or services.',
    items: [
      video('Lu1UWqVTbQg', 'essential', core('agents', 'workflows', 'tools', 'state', 'project'),
        'Trace the agent loop at 12:29, permissions at 31:44 and compaction at 36:50. Reproduce a read-only tool first and write down the stop conditions.',
        'Tool-call validation, a model interface and basic filesystem concepts.'),
      video('n4GPdsQnHqc', 'essential', [...core('agents', 'state', 'traces'), ...core('rag', 'semantic', 'retrieval-evals')],
        'Follow memory extraction at 12:11, the vector store at 21:17 and evaluation at 27:03. Test whether an update removes stale information without losing useful evidence.',
        'DSPy basics, embeddings and retrieval evaluation.'),
      video('qk2WqjDtAEM', 'extension', core('agents', 'state', 'mcp'),
        'Map inbox, worker and outbox, then inspect scheduling at 24:09 and approvals at 40:00. Separate durable state from model context before designing an always-on assistant.',
        'A working bounded agent loop, persistence and explicit tool permissions.'),
      video('nxaVvvrezbY', 'extension', core('agents', 'state', 'traces'),
        'Read a trajectory before implementing recursive calls. Track the context boundary, tool results and total budget across parent and child requests.',
        'Agent loops, traces and bounded execution. Optional runtime examples use Deno or Pyodide.'),
      video('49z6LWc3BXc', 'extension', core('agents', 'workflows', 'mcp', 'state', 'traces'),
        'Compare peer-to-peer and orchestrator designs at 7:47. Trace mailboxes at 31:19 and policies at 33:22; justify when extra agents improve a measured task.',
        'A reliable single-agent harness, tool permissions and evaluation.'),
    ],
  },
  {
    id: 'post-training', title: 'Fine-tuning & post-training', href: '/journey/fine-tuning/dataset',
    description: 'Understand datasets and supervised learning before preferences and reward optimization. Keep the four SLM chapters in their original sequence.',
    items: [
      video('bZcKYiwtw1I', 'essential', core('fine-tuning', 'dataset', 'sft', 'lora', 'project'),
        'Work through chat templates at 8:39, dataset creation at 12:35, sequence loss at 20:52 and LoRA at 31:38. Compare the adapter with an unchanged baseline.',
        'A PyTorch training loop, tokenization and next-token prediction. Check model access and memory before the optional run.'),
      video('Qpx6WD0qekQ', 'extension', core('fine-tuning', 'grpo'),
        'Use this conceptual prerequisite before GRPO if RL is new to you. Distinguish observations, actions, rewards, value estimates and policy gradients.',
        'Probability, neural networks and gradient descent.'),
      video('B8Ur62D3J3U', 'essential', [...core('fine-tuning', 'dataset'), ...core('transformers', 'pretraining')],
        'Identify the domain corpus and continued-pretraining objective for SmolLM. Explain why learning domain text is different from learning instruction-response behavior.',
        'Language-model loss, document-level data splits and Transformers basics.', 'SLM Training · Chapter 1: continued pretraining'),
      video('gvZIUEL6Ruc', 'essential', core('fine-tuning', 'sft'),
        'Follow the instruction-tuning stage. Inspect how training examples and response targets differ from the continued-pretraining corpus in Chapter 1.',
        'SLM Training Chapter 1, chat templates and supervised loss.', 'SLM Training · Chapter 2: supervised fine-tuning'),
      video('qQwg2nFtZ1Y', 'essential', core('fine-tuning', 'dpo'),
        'Compare a preferred and rejected answer to the same prompt. Track what the preference objective changes relative to the supervised model from Chapter 2.',
        'SLM Training Chapter 2 and the DPO lesson.', 'SLM Training · Chapter 3: preference optimization'),
      video('kxypcfrkUBI', 'essential', core('fine-tuning', 'grpo'),
        'Inspect the reward function at 8:00 and reward hacking at 31:23. Check both the reward score and actual answer quality during the training stages.',
        'The first three SLM chapters and introductory reinforcement learning.', 'SLM Training · Chapter 4: reinforcement learning'),
      video('yGkJj_4bjpE', 'extension', core('fine-tuning', 'grpo'),
        'Follow group advantages at 20:55, log probabilities at 26:25 and the loss at 36:01. Recompute one small reward group by hand before attempting training.',
        'The RL overview, policy gradients, sequence log probabilities and the GRPO lesson.'),
    ],
  },
  {
    id: 'inference', title: 'Inference & efficient architectures', href: '/inference/decoding/prefill-decode',
    description: 'Study the standard prefill/decode and cache models first. Use these architecture discussions to examine specific tradeoffs rather than assume universal speedups.',
    items: [
      video('4xAU2bHazUs', 'extension', [...core('production', 'inference'), ...inference('decoding', 'prefill-decode')],
        'Start with prefill versus decode at 1:54, then compare the causal encoder-decoder design at 10:14. State which computation moves or disappears relative to a standard GPT decoder.',
        'A causal decoder and the KV-cache lesson.'),
      video('Fg8urTOImpY', 'essential', inference('distributed', 'expert-routing'),
        'Compare dense and sparse experts, then inspect router collapse at 16:34 and capacity at 24:05. Explain why uneven token routing can leave devices waiting.',
        'Transformer MLPs, softmax and the distributed-inference introduction.'),
      video('4Djv3cWi5qE', 'extension', inference('cache', 'state-per-token'),
        'Review attention and KV cache at 2:45, then compare compressed sparse, sliding-window and heavily compressed attention. Record the changed attention assumptions before estimating memory.',
        'KV-cache sizing and full causal attention.'),
    ],
  },
  {
    id: 'vision', title: 'Computer vision projects', href: '/journey/deep-learning/cnn',
    description: 'Optional projects after the core CNN lesson. Detection, segmentation and video tracking go beyond the roadmap’s classification project.',
    items: [
      video('l4KitGnDXxo', 'extension', [...core('deep-learning', 'cnn'), ...core('applications', 'vision')],
        'Trace image patches through a vision transformer and compare the design with convolution. Annotate the tensor shape at each stage of the implementation.',
        'CNNs, self-attention and PyTorch.'),
      video('jSvLCk4nvYk', 'extension', [],
        'Follow the U-Net skip connections and compare pixel-level segmentation with classification. Check how Dice and focal loss respond to small foreground regions.',
        'Convolutions, training loops and paired image-mask datasets.'),
      video('pGVTWZnixPc', 'extension', [],
        'Trace YOLO’s backbone, neck and head, then feature pyramids and non-maximum suppression. Define a box-level evaluation before experimenting with augmentations.',
        'CNNs, bounding boxes and a PyTorch training loop.'),
      video('OhxJkqD1vuE', 'extension', [],
        'Separate the image encoder, prompt encoder and mask decoder. Explain how an interactive segmentation prompt differs from a class label.',
        'Image segmentation and attention.', 'Segment Anything · image model'),
      video('wMGb97EZkVU', 'extension', [],
        'Compare SAM 2 with the image-only model and identify the additional state needed across video frames. Evaluate mask consistency over time.',
        'The preceding Segment Anything introduction.', 'Segment Anything · video model'),
      video('sz30TDttIBA', 'extension', [],
        'Compare disparity, scale-and-shift-invariant loss and synthetic training data. Explain why relative depth need not recover metric distance.',
        'CNNs and regression losses.'),
      video('mPmdI-0ISx4', 'extension', core('applications', 'vision'),
        'Choose one project: meme search, PDF layout parsing, tennis tracking or a world model. Trace its inputs, targets and evaluation before adopting the architecture.',
        'CNNs, vision transformers and multimodal models. Later projects require substantially more setup.'),
    ],
  },
  {
    id: 'multimodal', title: 'Multimodal, audio & generative models', href: '/journey/applications/vision',
    description: 'Connect text to images first, then explore audio, diffusion and world models. These extensions are optional and have different compute requirements.',
    items: [
      video('-llkMpNH160', 'essential', core('applications', 'vision'),
        'Compare contrastive, masked and unified multimodal designs. Explain how the training objective determines which cross-modal tasks a system can perform.',
        'Embeddings, attention and image features.'),
      video('Oj27kALfvr0', 'extension', core('applications', 'vision'),
        'Trace the image encoder, Q-Former and text model. At 12:36 identify where cross-attention connects them and which parameters are trained.',
        'Vision transformers, cross-attention and LoRA.'),
      video('EzDsrEvdgNQ', 'extension', [],
        'Follow the autoencoder and VQ-VAE codebook before discussing image generation with token models. Separate continuous latents from discrete image tokens.',
        'Latent representations, embeddings and autoregressive models.'),
      video('ThG9EBbMhP8', 'extension', [],
        'Distinguish semantic and acoustic codes in residual vector quantization, then sketch how the speech backbone and audio decoder use them.',
        'Transformers, audio features and vector quantization.'),
      video('LZ5xljPCJfA', 'extension', [],
        'Trace audio preprocessing, the attention blocks and residual vector quantizers. Explain what CTC loss handles before attempting the speech-to-text build.',
        'PyTorch, tokenization, attention and audio preprocessing.'),
      video('w8YQcEd77_o', 'extension', [],
        'Track the forward-noising and reverse-denoising tasks, then add latent representations and text conditioning. Write down the training target at each stage.',
        'Probability, U-Nets, autoencoders and a training loop.'),
      video('KRTEOkYftUY', 'extension', [],
        'Identify what changes when image diffusion becomes video diffusion: temporal consistency, spatial-temporal operations and conditioning.',
        'The preceding image-diffusion introduction.'),
      video('dw0XFQ4SPc8', 'extension', [],
        'Compare latent diffusion, timestep conditioning, block-causal attention and world-model inputs. Separate the generation model from the controllable environment.',
        'Diffusion, transformers and latent image representations.'),
      video('ehx8ydbYFDE', 'extension', [],
        'Compare prediction in an embedding space with pixel reconstruction and contrastive learning. Identify which targets the I-JEPA training loop tries to match.',
        'Vision transformers and self-supervised learning.'),
      video('BE_kimatpnQ', 'extension', [],
        'Follow the relationship between NeRF, mip-NeRF and grid-based representations. Explain the aliasing problem before evaluating the proposed solution.',
        '3D coordinates, image formation and neural-network training.'),
    ],
  },
  {
    id: 'interpretability', title: 'Mechanistic interpretability', href: '/journey/transformers/decoder',
    description: 'Further study after neural networks and transformers. Use interventions and controlled comparisons to test an interpretation, not just a convincing visualization.',
    items: [
      video('ZCxQ_IhMHPY', 'extension', [],
        'Begin with MLP neurons and superposition. Compare sparsity, feature importance and privileged bases; reproduce a toy result before interpreting a language model.',
        'MLPs, ReLU, linear algebra and basic experimental design.'),
      video('Yo5xgnIWGyg', 'extension', [],
        'Compare the paper’s explanation of polysemanticity with sparse-autoencoder approaches. Include the pushback section at 50:46 when recording the claim and its limits.',
        'The superposition introduction and transformer MLPs.'),
      video('dOkKO4SoeRQ', 'extension', [],
        'Trace a difference-of-means direction through the residual stream. Compare behavior before and after an intervention, including the KL-divergence damage check at 34:26.',
        'Residual streams, PyTorch hooks and controlled evaluation.'),
      video('oOw834guRBc', 'extension', [],
        'Follow the experiment harness and network-repair examples. Record whether an edit improves the intended behavior while preserving unrelated capabilities.',
        'Model weights, mechanistic-interpretability basics and evaluation.'),
    ],
  },
  {
    id: 'rl-projects', title: 'Reinforcement learning projects', href: '/journey/fine-tuning/grpo',
    description: 'Further exploration beyond LLM post-training. These projects use environments, game engines and actor-critic methods; they are not required for the core course.',
    items: [
      video('zOXcNFM8dt4', 'extension', [],
        'For each project identify the observation, action, reward and source of experience. Compare game-playing objectives with language-model rewards.',
        'The reinforcement-learning overview in the post-training topic.'),
      video('l9geEcn-A6Q', 'extension', [],
        'Define the action and observation spaces before inspecting the results. Explain how the dodging reward could be exploited by an unintended strategy.',
        'RL basics and Unity ML-Agents.', 'RL Dodger · Devlog 1'),
      video('mIzbiO-7Jfc', 'extension', [],
        'Inspect how simulation time and scheduling affect experience collection. Separate a faster environment from an algorithm that needs fewer samples.',
        'The first RL Dodger episode and Unity/C#.', 'RL Dodger · Devlog 3'),
      video('6mP52zovozE', 'extension', [],
        'Compare reward simplicity, observations, demonstrations and time-scale-independent code. Choose one change and predict its effect before retraining.',
        'The RL Dodger environment and a baseline training run.', 'RL Dodger · Devlog 4'),
      video('gMe85hVwC1M', 'extension', [],
        'Trace how self-play changes the opponent distribution. Compare progress against fixed opponents as well as the agent’s latest competitor.',
        'The preceding RL Dodger episodes and competitive RL.', 'RL Dodger · Devlog 5'),
      video('Ji5VTbH7i08', 'extension', [],
        'Follow local observations, rewards and actor-critic training. At 16:40 explain what is centralized during training and what each agent can use at execution.',
        'Reinforcement learning, PPO and multi-agent environments.'),
    ],
  },
];

// Keep each video sequence intact. Place core code companions after the core
// videos, with optional guides and projects at the end of their topic.
export const creatorGroups: CreatorGroup[] = videoGroups.map(group => {
  const companions = avbCompanions.filter(item => item.group === group.id);
  const insertAt = group.items.reduce((last, item, index) => item.tier === 'essential' ? index + 1 : last, 0);
  return { ...group, items: [
    ...group.items.slice(0, insertAt),
    ...companions.filter(item => item.tier === 'essential'),
    ...group.items.slice(insertAt),
    ...companions.filter(item => item.tier === 'extension'),
  ] };
});

export const creatorResources = creatorGroups.flatMap(group => group.items);

export function resourcesForLesson(path: string) {
  return creatorResources.filter(item => item.lessons.includes(path));
}
