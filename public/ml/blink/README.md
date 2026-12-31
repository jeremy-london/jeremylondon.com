# Blink English embeddings

[Minish's Blink-8M-int8](https://huggingface.co/minishlab/blink-8M-int8/tree/77b76fc18377f652b55eced0e361fe17f72ea71d) is distributed under the MIT license according to its model card. The accompanying MIT license text and attribution come from [Model2Vec](https://github.com/MinishLab/model2vec/blob/main/LICENSE).

- `model.safetensors` is the original 30,000 × 256 signed int8 table. SHA-256 is `3d6747b061a4997f761821afeb3557432d4427bd7905390ebf2da58a1d31af36`.
- `vocab.txt` lists the model's WordPiece vocabulary in numeric ID order, extracted from `tokenizer.json` with one entry per line. SHA-256 is `a621c510252c7b69f636d9bc54679c2d2521328b056aaa85266b7a8b638ce589`.

The lab implements a compact English WordPiece tokenizer and normalized pooling locally. Non-English text and special tokens can behave differently from the full reference tokenizer. Only the binary classifier parameters change during training. The page retrieves the model on demand and processes examples in browser memory.
