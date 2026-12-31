import { expect, it } from 'vitest'
import { sampleFrame, sampleVector } from '../src/utils/example-images'
import { checkClusters } from '../src/utils/sample-clusters'
import { predictImage, trainImages } from '../src/utils/vision-studio'

for (const [lesson, count] of Object.entries({
  banana: 3,
  custom: 2,
  gaze: 2,
  tilt: 3,
  paper: 4,
  finger: 4,
})) {
  it(`trains and predicts unseen ${lesson} drawings from pixels`, () => {
    const samples = Array.from({ length: count }, (_, k) =>
      Array.from({ length: 24 }, (_, i) =>
        sampleVector(lesson, sampleFrame(lesson, k, i)),
      ),
    )
    expect(checkClusters(samples)?.correct).toBeGreaterThanOrEqual(count * 3)
    const model = trainImages(samples)
    if (!model) throw Error('No image model')
    let correct = 0
    for (let k = 0; k < count; k++) {
      for (let i = 24; i < 44; i++) {
        const x = sampleVector(lesson, sampleFrame(lesson, k, i))
        expect(samples[k].some((a) => a.every((v, j) => v === x[j]))).toBe(
          false,
        )
        const result = predictImage(model, x)
        if (result.index === k && result.margin >= 0.08) correct++
      }
    }
    expect(correct).toBeGreaterThanOrEqual(count * 18)
  })
}
