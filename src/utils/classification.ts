type Inputs = { bookings: number; snow: number }
type Day = Inputs & { id: number; rush: boolean }
type Model = Inputs & { bias: number }

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z))
const scale = ({ bookings, snow }: Inputs) => [
  (bookings - 50) / 25,
  (snow - 10) / 6,
]

export function rentalDays() {
  let seed = 901
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const days = Array.from({ length: 240 }, (_, id) => {
    const bookings = Math.floor(rand() * 81) + 10
    const snow = Math.floor(rand() * 21)
    const [x, y] = scale({ bookings, snow })
    return {
      id,
      bookings,
      snow,
      rush: rand() < sigmoid(1.65 * x + 1.3 * y - 0.7),
    }
  })
  return {
    training: days.slice(0, 160),
    validation: days.slice(160, 200),
    test: days.slice(200),
  }
}

export function scoreRush(model: Model, day: Inputs) {
  const [x, y] = scale(day)
  return sigmoid(model.bias + model.bookings * x + model.snow * y)
}

export function fitRush(days: Day[], useSnow: boolean) {
  const model = { bias: 0, bookings: 0, snow: 0 }
  // Batch gradient descent on mean binary cross-entropy.
  for (let epoch = 0; epoch < 120; epoch++) {
    let intercept = 0,
      bookings = 0,
      snow = 0
    for (const day of days) {
      const [x, y] = scale(day)
      const difference = scoreRush(model, day) - Number(day.rush)
      intercept += difference
      bookings += difference * x
      if (useSnow) snow += difference * y
    }
    const step = 0.5 / days.length
    model.bias -= step * intercept
    model.bookings -= step * bookings
    model.snow -= step * snow
  }
  return model
}

export function evaluateRush(
  days: { score: number; rush: boolean }[],
  cutoff: number,
) {
  let tp = 0,
    fp = 0,
    tn = 0,
    fn = 0
  for (const day of days) {
    if (day.score >= cutoff) {
      if (day.rush) tp++
      else fp++
    } else if (day.rush) fn++
    else tn++
  }
  return {
    tp,
    fp,
    tn,
    fn,
    precision: tp + fp ? tp / (tp + fp) : null,
    recall: tp + fn ? tp / (tp + fn) : null,
    cost: 60 * fp + 240 * fn,
  }
}
