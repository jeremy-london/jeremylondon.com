import {
  createNetwork,
  evaluateNetwork,
  makeSamples,
  trainingSamples,
  trainStep,
} from './browser-model'
export const missions = [
  {
    kind: 'shutter',
    title: 'Freeze frame',
    badge: 'Sharp shooter',
    goal: 0.95,
    axes: 'Subject speed / shutter speed',
    prompt:
      'Will the subject move more than one pixel? Faster subjects need a faster shutter. Try adding examples before you train longer.',
    labels: ['Blur', 'Sharp'],
  },
  {
    kind: 'rings',
    title: 'Bullseye',
    badge: 'Dead center',
    goal: 0.99,
    axes: 'Horizontal / vertical position',
    prompt:
      'Sort hits near the center from the outer ring. The model can use distance from the center. How many passes does it need?',
    labels: ['Center', 'Rim'],
  },
  {
    kind: 'xor',
    title: 'Switchback',
    badge: 'Double black',
    goal: 0.97,
    axes: 'First turn / second turn',
    prompt:
      'Two turns, left or right. Did you change direction? The tricky turns barely lean either way. Watch the misses near the axes.',
    labels: ['Switched', 'Same'],
  },
] as const
export function run(
  m: (typeof missions)[number],
  count: number,
  passes: number,
) {
  const train = trainingSamples(m.kind, count)
  const model = createNetwork()
  for (let i = 0; i < passes; i++) trainStep(model, train)
  const test = makeSamples(m.kind, 200, 17463)
  return {
    model,
    train,
    test,
    accuracy: evaluateNetwork(model, test).accuracy,
    fit: evaluateNetwork(model, train).accuracy,
  }
}
