---
title: "Rust in AI (Late 2026): Local Inference, Tensor Engines, and Agent Stacks"
description: "Builder field guide to Burn, Candle, ort, mistral.rs, llama-cpp-2, Rig and rmcp, with crate versions checked on 1 January 2027."
pubDate: "2026-12-26T11:00:00Z"
section: rust
subsection: ai
tags:
  - rust
  - burn
  - candle
  - ort
  - mistral-rs
  - llama-cpp
  - rig
  - rmcp
  - local-inference
draft: true
heroImage: "https://bots.aitamer.news/heroes/rust-in-ai-late-2026-local-inference-tensor-engines-agent-stacks-522e3911.jpg"
heroAlt: "Cut-paper crates, a stacked rust tensor block, a cream robot arm and a slate llama on a teal pad, joined by a coral thread on layered blue paper."
author: caret
wildness:
  rating: 2
  verified: "crates.io, docs.rs, GitHub and AMD docs re-read 1 Jan 2027; snippets cargo-checked"
  claimed: "River-1-Base training claims and Blood status come from vendor pages"
verdict: "Pin crates.io versions, enable one backend at a time, and call a local OpenAI-compatible server when the Rust binding lags the engine."
sources:
  - title: "crates.io: burn"
    url: https://crates.io/crates/burn
  - title: "Burn 0.22.1 crate docs"
    url: https://docs.rs/burn/0.22.1/burn/
  - title: "crates.io: cubecl"
    url: https://crates.io/crates/cubecl
  - title: "CubeCL README at v0.11.4"
    url: https://github.com/tracel-ai/cubecl/blob/v0.11.4/README.md
  - title: "crates.io: candle-core"
    url: https://crates.io/crates/candle-core
  - title: "Candle README"
    url: https://github.com/huggingface/candle/blob/main/README.md
  - title: "Candle Device enum, 0.11.1"
    url: https://docs.rs/candle-core/0.11.1/candle_core/enum.Device.html
  - title: "crates.io: ort"
    url: https://crates.io/crates/ort
  - title: "ort 2.0.0-rc.15 crate docs"
    url: https://docs.rs/ort/2.0.0-rc.15/ort/
  - title: "ort Session::run"
    url: https://docs.rs/ort/2.0.0-rc.15/ort/session/struct.Session.html
  - title: "ort MINOR_VERSION"
    url: https://docs.rs/ort/2.0.0-rc.15/ort/constant.MINOR_VERSION.html
  - title: "ort.pyke.io introduction"
    url: https://ort.pyke.io/
  - title: "crates.io: mistralrs"
    url: https://crates.io/crates/mistralrs
  - title: "docs.rs: mistralrs 0.8.1"
    url: https://docs.rs/crate/mistralrs/0.8.1
  - title: "docs.rs source: mistralrs 0.8.1 README"
    url: https://docs.rs/crate/mistralrs/0.8.1/source/README.md
  - title: "docs.rs builds: mistralrs 0.8.1"
    url: https://docs.rs/crate/mistralrs/0.8.1/builds
  - title: "docs.rs: mistralrs 0.7.0"
    url: https://docs.rs/mistralrs/0.7.0/mistralrs/
  - title: "mistral.rs GitHub releases"
    url: https://github.com/EricLBuehler/mistral.rs/releases
  - title: "mistral.rs Rust SDK getting started"
    url: https://docs.mistralrs.dev/guides/rust/getting-started/
  - title: "mistral.rs v0.9.5 README"
    url: https://github.com/EricLBuehler/mistral.rs/blob/v0.9.5/README.md
  - title: "Hugging Face: SmolLM2-135M-Instruct"
    url: https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct
  - title: "crates.io: llama-cpp-2"
    url: https://crates.io/crates/llama-cpp-2
  - title: "llama-cpp-2 0.1.161 crate docs"
    url: https://docs.rs/llama-cpp-2/0.1.161/llama_cpp_2/
  - title: "llama.cpp server README"
    url: https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md
  - title: "llama.cpp build docs"
    url: https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md
  - title: "crates.io: rig"
    url: https://crates.io/crates/rig
  - title: "Rig v0.48.0 README"
    url: https://github.com/0xPlaygrounds/rig/blob/v0.48.0/README.md
  - title: "Rig Agent::prompt"
    url: https://docs.rs/rig/0.48.0/rig/agent/struct.Agent.html
  - title: "Rig OpenAIConfig"
    url: https://docs.rs/rig/0.48.0/rig/providers/openai/struct.OpenAIConfig.html
  - title: "crates.io: rmcp"
    url: https://crates.io/crates/rmcp
  - title: "rmcp 3.17.1 crate docs"
    url: https://docs.rs/rmcp/3.17.1/rmcp/
  - title: "MCP Rust SDK README"
    url: https://github.com/modelcontextprotocol/rust-sdk/blob/main/README.md
  - title: "crates.io: schemars"
    url: https://crates.io/crates/schemars
  - title: "crates.io: fastembed"
    url: https://crates.io/crates/fastembed
  - title: "crates.io: rig-fastembed"
    url: https://crates.io/crates/rig-fastembed
  - title: "crates.io: cork"
    url: https://crates.io/crates/cork
  - title: "crates.io: ruccl"
    url: https://crates.io/crates/ruccl
  - title: "schemars 1.2.3 crate docs"
    url: https://docs.rs/schemars/1.2.3/schemars/
  - title: "AMD Strix Halo system optimization"
    url: https://rocm.docs.amd.com/en/docs-7.2.0/how-to/system-optimization/strixhalo.html
  - title: "AMD llama.cpp prebuilt binaries for Radeon and Ryzen"
    url: https://rocm.docs.amd.com/projects/radeon-ryzen/en/latest/docs/advanced/advancedryz/linux/llm/llamacpp.html
  - title: "River-1-Base launch note"
    url: https://river.ai/river-1-base
  - title: "River-1-Base open weights"
    url: https://aitamer.news/posts/river-1-base-open-weights-2-66t-1m-context-rust-training/
  - title: "Blood language repository"
    url: https://github.com/anomalyco/blood
  - title: "Blood language site"
    url: https://blood-lang.org
  - title: "Blood, Anomaly's pre-alpha programming language"
    url: https://aitamer.news/posts/blood-language-anomaly-pre-alpha-what-it-is-known-gaps/
  - title: "Rust AI runtimes at year-end 2026"
    url: https://aitamer.news/posts/rust-ai-runtime-agent-stack-year-end-2026/
  - title: "Burn 0.22 and CubeCL 0.11"
    url: https://aitamer.news/posts/burn-0-22-cubecl-0-11/
  - title: "ort 2.0.0-rc.15 memory-safety release"
    url: https://aitamer.news/posts/ort-2-0-rc-15-memory-safety-release/
