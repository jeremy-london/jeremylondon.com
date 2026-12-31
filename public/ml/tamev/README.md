# TAMEV Nano TinyBERT

[Upstream snapshot](https://huggingface.co/Tamkimd/tamev-nano-tinybert/tree/ad15b45f35526070d48fb91f6597d2805a2d80af) by Tamkimd. Apache-2.0. See LICENSE and NOTICE.

- Unmodified model_int8_web.onnx, SHA-256 889f24d14ad6361e2f54823f0228d540f648517e56c1f54b6f2d7aa8808fbda9.
- vocab.txt converted from tokenizer.json, one WordPiece per line sorted by numeric ID.
- The browser uses a compact English tokenizer, ONNX Runtime Web on CPU and the upstream per-option-count adjustment for three or five options. Non-English tokenization and quantized scores can differ from the full model.
