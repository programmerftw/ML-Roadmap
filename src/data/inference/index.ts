import { foundations } from './foundations.ts';
import { runtime } from './runtime.ts';
import { engines } from './engines.ts';
import { operations } from './operations.ts';
import type { InferencePhase } from './types';

export const track = [...foundations, ...runtime, ...engines, ...operations];
export const pathFor = (phase: InferencePhase, id = phase.lessons[0].id) => `/inference/${phase.id}/${id}`;
export const trackUnits = track.flatMap(phase => [
  ...phase.lessons.map(lesson => ({
    phase, lesson, title: lesson.title, path: pathFor(phase, lesson.id),
  })),
  { phase, lesson: null, title: phase.lab.title, path: pathFor(phase, 'lab') },
]);

export const trackSources = track.flatMap(phase => phase.sources.map(source => ({
  ...source, phase, key: `inference-${phase.id}`,
})));

export const topics = [
  'Tokenization, embeddings, attention, encoders, decoders, positional encoding, RoPE, KV cache',
  'Causal attention, prefill vs decode, greedy search, beam search, top-k, top-p, nucleus sampling, speculative decoding',
  'CUDA kernels, GPU architecture, HBM, SRAM, shared memory, registers, tensor cores, memory bandwidth',
  'Eager execution, synchronization, PyTorch Profiler, dispatch, memory allocation, execution graphs, torch.compile',
  'FP16, BF16, INT8, INT4, quantization, GPTQ, AWQ, GGUF, KV cache quantization',
  'API servers, OpenAI-compatible APIs, FastAPI, request lifecycle, queueing, token streaming',
  'vLLM, TensorRT-LLM, SGLang, Hugging Face TGI, LMDeploy, llama.cpp, Ollama, ONNX Runtime GenAI',
  'Static, dynamic and continuous batching, scheduling policies, PagedAttention, memory fragmentation',
  'Prefix caching, LMCache, eviction, offloading to CPU and SSD, disaggregated prefill',
  'TTFT, TPOT, tokens per second, latency, P95, P99, throughput, GPU utilization, concurrency, goodput',
  'Multi-GPU, multi-node, data, tensor, pipeline, expert and model parallelism, NCCL, distributed KV cache',
  'Autoscaling, load balancing, health checks, Prometheus, Grafana, observability, fault tolerance, tracing, alerts, cost',
];

export function nextStep(done: string[], last: string) {
  const start = trackUnits.findIndex(unit => unit.path === last);
  const incomplete = trackUnits.filter(unit => !done.includes(unit.path));
  return incomplete.find(unit => trackUnits.indexOf(unit) >= start) ?? incomplete[0];
}
