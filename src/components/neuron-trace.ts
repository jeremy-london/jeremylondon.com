import {
  features,
  type Network,
  predict,
  type Sample,
} from '../utils/browser-model'

export function trace(model: Network, sample: Sample) {
  const { x, y } = sample
  const input = features(x, y)
  const hidden = model.hidden.map((row) =>
    Math.tanh(row.reduce((sum, w, j) => sum + w * input[j], 0)),
  )
  return {
    input,
    hidden,
    contributions: hidden.map((v, i) => v * model.output[i]),
    probability: predict(model, x, y),
  }
}

export function drawTrace(
  ctx: CanvasRenderingContext2D,
  model: Network,
  sample: Sample,
  focus: number,
  w: number,
  h: number,
) {
  const state = trace(model, sample)
  const cx = w * 0.52,
    end = w - 36
  const at = (i: number) => ((i + 0.5) * h) / 16
  const from = (i: number) => ((i + 0.5) * h) / 5
  const orange = '#ff9054',
    mint = '#67efdb',
    paper = '#fff7de'
  const color = (n: number) => (n >= 0 ? mint : orange)
  const text = (t: string, x: number, y: number, fill = paper) => {
    ctx.fillStyle = fill
    ctx.fillText(t, x, y)
  }
  const dot = (x: number, y: number, r: number, fill: string) => {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 2 * Math.PI)
    ctx.fillStyle = fill
    ctx.fill()
  }
  const wire = (
    x: number,
    y: number,
    a: number,
    b: number,
    v: number,
    selected: boolean,
  ) => {
    ctx.beginPath()
    const bend = (a - x) * 0.5
    ctx.moveTo(x, y)
    ctx.bezierCurveTo(x + bend, y, a - bend, b, a, b)
    ctx.lineWidth = 0.6 + Math.min(3, Math.abs(v)) * 1.6
    ctx.strokeStyle = color(v)
    ctx.globalAlpha = selected ? 1 : 0.18
    ctx.stroke()
    ctx.globalAlpha = 1
  }
  ctx.font = 'bold 13px ui-monospace,monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const connect = (i: number) => {
    model.hidden[i].forEach((weight, j) => {
      wire(55, from(j), cx, at(i), weight * state.input[j], i === focus)
    })
    wire(cx, at(i), end, h / 2, state.contributions[i], i === focus)
  }
  state.hidden.forEach((_, i) => {
    if (i !== focus) connect(i)
  })
  connect(focus)
  state.input.forEach((v, i) => {
    text(['x', 'y', '2xy', 'x²+y²', 'bias'][i], 25, from(i) - 8)
    text(v.toFixed(2), 25, from(i) + 8, color(v))
    dot(55, from(i), 4, color(v))
  })
  state.hidden.forEach((v, i) => {
    if (i === focus) dot(cx, at(i), 11, paper)
    dot(cx, at(i), 9, '#191920')
    dot(cx, at(i), 3 + Math.abs(v) * 5, color(v))
    text(v >= 0 ? '+' : '−', cx, at(i), '#13101a')
  })
  dot(end, h / 2, 33, state.probability >= 0.5 ? mint : orange)
  dot(end, h / 2, 29, '#191920')
  text(`${Math.round(state.probability * 100)}%`, end, h / 2)
  text('P(1)', end, h / 2 - 48)
  text(`label ${sample.label}`, end, h / 2 + 49)
  return state
}