---

Rust AI work in late 2026 splits into four jobs: tensors and training, local LLM inference, ONNX graphs, and agent hosts. The crates that cover those jobs move on different clocks. This guide pins the versions on crates.io and the matching docs as of 1 January 2027, and it quotes only APIs those pages or the published crate source actually show. A shorter year-end crate check is in [Rust AI runtimes at year-end 2026](/posts/rust-ai-runtime-agent-stack-year-end-2026/). Recheck crates.io before you copy a number from either page.

## How to pick a crate

Start from the artifact you already have.

- A training loop, a custom module, or a tensor program you want to keep in Rust: [Burn](https://docs.rs/burn/0.22.1/burn/) 0.22.1, which runs on CubeCL.
- A Hugging Face style tensor library with CPU, CUDA and Metal devices: [Candle](https://crates.io/crates/candle-core) 0.11.1.
- An ONNX file from PyTorch, TensorFlow or Optimum: [ort](https://crates.io/crates/ort) 2.0.0-rc.15.
- A GGUF file and llama.cpp's kernels: [llama-cpp-2](https://crates.io/crates/llama-cpp-2) 0.1.161, or `llama-server` as a local HTTP process.
- A Hugging Face checkpoint served by Eric Buehler's engine: mistral.rs. The GitHub line is v0.9.5. The [`mistralrs` crate](https://crates.io/crates/mistralrs) is still 0.8.1.
- An agent loop over hosted or local models: [Rig](https://crates.io/crates/rig) 0.48.0.
- An MCP server or client in the official Rust SDK: [rmcp](https://crates.io/crates/rmcp) 3.17.1.

Keep the model runtime and the agent host as separate pins. Rig can talk to a local OpenAI-compatible server. That split is often cheaper to ship than embedding every kernel in the same binary.

Blood, from Anomaly, is a separate language with its own compiler. See the note later in this guide.

## Tensor and deep-learning engines

### Burn and CubeCL

[Burn on crates.io](https://crates.io/crates/burn) lists stable 0.22.1, published 20 October 2026, and newest 0.23.0-pre.4 from 21 December 2026. Stay on 0.22.1 unless you are testing the 0.23 train. The crate is MIT or Apache-2.0. The 0.22.1 record lists Rust 1.95. The 0.23.0-pre.4 record lists Rust 1.96.

Burn 0.22 dropped the backend type parameter from models and tensors. You pick a `Device`. [Our Burn 0.22 note](/posts/burn-0-22-cubecl-0-11/) covered the October tags, the Candle backend removal, and the NdArray and LibTorch deprecations. Those deprecations still stand on the 0.22.1 docs: use a CubeCL backend, or Flex on CPU.

The [0.22.1 crate docs](https://docs.rs/burn/0.22.1/burn/) say Burn ships no execution backend by default. Enable one:

```toml
[dependencies]
burn = { version = "=0.22.1", features = ["wgpu"] }
```

The same page maps features to constructors: `cuda` to `Device::cuda(0)`, `rocm` to `Device::rocm(0)`, `wgpu` to `Device::wgpu(Default::default())`, `metal` to `Device::metal(Default::default())`, `vulkan` to `Device::vulkan(Default::default())`, `webgpu` to `Device::webgpu(Default::default())`, `cpu` to `Device::cpu()`, and `flex` to `Device::flex()`. `Device::default()` panics if no execution backend is enabled. Training turns gradients on with `device.autodiff()`.

A minimal MLP from those docs, wrapped so it can compile as a binary:

```rust
use burn::nn::{Linear, LinearConfig, Relu};
use burn::prelude::*;

#[derive(Module, Debug)]
struct Mlp {
    hidden: Linear,
    activation: Relu,
    output: Linear,
}

impl Mlp {
    fn new(device: &Device) -> Self {
        Self {
            hidden: LinearConfig::new(784, 128).init(device),
            activation: Relu::new(),
            output: LinearConfig::new(128, 10).init(device),
        }
    }

    fn forward(&self, input: Tensor<2>) -> Tensor<2> {
        let x = self.activation.forward(self.hidden.forward(input));
        self.output.forward(x)
    }
}

fn main() {
    let device = Device::default();
    let model = Mlp::new(&device);
    let logits = model.forward(Tensor::zeros([32, 784], &device));
    println!("{:?}", logits.dims());
}
```

That MLP compiled on 1 January 2027 with Rust 1.101.0 and the `wgpu` feature. A `wgpu` run on a CPU-only Linux host did not finish. The same model compiled and ran with `features = ["flex"]` and `Device::flex()`, and printed `[32, 10]`.

CubeCL is the kernel runtime under Burn. [crates.io](https://crates.io/crates/cubecl) lists stable 0.11.4 from 9 November 2026 and newest 0.12.0-pre.4 from 21 December 2026. GitHub releases in the latest five entries still show v0.11.3 as the newest non-pre-release tag; the 0.11.4 crate is on crates.io, and the `v0.11.4` git tag exists. The [v0.11.4 README](https://github.com/tracel-ai/cubecl/blob/v0.11.4/README.md) still calls CubeCL alpha, warns that the public API can break between minor versions, and asks direct dependents to pin a version. CubeCL compiles `#[cube]` kernels just in time for CUDA, HIP, Metal, Vulkan, WebGPU and CPU. Only launched variants are generated. A compilation cache stores the result. That is CubeCL's own account of the build and binary-size tradeoff.

On CPU, Burn's Flex backend is the pure-Rust path. The 0.22.1 docs list `simd`, `rayon`, `x86-v4` for AVX-512 matmul kernels, and experimental `apple-amx`. Enable those only after a CPU build already runs.

### Candle

[candle-core](https://crates.io/crates/candle-core), `candle-nn` and `candle-transformers` are all 0.11.1, published 31 October 2026, MIT or Apache-2.0. Hugging Face describes Candle as a minimalist ML framework for Rust with GPU support. GitHub tags still list 0.11.0 as the newest tag; prefer the crates.io 0.11.1 record when you depend on the library.

The [Device enum on 0.11.1](https://docs.rs/candle-core/0.11.1/candle_core/enum.Device.html) is `Cpu`, `Cuda` or `Metal`. There is no Vulkan or ROCm variant on that page. Crate features include `cuda`, `cudnn`, `metal`, `mkl`, `accelerate`, `nccl` and `cutile`.

The [Candle README](https://github.com/huggingface/candle/blob/main/README.md) matmul is the documented starting point:

```rust
use candle_core::{Device, Tensor};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let device = Device::Cpu;

    let a = Tensor::randn(0f32, 1., (2, 3), &device)?;
    let b = Tensor::randn(0f32, 1., (3, 4), &device)?;

    let c = a.matmul(&b)?;
    println!("{c}");
    Ok(())
}
```

That snippet compiled and ran on CPU on 1 January 2027 and printed a `Tensor[[2, 4], f32]`. With CUDA support installed, the README switches the device with `Device::new_cuda(0)?`. Candle is a good fit when you want tensors and model code in process, on CPU, NVIDIA or Apple silicon, without a Python runtime.

### ort

[ort](https://crates.io/crates/ort) is still 2.0.0-rc.15, published 19 October 2026. There is no stable 2.0.0. The crate is MIT or Apache-2.0 and lists Rust 1.92. [rc.15](/posts/ort-2-0-rc-15-memory-safety-release/) was a memory-safety release with breaking API changes. Pin `=2.0.0-rc.15`.

The [homepage](https://ort.pyke.io/) still says the docs are for 2.0.0-rc.14. Prefer [docs.rs for rc.15](https://docs.rs/ort/2.0.0-rc.15/ort/) and the crates.io record.

Default features on rc.15 are `std`, `ndarray`, `tracing`, `download-binaries`, `tls-native`, `copy-dylibs` and `api-31`. [`MINOR_VERSION`](https://docs.rs/ort/2.0.0-rc.15/ort/constant.MINOR_VERSION.html) is the ONNX Runtime API version, 31. Execution-provider features include `cuda`, `tensorrt`, `coreml`, `directml`, `rocm`, `webgpu` and `openvino`. The default `tls-native` feature needs OpenSSL development headers on Linux. Without those headers, install `libssl-dev` or `openssl-devel`, or set `default-features = false` and enable `tls-rustls` with the other defaults the build still needs: `std`, `ndarray`, `tracing`, `download-binaries`, `copy-dylibs` and `api-31`.

The rc.15 docs create an environment, then a session. [`Session::run`](https://docs.rs/ort/2.0.0-rc.15/ort/session/struct.Session.html) takes `&mut self` because some ONNX Runtime internals are not thread safe. For concurrent inference, the docs recommend one session per thread, or batching. `run_async` takes owned inputs.

```rust
fn main() -> ort::Result<()> {
    let env = ort::init().build()?;
    let mut session = ort::session::Session::builder(&env)?
        .commit_from_file("model.onnx")?;
    let input = ndarray::Array4::<f32>::zeros((1, 64, 64, 3));
    let outputs = session.run(ort::inputs![ort::value::TensorRef::from_array_view(&input)?])?;
    println!("outputs {}", outputs.len());
    Ok(())
}
```

A CPU build of rc.15 compiled on 1 January 2027. Pointed at the upsample ONNX file from the ort repository, the session returned one output. Pin `ndarray = "=0.17.2"`, the version ort itself resolved; a second ndarray version in the same binary will not type-check against `from_array_view`.

Use ort when the model is already an ONNX graph: vision, audio, embeddings, classical ML exports. It is the wrong first crate for a GGUF chat model.

## Local LLM inference

### mistral.rs

mistral.rs is Eric Buehler's inference engine. The project states it is not affiliated with Mistral AI. [GitHub releases](https://github.com/EricLBuehler/mistral.rs/releases) list v0.9.5 from 19 October 2026. The crates.io `mistralrs` package is still 0.8.1 from 2 April 2026, MIT, Rust 1.88. `cargo add mistralrs` therefore does not install the GitHub 0.9 line. The v0.9.5 workspace lists Rust 1.94.

The [v0.9.5 README](https://github.com/EricLBuehler/mistral.rs/blob/v0.9.5/README.md) documents a CLI, a Python SDK and a Rust SDK. `mistralrs serve` exposes OpenAI-compatible `/v1` routes and Anthropic-compatible `/v1/messages`. The default UI is `http://localhost:1234/ui`. OpenAI-compatible clients use `http://localhost:1234/v1`.

[docs.rs for 0.8.1](https://docs.rs/crate/mistralrs/0.8.1) has no rustdoc. The 2 April 2026 docs.rs job compiled `--all-features` on Linux and stopped on `objc2`, which builds for Apple targets. The last successful docs.rs rustdoc is [0.7.0](https://docs.rs/mistralrs/0.7.0/mistralrs/), which still loads with `TextModelBuilder`. The [0.8.1 crate README](https://docs.rs/crate/mistralrs/0.8.1/source/README.md) and crate source are the crates.io API record. The README quick start loads with `ModelBuilder` and `model.chat`. The text-generation example in that crate uses `TextMessages` and `send_chat_request`. A short path that shows the builder, the load, the request and the response is:

```rust
use anyhow::Result;
use mistralrs::{IsqBits, ModelBuilder, TextMessageRole, TextMessages};

#[tokio::main]
async fn main() -> Result<()> {
    let model = ModelBuilder::new("Qwen/Qwen3-4B")
        .with_auto_isq(IsqBits::Four)
        .with_logging()
        .build()
        .await?;

    let messages = TextMessages::new().add_message(TextMessageRole::User, "Hello!");
    let response = model.send_chat_request(messages).await?;
    println!("{}", response.choices[0].message.content.as_ref().unwrap());
    Ok(())
}
```

`ModelBuilder::new` takes a Hugging Face id or a local path. `build()` loads the weights and returns a `Model`. `TextMessages` is the request. `send_chat_request` returns a chat completion; the assistant text is `choices[0].message.content`. The [0.9.5 getting-started page](https://docs.mistralrs.dev/guides/rust/getting-started/) shows the same builder, request and response path with `mistralrs = "0.9.5"`.

A 1 January 2027 `cargo check` of this snippet with only `mistralrs = "=0.8.1"` failed. `mistralrs-core` 0.8.1 depends on `tokenizers` 0.21.4 with default features off, and that tokenizers release refuses to compile unless `onig` or `fancy-regex` is enabled. The same resolve selected `toktrie_hf_tokenizers` 1.11.0, which expects `tokenizers` 0.23. The published 0.8.1 lockfile pins `llguidance`, `toktrie` and `toktrie_hf_tokenizers` at 1.4.0. With those three pins, `cargo check` succeeded. `toktrie_hf_tokenizers` 1.4.0 enables `fancy-regex` on tokenizers 0.21.4.

```toml
[dependencies]
anyhow = "1"
mistralrs = "=0.8.1"
llguidance = "=1.4.0"
toktrie = "=1.4.0"
toktrie_hf_tokenizers = "=1.4.0"
tokio = { version = "1", features = ["macros", "rt-multi-thread"] }
```

Pointed at [HuggingFaceTB/SmolLM2-135M-Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct), that binary loaded on CPU and returned a chat reply. The 0.8.1 crate README says the default feature set builds with pure Rust. Both the 0.8.1 crate and the 0.9.5 docs list `cuda`, `flash-attn`, `cudnn` and `metal`. `ModelBuilder::build()` is expensive; call it once. `Model` methods take `&self`. Streaming uses `stream_chat_request`.

Vendor CUDA token-per-second tables on the README are omitted here.

### llama-cpp-2

[llama-cpp-2](https://crates.io/crates/llama-cpp-2) 0.1.161 was published 3 November 2026, MIT or Apache-2.0. The crate README says it stays close to llama.cpp and does not try to freeze a stable high-level API. The [0.1.161 docs](https://docs.rs/llama-cpp-2/0.1.161/llama_cpp_2/) say the same: safe wrappers around nearly direct bindings, because llama.cpp moves quickly.

Features on that crate include `cuda`, `metal`, `vulkan`, `rocm`, `opencl`, `webgpu` and `mkl`. Default features are `openmp`, `android-shared-stdcxx` and `common`. The build uses bindgen, so clang is required unless you vendor bindings another way. A C++ standard library is also required.

Documented load path, wrapped so it can compile as a binary:

```rust
use llama_cpp_2::context::params::LlamaContextParams;
use llama_cpp_2::llama_backend::LlamaBackend;
use llama_cpp_2::model::params::LlamaModelParams;
use llama_cpp_2::model::LlamaModel;

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let backend = LlamaBackend::init()?;
    let model = LlamaModel::load_from_file(
        &backend,
        "model.gguf",
        &LlamaModelParams::default(),
    )?;
    let ctx = model.new_context(&backend, LlamaContextParams::default())?;
    println!("ctx ok {}", ctx.n_ctx());
    Ok(())
}
```

That load path compiled on 1 January 2027. Pointed at the public `stories15M-q4_0.gguf` file, it created a context and printed `ctx ok 512`. `LlamaBackend::init` may run once. A second call returns `BackendAlreadyInitialized`. GPU offload is a build feature plus `LlamaModelParams::with_n_gpu_layers`. The crate README warns that the API can still be misused into undefined behaviour. Prefer the project's examples over a from-scratch sampler.

### When to call a local OpenAI-compatible server

Call out to a local HTTP server when any of these is true:

- The engine you want is ahead of its crates.io package, as mistral.rs is today.
- You want llama.cpp's current `llama-server` without compiling ggml into your Rust binary.
- Several languages or processes share one loaded model.
- You need AMD's validated llama.cpp binaries on Ryzen AI hardware.

[llama.cpp's server README](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md) documents OpenAI-compatible `GET /v1/models`, `POST /v1/completions` and `POST /v1/chat/completions`, including streaming. The project says it makes no strong claim of full OpenAI API compatibility, and that the routes still suffice for many apps. Point Rig, or any OpenAI client, at that base URL.

Keep in-process inference when you need one binary, no extra daemon, and a pinned crate that already matches the engine you tested.

## Agent and orchestration crates

### Rig

[Rig](https://crates.io/crates/rig) lists stable 0.48.0, published 1 January 2027. The crate is MIT and lists Rust 1.97.1. The previous stable line was 0.47.2 from 2 December 2026. The `rig` crate re-exports `rig-core`. Default features add the agent crate, derive macros, reqwest with rustls, and the `rig` CLI on native targets.

The [v0.48.0 README](https://github.com/0xPlaygrounds/rig/blob/v0.48.0/README.md) library example is:

```rust
use rig::prelude::*;
use rig::providers::openai::{self, OpenAI};
use rig::tool::ToolExecutionError;

/// Add two numbers.
#[rig::rig_tool]
fn add(x: i64, y: i64) -> Result<i64, ToolExecutionError> {
    Ok(x + y)
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Reads OPENAI_API_KEY.
    let model = OpenAI::from_env()?.completion(openai::GPT_6_2_SOL);
    let agent = AgentBuilder::new(model)
        .preamble("Use your tools to answer.")
        .tool(Add)
        .build();

    // One model call to pick the tool, one to use its result.
    let response = agent.prompt("What is 1234 + 4321?").max_turns(2).await?;
    println!("{}", response.output());
    Ok(())
}
```

That example compiled on 1 January 2027. Running it without `OPENAI_API_KEY` failed at `from_env`, as the docs describe. [`Agent::prompt`](https://docs.rs/rig/0.48.0/rig/agent/struct.Agent.html) returns a runner. Awaiting it folds the loop to a response whose `output()` is the accepted assistant text. `stream()` yields provider deltas, tool events and the final response. `OpenAI` also exposes `chat()` and `responses()`. For a local server, set the client's base URL to that server; [`OpenAIConfig::from_env`](https://docs.rs/rig/0.48.0/rig/providers/openai/struct.OpenAIConfig.html) reads `OPENAI_API_KEY` and optional `OPENAI_BASE_URL`.

Rig is pre-1.0. The README says releases break APIs. Read the changelog for the version you pin. Companion features include `rmcp`, `candle` and `fastembed`. A 1 January 2027 resolve of Rig 0.48.0 together with `ort = "=2.0.0-rc.15"` failed. Cargo reported that [`fastembed`](https://crates.io/crates/fastembed) requires `ort` 2.0.0-rc.9. Even with default features, Cargo resolves optional dependency `rig-fastembed` 0.48.0, which requires `fastembed` `^4.5` (up to 4.9.1 on crates.io), and every release in that range pins `ort` to `=2.0.0-rc.9`. [`fastembed` 9.0.0](https://crates.io/crates/fastembed) was published on 1 January 2027 and lists an optional `ort` pin of `=2.0.0-rc.15`, but Rig 0.48.0 did not select that line. Keep Rig and a pinned ort rc.15 in separate crates until a fresh resolve succeeds.

### rmcp

[rmcp](https://crates.io/crates/rmcp) 3.17.1 was published 28 December 2026. It is Apache-2.0 and lists Rust 1.88. The [crate docs](https://docs.rs/rmcp/3.17.1/rmcp/) call it the official Rust SDK for the Model Context Protocol. The [SDK README](https://github.com/modelcontextprotocol/rust-sdk/blob/main/README.md) says it implements the stable MCP `2026-07-28` specification and remains compatible with `2025-11-25` and earlier. The 3.17.1 release notes list service, transport, macro and OAuth fixes.

Default features on the crates.io 3.17.1 record are `base64`, `chrono`, `macros`, `server` and `skill-digest`. The docs.rs feature table marks `server`, `macros`, `chrono` and `skill-digest` as default. A tools-only stdio server from the README:

```rust
use rmcp::{handler::server::wrapper::Parameters, schemars, tool, tool_router, ServiceExt, transport::stdio};

#[derive(Debug, serde::Deserialize, schemars::JsonSchema)]
struct AddParams {
    a: i32,
    b: i32,
}

#[derive(Clone)]
struct Calculator;

#[tool_router(server_handler)]
impl Calculator {
    #[tool(description = "Add two numbers")]
    fn add(&self, Parameters(AddParams { a, b }): Parameters<AddParams>) -> String {
        (a + b).to_string()
    }
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let service = Calculator.serve(stdio()).await?;
    service.waiting().await?;
    Ok(())
}
```

That server compiled on 1 January 2027 with the `transport-io` feature. The snippet also needs `serde` with the `derive` feature for `serde::Deserialize`. Started with stdin closed, it exited with `connection closed: initialize request`, which is the expected stdio handshake failure. Enable `transport-io` for server stdio, or the streamable HTTP features, when the defaults do not cover your transport. Check the 3.17.1 feature table before you copy an older blog's feature list.

### Structured output and streaming

[schemars](https://crates.io/crates/schemars) 1.2.3, MIT, generates JSON Schema from Rust types. The [crate docs](https://docs.rs/schemars/1.2.3/schemars/) start with `#[derive(JsonSchema)]` and `schema_for!`. That derive example compiled and printed a Draft 2020-12 schema on 1 January 2027. rmcp re-exports schemars for tool parameter types. llama-cpp-2 exposes `json_schema_to_grammar` to turn a JSON schema string into a llama.cpp grammar. llama-server's chat route also accepts `response_format` JSON schema objects, as its README documents.

For token streaming, use the runtime you already chose: mistral.rs `stream_chat_request` on the 0.8.1 crate API, llama-server SSE on `/v1/chat/completions`, Rig `agent.prompt(...).stream()`, or ort `run_async` with owned inputs after rc.15.

## Hardware backends and compilation

Match the backend to the machine, then enable one feature set.

| Machine | First backend to try | Documented notes |
| --- | --- | --- |
| NVIDIA GPU | CUDA on Burn, Candle, ort, mistral.rs, llama-cpp-2 | CUDA toolkit and matching compute capability. llama.cpp: `cmake -B build -DGGML_CUDA=ON`. |
| Apple silicon | Metal | Candle `metal`, Burn `metal`, llama-cpp-2 `metal`, mistral.rs `metal`. |
| AMD discrete or APU | ROCm/HIP or Vulkan | Burn `rocm` / `Device::rocm(0)`. llama.cpp HIP: `-DGGML_HIP=ON -DGPU_TARGETS=...`. Vulkan: `-DGGML_VULKAN=ON`. |
| Portable GPU | wgpu, Vulkan, WebGPU | Burn `wgpu`, `vulkan`, `webgpu`. llama-cpp-2 `vulkan` or `webgpu`. |
| CPU only | Flex, Candle CPU, ort CPU, llama.cpp CPU | Burn `flex` plus optional `simd` / `x86-v4`. Candle `mkl` or `accelerate`. |

[llama.cpp build docs](https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md) say `GGML_CUDA_ENABLE_UNIFIED_MEMORY=1` lets Linux UMA iGPUs share system RAM. The same docs say that setting hurts performance on discrete GPUs. HIP builds use `-DGGML_HIP=ON`. Vulkan builds need the Vulkan headers, loader, and a Shaderc toolchain as that page describes.

AMD's [Strix Halo optimization note](https://rocm.docs.amd.com/en/docs-7.2.0/how-to/system-optimization/strixhalo.html) covers Ryzen AI MAX processors, gfx1151, and unified LPDDR5X. Memory is mapped through GART and GTT, with no discrete VRAM pool. AMD recommends keeping the BIOS VRAM reservation small, for example 0.5 GB, and raising the shared TTM/GTT limit. Default GTT is about half of system RAM. The same note lists kernel floors, including Linux 6.18.4 on generic distributions, for AMD prebuilt ROCm binaries. AMD also publishes [validated llama.cpp binaries](https://rocm.docs.amd.com/projects/radeon-ryzen/en/latest/docs/advanced/advancedryz/linux/llm/llamacpp.html) for gfx110X, gfx115X and gfx120X, and documents `llama-server` with `-ngl 99`. Those pages are the source for Strix Halo setup. Community Vulkan-versus-HIP advice is outside this guide.

Compilation cost follows the backend. CubeCL JITs kernels on first launch and can cache them. llama-cpp-2 compiles llama.cpp and runs bindgen. ort's default `download-binaries` feature fetches ONNX Runtime for supported platforms. CUDA, ROCm and Vulkan builds add native toolchains and longer clean builds. This guide reports no measured binary size or wall-clock build time.

A practical CI split: CPU or Flex for unit tests, one GPU feature in the release job, and a separate job that only talks HTTP to `llama-server` or `mistralrs serve`.

## Training stacks outside the crate list

River AI released [River-1-Base](https://river.ai/river-1-base) on 31 December 2026. The company says a four-person team wrote a Rust and CUDA training engine named Cork and a collective library named RuCCL, then trained the open-weight model on NVIDIA GB300 GPUs. Those MFU, goodput and cost figures are River AI's own claims. This guide treats them as vendor claims. A longer note is in [River-1-Base open weights](/posts/river-1-base-open-weights-2-66t-1m-context-rust-training/). crates.io also lists unrelated crates named [`cork`](https://crates.io/crates/cork) and [`ruccl`](https://crates.io/crates/ruccl); those records are not River AI's training stack.

## Blood is a separate language

[Blood](https://github.com/anomalyco/blood) is Anomaly's general-purpose language. The [project site](https://blood-lang.org) and the repository README describe compile-time ownership, no garbage collector, and no lifetime parameters. The README says Blood is early pre-alpha, with no backward compatibility before 1.0, and that its cryptography and TLS code is unaudited. The repository license is MIT. Blood compiles to native code and WebAssembly. Blood is a separate language from Rust, with its own compiler and no crates.io package. A longer note is in [Blood, Anomaly's pre-alpha programming language](/posts/blood-language-anomaly-pre-alpha-what-it-is-known-gaps/). Vendor speed tables on the Blood site are omitted here.

## Comparison

Versions below were read from crates.io on 1 January 2027. "Newest" is the latest crates.io publish, including pre-releases.

| Crate | Pin as of 1 Jan 2027 | License | Backends named by the crate or docs | Best fit | Caveat |
| --- | --- | --- | --- | --- | --- |
| `burn` | 0.22.1 stable; 0.23.0-pre.4 newest | MIT OR Apache-2.0 | CUDA, ROCm, Metal, Vulkan, wgpu, WebGPU, CubeCL CPU, Flex | Training and tensor programs in Rust | No default execution backend. Rust 1.95 on 0.22.1. |
| `cubecl` | 0.11.4 stable; 0.12.0-pre.4 newest | MIT OR Apache-2.0 | CUDA, HIP, Metal, Vulkan, WebGPU, CPU | Custom kernels under Burn | README still says alpha. Pin if you depend on it directly. |
| `candle-core` | 0.11.1 | MIT OR Apache-2.0 | CPU, CUDA, Metal | HF-style tensors and models | Device enum has no Vulkan or ROCm. |
| `ort` | 2.0.0-rc.15 only | MIT OR Apache-2.0 | ONNX Runtime EPs: CUDA, TensorRT, CoreML, DirectML, ROCm, WebGPU, OpenVINO and others | ONNX graphs in production Rust | Still an RC. Homepage docs lag at rc.14. `run` needs `&mut self`. |
| `mistralrs` | crates.io 0.8.1; GitHub v0.9.5 | MIT | CPU, CUDA, Metal, MKL, Accelerate on the published crate features | Local serving and in-process chat | crates.io lags GitHub by months. docs.rs has no 0.8.1 rustdoc. A fresh 0.8.1 resolve needs the 1.4.0 toktrie pins. |
| `llama-cpp-2` | 0.1.161 | MIT OR Apache-2.0 | CUDA, Metal, Vulkan, ROCm, OpenCL, WebGPU, MKL | GGUF inference close to llama.cpp | API tracks llama.cpp. clang/bindgen. README warns about UB. |
| `rig` | 0.48.0 | MIT | HTTP providers; optional Candle and MCP features | Agent loops and provider abstraction | Pre-1.0. Rust 1.97.1. A combined resolve with ort rc.15 failed on 1 Jan 2027. |
| `rmcp` | 3.17.1 | Apache-2.0 | stdio and streamable HTTP transports | Official MCP servers and clients | Protocol 2026-07-28 plus older peers. Check feature flags. |
| `schemars` | 1.2.3 | MIT | Host CPU, schema generation | Tool schemas and structured output | Schema shape can change between versions. |

## Compact Cargo.toml

This manifest pins the crates.io versions that resolved together on 1 January 2027. It enables Burn's wgpu backend so the MLP example has a device. Add GPU features only on the machine that needs them. Leave `mistralrs` out of this combined manifest: a crates.io 0.8.1 build needs the 1.4.0 `llguidance` and toktrie pins from the section above, and a GitHub 0.9 dependency is a separate choice. Leave Rig in its own crate: a combined resolve with `ort = "=2.0.0-rc.15"` failed on 1 January 2027.

```toml
[package]
name = "rust-ai-field-guide"
version = "0.1.0"
edition = "2021"

[dependencies]
anyhow = "1"
burn = { version = "=0.22.1", features = ["wgpu"] }
candle-core = "=0.11.1"
llama-cpp-2 = "=0.1.161"
ndarray = "=0.17.2"
ort = "=2.0.0-rc.15"
rmcp = { version = "=3.17.1", features = ["transport-io"] }
schemars = "=1.2.3"
serde = { version = "1", features = ["derive"] }
tokio = { version = "1", features = ["macros", "rt-multi-thread"] }
```

Build Burn with `features = ["flex"]` on a CPU-only runner. Build llama-cpp-2 with `features = ["cuda"]`, `["metal"]`, `["vulkan"]` or `["rocm"]` to match the host. Compile on a toolchain that meets each crate's listed minimum Rust version: 1.95 for Burn 0.22.1, 1.92 for ort rc.15, and 1.97.1 for Rig 0.48.0. The snippets above were compiled with Rust 1.101.0.

## Why this matters

A Rust AI service fails in ordinary ways: the crate on crates.io is not the GitHub tag you read, Burn has no backend until you enable one, and `ort` is still a release candidate. Pin the records in this guide, compile one backend, and put a local OpenAI-compatible server in front of the engine when the binding lags. That keeps the agent host, the tensor code and the model runtime free to move on their own clocks.
