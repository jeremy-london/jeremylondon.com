import { describe, expect, it } from 'vitest'
import {
  classifyPose,
  forecastPose,
  LatentPosePredictor,
  poseFeatures,
} from '../src/utils/pose-learning'

describe('pose learning', () => {
  it('normalizes around the hips and rejects incomplete poses', () => {
    const pose = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0 }))
    pose[11] = { x: 0.4, y: 0.3, z: 0 }
    pose[12] = { x: 0.6, y: 0.3, z: 0 }
    expect(poseFeatures(pose)).toHaveLength(99)
    expect(poseFeatures(pose.slice(0, 10))).toBeNull()
    expect(classifyPose([0, 1], { A: [[0, 1]], B: [[1, 0]] })).toBe('A')
    expect(classifyPose([0, 1], { A: [[0, 1]], B: [] })).toBeNull()
  })

  it('forecasts a short movement and rejects stale frames', () => {
    const previous = [{ x: 0.3, y: 0.4, z: 0 }]
    const current = [{ x: 0.4, y: 0.5, z: 0 }]
    const result = forecastPose(previous, current, 120)
    expect(result?.[0].x).toBeCloseTo(0.5)
    expect(result?.[0].y).toBeCloseTo(0.6)
    expect(forecastPose(previous, current, 600)).toBeNull()
  })

  it('learns a next-latent prediction and clears session state', () => {
    const predictor = new LatentPosePredictor()
    const losses: number[] = []
    for (let i = 0; i < 1000; i++) {
      const loss = predictor.observe(
        [Math.sin(i * 0.2), Math.cos(i * 0.2)],
        i * 65,
      )
      if (loss !== null) losses.push(loss)
    }
    const average = (values: number[]) =>
      values.reduce((sum, v) => sum + v, 0) / values.length
    expect(average(losses.slice(-50))).toBeLessThan(
      average(losses.slice(0, 50)),
    )
    expect(predictor.steps).toBe(999)
    predictor.reset()
    expect(predictor.steps).toBe(0)
    expect(predictor.observe([0, 0], 0)).toBeNull()
  })
})
