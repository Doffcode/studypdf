# Fine-Tuning a Tiny Transformer

A research-style note on training a small language model from scratch on a
custom **dataset**. This one auto-detects as **ML / Research** — lots of training
jargon, a loss equation, and a Python training loop.

> **Abstract.** We train a 4-layer transformer on a small corpus of LaTeX
> source, reaching a validation **loss** of 0.82 after 40 **epochs**. Using
> **gradient descent** with an Adam **optimizer**, weight-decay
> **regularization**, and early stopping, the model learns to emit valid
> equations without any rule-based post-processing.

## Setup & data

- **Dataset**: 2.4M tokens of extracted source, split 95/5.
- **Tokenization**: byte-pair encoding with a 16k vocabulary.
- **Batch size**: 64 sequences × 512 tokens.
- **Preprocessing**: strip comments, deduplicate near-identical samples to
  prevent **overfitting** on boilerplate.

## Training loop

```python
model = Transformer(d_model=256, layers=4, heads=8)
opt = torch.optim.AdamW(model.parameters(), lr=3e-4, weight_decay=0.01)

for epoch in range(40):
    for batch in loader:
        logits, loss = model(batch.inputs, targets=batch.targets)
        opt.zero_grad()
        loss.backward()
        opt.step()
        scheduler.step()
```

## Loss & objective

We minimize the usual cross-entropy over next-token predictions:

$$
\mathcal{L}(\theta) = -\frac{1}{T}\sum_{t=1}^{T} \log p_\theta(x_t \mid x_{<t})
$$

which, for a well-calibrated **classifier** head, matches the empirical token
distribution once **training** has converged.

## Results

| Epochs | Train loss | Valid loss | Perplexity |
|--------|-----------|-----------|------------|
| 10     | 2.11      | 2.20      | 9.0        |
| 20     | 1.24      | 1.31      | 3.7        |
| 40     | 0.78      | 0.82      | 2.3        |

> [!note]
> Best checkpoint was at **epoch 34** (valid loss 0.79) — epochs 35-40
> **overfit** slightly despite weight decay. Early stopping pays off.

## Ablation

Dropping positional **embeddings** costs ~0.4 loss; doubling width costs
2.1× compute for only 0.05 gain. **Fine-tuning** the pretrained weights on a
downstream **classifier** task beats training from scratch every time.
