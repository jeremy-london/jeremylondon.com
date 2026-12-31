# Potion 2M English embeddings

Derived from [Minish Potion base 2M](https://huggingface.co/minishlab/potion-base-2M/tree/389b9f64be5aa4ae7a6bc6fe95ef20ce485ae5da), licensed MIT. The accompanying license follows the [Model2Vec project](https://github.com/MinishLab/model2vec/blob/main/LICENSE).

The source model SHA-256 is `f95ffde02ad06f63ae38eb9d400038cd5ccaf8411ec3cb650c6025113f96cbb8`. The vocabulary is unchanged. This site quantizes the 29,528 × 64 float table to signed bytes with `round(127 * weight / max(abs(weights)))` using a single global scale. L2 normalization cancels the common scale. Rounding and the compact English tokenizer can change predictions compared with the full model.
