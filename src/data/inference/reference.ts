export const engineGuide = [
  ['vLLM', 'Paged KV blocks and continuous batching', 'Start here for a shared generation API. Test throughput under mixed request lengths.', 'https://docs.vllm.ai/'],
  ['TensorRT-LLM', 'NVIDIA-optimized kernels, quantization and in-flight batching', 'Profile a known NVIDIA deployment where hardware-specific tuning can justify extra setup.', 'https://github.com/NVIDIA/TensorRT-LLM'],
  ['SGLang', 'RadixAttention for prefix reuse and constrained generation', 'Compare on repeated prompts, branches or schema-constrained workloads.', 'https://docs.sglang.ai/'],
  ['Hugging Face TGI', 'Router and model shards with continuous batching', 'Maintain or migrate an existing endpoint. The project is in maintenance mode.', 'https://huggingface.co/docs/text-generation-inference/index'],
  ['LMDeploy', 'TurboMind or PyTorch backends with persistent batching', 'Test cache quantization and model support for a tightly constrained fleet.', 'https://lmdeploy.readthedocs.io/en/latest/'],
  ['llama.cpp', 'GGUF models, CPU kernels and optional layer offload', 'Control the local memory split, including on Apple silicon.', 'https://github.com/ggml-org/llama.cpp'],
  ['Ollama', 'Local model manager and API over inference runners', 'Rapidly switch models for desktop tools. Measure cold loads as well as warm requests.', 'https://docs.ollama.com/'],
  ['ONNX Runtime GenAI', 'Generation loop over ONNX execution providers', 'Embed generation in a native app and check operator placement on each target.', 'https://onnxruntime.ai/docs/genai/'],
];

export const metricsGuide = [
  ['TTFT', 'Time to first token: first content arrival − request start', 'Captures waiting, prefill and delivery. Ignore empty events.'],
  ['TPOT', 'Time per output token: (last token time − first token time) / (output tokens − 1)', 'Measures steady streaming pace. Undefined for fewer than two tokens.'],
  ['Throughput', 'Completed requests / elapsed wall seconds', 'Measures service capacity at a specified input and output length mix.'],
  ['Latency', 'Time from submission until the response finishes', 'The total time a non-streaming caller waits, including queueing.'],
  ['Tokens/sec', 'Total generated tokens / elapsed wall seconds', 'Aggregate output rate. Distinguish this from one user’s rate or prompt processing.'],
  ['GPU utilization', 'Fraction of a sample window with one or more kernels running', 'High activity does not imply full compute throughput. Check bandwidth and stalls.'],
  ['Memory utilization', 'In nvidia-smi: fraction of the interval spent reading or writing device memory', 'For capacity, use bytes occupied / total bytes instead. Neither measure is achieved bandwidth.'],
  ['Concurrency', 'Requests simultaneously outstanding at a chosen boundary', 'Specify if this includes waiting clients. It can exceed active batch size.'],
  ['P95 / P99', 'Latency at or below which 95% / 99% of samples fall', 'Shows tail behavior. Report sample size, errors and percentiles separately for each metric.'],
];

// Each prompt links back to the lesson that explains the mechanism.
export const questions = [
  ['Why does the KV cache grow so quickly?', 'transformers/kv-cache'],
  ['When is prefill compute-bound?', 'decoding/prefill-decode'],
  ['Why is decode often limited by memory bandwidth?', 'gpu/roofline-bound'],
  ['How does PagedAttention find a token in memory?', 'scheduling/block-translation'],
  ['What changes inside a continuous batch each step?', 'scheduling/batch-boundaries'],
  ['When should I use FP16 versus BF16?', 'compression/floating-point-range'],
  ['When is quantization actually beneficial?', 'compression/weight-vs-cache'],
  ['How can speculative decoding reduce latency?', 'decoding/speculative-verification'],
  ['How do inference engines schedule requests?', 'scheduling/wait-queue'],
  ['What determines GPU utilization during inference?', 'metrics/device-signals'],
];

export const milestones = [
  { title: 'Foundations', items: [
    'Trace one prompt through a transformer', 'Generate tokens autoregressively', 'Explain which tensors the KV cache stores', 'Sketch the GPU memory hierarchy',
  ] },
  { title: 'Optimization', items: [
    'Explain a CUDA kernel launch', 'Choose a quantization scheme', 'Compare batching strategies', 'Explain a scheduling policy', 'Estimate prefix reuse and cache costs',
  ] },
  { title: 'Inference', items: [
    'Run an LLM with vLLM', 'Benchmark inference on a fixed workload', 'Compare two inference engines', 'Experiment with batch size', 'Measure quality after quantization',
  ] },
  { title: 'Distributed', items: [
    'Run multi-GPU inference', 'Explain tensor parallelism', 'Measure NCCL communication', 'Choose a strategy for distributed inference',
  ] },
  { title: 'Production', items: [
    'Deploy an inference server', 'Add monitoring', 'Build Grafana dashboards', 'Configure autoscaling', 'Perform a controlled load test', 'Optimize cost at a fixed latency target',
  ] },
  { title: 'Production checklist', items: [
    'Monitor service health', 'Collect request metrics', 'Inspect structured logs', 'Follow a distributed trace', 'Test scale-up and scale-down', 'Rehearse failure handling', 'Verify rate limiting', 'Track cost per useful response', 'Monitor GPU utilization',
  ] },
  { title: 'Final assessment', items: [
    'Explain how an LLM generates a token', 'Distinguish prefill from decode', 'Calculate KV cache size', 'Explain what a GPU does during inference', 'Trace CUDA kernel execution', 'Quantize an LLM', 'Run models using modern inference engines', 'Benchmark inference performance', 'Locate the limiting resource', 'Tune batching and KV cache usage', 'Run inference across multiple GPUs', 'Deploy a production LLM service', 'Monitor and optimize its performance and cost',
  ] },
];
