import {
  createNetwork,
  evaluateNetwork,
  makeSamples,
  trainingSamples,
} from './browser-model'
import type { createTrainer } from './onnx-training'

export async function benchmark(
  trainer: ReturnType<typeof createTrainer>,
  signal?: AbortSignal,
) {
  const rows = trainingSamples('rings', 64)
  const test = makeSamples('rings', 128, 313)
  try {
    // Exclude session startup, graph compilation and scoring. Restart with
    // identical weights if the engine changes partway through the run.
    while (true) {
      signal?.throwIfAborted()
      await trainer.step(createNetwork(), rows)
      const provider = trainer.provider
      let model = createNetwork()
      let ms = 0
      const loss = [evaluateNetwork(model, rows).loss]
      for (let step = 1; step <= 32; step++) {
        signal?.throwIfAborted()
        const start = performance.now()
        model = await trainer.step(model, rows)
        ms += performance.now() - start
        if (provider !== trainer.provider) break
        if (step % 4 === 0) loss.push(evaluateNetwork(model, rows).loss)
      }
      if (provider !== trainer.provider) continue
      return {
        provider,
        ms,
        loss,
        train: evaluateNetwork(model, rows).accuracy,
        test: evaluateNetwork(model, test).accuracy,
      }
    }
  } finally {
    await trainer.release()
  }
}

type Post = { id: string; title: string }
export function readTitles(posts: Post[], action: string, query: string) {
  if (action !== 'search') return null
  const term = query.trim().toLowerCase()
  return term
    ? posts
        .filter(({ title }) => title.toLowerCase().includes(term))
        .slice(0, 3)
    : []
}
