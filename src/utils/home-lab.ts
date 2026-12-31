import type { Workshop } from './workshop'

function rows(text: string) {
  const lines = text
    .trim()
    .split(/\r?\n/)
    .filter((line) => line.trim())
  if (!lines.length || lines.length > 100)
    throw Error('Use between 1 and 100 lines of examples.')
  return lines
}

function readings(text: string, count?: number, max = 100000) {
  const values = text
    .trim()
    .split(/[\s,]+/)
    .map(Number)
  if (
    !text.trim() ||
    /^,|,$|,\s*,/.test(text.trim()) ||
    values.length > 48 ||
    values.some((v) => !Number.isFinite(v) || v < 0 || v > max) ||
    (count && count !== values.length)
  )
    throw Error(
      `Enter ${count ?? '1 to 48'} readings from 0 to ${max}, separated by spaces.`,
    )
  return values
}

function mean(xs: number[]) {
  return xs.reduce((sum, x) => sum + x, 0) / xs.length
}
function median(xs: number[]) {
  const sorted = [...xs].sort((a, b) => a - b)
  return (
    (sorted[Math.floor(xs.length / 2)] +
      sorted[Math.floor((xs.length - 1) / 2)]) /
    2
  )
}

function timeline(xs: number[], unit: string) {
  const peak = Math.max(...xs, 0.001)
  return xs.map((x, i) => ({
    label: `${i + 1} - ${x} ${unit}`,
    score: x / peak,
  }))
}

function bits(text: string, count: number) {
  const row = readings(text, count, 1)
  if (row.some((x) => x !== 0 && x !== 1))
    throw Error('Use 1 for yes or 0 for no.')
  return row
}

const clock = (index: number) => `${String(8 + index).padStart(2, '0')}:00`

export const homeLabs: Workshop[] = [
  {
    id: 'presence',
    extraName: 'Phone left on a silent desk',
    extraQuery: '0 1 1 0 0',
    extraData: `1 1 1 1 1 1
1 1 1 1 0 1
1 0 1 1 1 1
1 0 1 1 0 1
1 1 0 1 1 1
1 1 0 1 0 1
0 1 0 0 0 1
0 1 0 0 1 1
0 1 1 0 0 1
0 1 1 0 1 1
0 0 1 0 0 1
0 0 1 0 1 1
0 0 1 1 1 1
0 0 0 0 1 1
1 0 0 0 1 1
1 1 0 0 1 1
0 0 0 0 0 0
0 1 0 0 0 0
0 0 1 0 0 0
1 0 0 0 0 0
0 0 0 0 1 0
0 1 0 0 1 0
0 0 1 0 1 0
1 0 0 0 1 0
0 1 1 0 0 0
0 1 1 0 1 0
1 1 0 0 0 0
1 0 1 0 0 0
1 1 0 0 1 0
1 0 1 0 1 0`,
    name: 'Room radar',
    title: 'Train an occupancy classifier with five smart home sensors.',
    lesson:
      'Each line is a minute in the studio. A 1 means yes. The last number is the answer you supplied. Can the room look occupied when you sit still? Skip the last two sensors in your query to simulate missing readings.',
    dataLabel: 'Motion, phone nearby, desk on, keypress, sound, occupied',
    data: `1 1 1 1 1 1
1 1 1 0 1 1
1 1 0 1 1 1
1 0 1 1 1 1
0 1 1 1 1 1
0 1 1 0 1 1
1 1 1 1 0 1
0 1 1 1 0 1
1 1 0 0 1 1
1 0 1 1 0 1
1 1 0 1 0 1
0 0 1 1 1 1
0 0 0 0 0 0
0 0 0 0 1 0
0 0 0 1 0 0
0 0 1 0 0 0
0 1 0 0 0 0
1 0 0 0 0 0
1 0 0 0 1 0
0 0 0 1 1 0
0 0 1 0 1 0
0 1 0 1 0 0
0 1 0 0 1 0
1 0 0 1 0 0`,
    samples: `0 1 1 0 1
0 1 0 0 1
0 0 0 0 0
1 1 1 1 1
1 1 0 0 0
1 0 1 0 1
0 0 1 1 0
1 1 1 0 0
0 1 1 1 1
1 0 0 1 0
0 0 0 1 0
0 1 0 1 1
0 0 0 0 1
1 0 1 1 1
0 0 1 1 1
1 1 1 1 0
1 0 0 0 1
1 1 0 1 0
0 1 1 0 0
1 0 0 1 1`.split('\n'),
    queryLabel: 'Motion, phone nearby, desk on, keypress, sound',
    query: '0 1 1 0 1',
    knob: 'Required confidence (%)',
    min: 5,
    max: 95,
    step: 5,
    value: 60,
    action: 'Train & check room',
    challenge:
      'Leave the phone but turn the desk off. What happens if you lower the cutoff? Try adding two examples of yourself reading with the desk off.',
    run(data, query, value) {
      const samples = rows(data).map((line) => bits(line, 6))
      const now = bits(query, query.trim().split(/[\s,]+/).length === 3 ? 3 : 5)
      const weights = [1, 0].map((label) => {
        const group = samples.filter((s) => s[5] === label)
        if (!group.length)
          throw Error('Include at least one empty and one occupied room.')
        return now.reduce(
          (p, v, i) =>
            (p * (1 + group.filter((s) => s[i] === v).length)) /
            (group.length + 2),
          group.length / samples.length,
        )
      })
      const p = weights[0] / (weights[0] + weights[1])
      return {
        headline:
          p >= value / 100 ? 'Occupied - keep lights on' : 'Empty - dim lights',
        detail: `The model estimates ${(p * 100).toFixed(1)}% occupancy. The simulated light needs ${value}% to stay on.`,
        items: [
          { label: 'Occupied', score: p },
          { label: 'Empty', score: 1 - p },
        ],
        trace: [
          `Split ${samples.length} examples by occupancy.`,
          'Count each sensor match within each group. Add one vote per possible reading to handle missing combinations.',
          'Multiply the sensor rates by the group’s share, then normalize. This assumes independent sensors within each group.',
        ],
      }
    },
  },
  {
    id: 'lights',
    extraName: 'Competing lamp preferences',
    extraQuery: '245',
    extraData: `12 92
29 94
41 90
58 85
75 91
104 79
123 74
135 70
158 71
179 64
193 52
209 69
234 40
236 85
260 48
275 49
308 36
359 30
380 26
422 19
453 9
471 16
500 8
535 3`,
    name: 'Window seat',
    title:
      'Fit a smart dimmer to the way you edit photos in changing daylight.',
    lesson:
      'Save the light level by the window and the lamp setting you picked. A straight line through those pairs predicts a new setting.',
    dataLabel: 'Ambient lux and lamp % per line',
    data: `5 95
12 92
20 90
35 84
44 86
57 78
65 75
80 74
92 69
105 72
125 62
138 56
145 52
158 56
183 49
205 40
225 42
236 35
250 33
265 29
289 20
305 19
320 15
375 4`,
    samples: `165
0
5
15
35
50
85
100
125
155
175
205
220
245
275
300
330
365
415
800`.split('\n'),
    queryLabel: 'Current lux',
    query: '165',
    knob: 'Sensor correction (lux)',
    min: -50,
    max: 50,
    step: 5,
    value: 0,
    action: 'Fit the dimmer',
    challenge:
      'Add a row with 300 lux and 90% brightness. Does that one choice change the recommendation for a cloudy day?',
    run(data, query, value) {
      const pairs = rows(data).map((line) => readings(line, 2))
      if (pairs.some(([, y]) => y > 100))
        throw Error('Keep lamp settings between 0 and 100%.')
      const x = mean(pairs.map((p) => p[0])),
        y = mean(pairs.map((p) => p[1]))
      const spread = mean(pairs.map(([a]) => (a - x) ** 2))
      if (!spread)
        throw Error('Include at least two different ambient light levels.')
      const slope = mean(pairs.map(([a, b]) => (a - x) * (b - y))) / spread
      const lux = Math.max(0, readings(query, 1)[0] + value)
      const raw = y + (lux - x) * slope
      const percent = Math.round(Math.min(100, Math.max(0, raw)))
      return {
        headline: `Lamp at ${percent}%`,
        detail: `The corrected reading is ${lux} lux. The fitted line changes by ${(100 * slope).toFixed(1)} percentage points per 100 lux.`,
        items: [
          { label: 'Average setting', score: y / 100 },
          { label: 'Suggested setting', score: percent / 100 },
        ],
        trace: [
          `Average the ${pairs.length} pairs to find the center of the line.`,
          'Fit the slope that minimizes squared errors.',
          `The line predicts ${raw.toFixed(1)}%. Keep the lamp within 0 to 100%.`,
        ],
      }
    },
  },
  {
    id: 'leak',
    extraName: 'Intermittent trickle after a spike',
    extraQuery: '0.01 0.03 1.5 0.01 0.04 0.05 0.01 0.05 0.07 0.06 0.04 0.02',
    extraData: `0.0152
0.0186
0.0098
0.0102
0.0115
0.0156
0.0141
0.19
0.0089
0.0091
0.0207
0.0106
0.03
0.0104
0.0162
0.0058
0.0061
0.0124
0.0131
0.0175
0.0211
0.0117
0.0108
0.0085`,
    name: 'Slow drip',
    title:
      'Learn normal water flow and flag sustained changes in a simulated meter.',
    lesson:
      'One high reading might be a faucet. Compare each minute with quiet nights, then decide how long a change must last before showing an alert.',
    dataLabel: 'Quiet night, liters per minute',
    data: `0
0.001
0.008
0.003
0.02
0.005
0.014
0.013
0.016
0.01
0.007
0.015
0.8
0.009
0.004
0.021
0.017
0.002
0.011
0.006
0.018
0.012`,
    samples: `0 2 0 0.02 0.09 0.1 0.12 0.1
0 0 0 0
0.01 0.02 0.03 0.04 0.05 0.06
0 6 0 0 0
0 0.03 0.03 0.03
0.01 0.02 0.01 0.02
0 0.1 0.1 0.1 0
2 2 2 2 0 0
0.01 1 0 1 0 1
0.09 0.09 0 0.09 0.09
0.05 0.05 0.05 0.05 0.05 0.05 0.05 0.05
0.5 0.2 0.05 0.01 0
0 0 0.5 0.2 0 0
0 0.01 0.02 0.03
6 6 0 6 6 6 0
0 0.04 0.04 0.03 0.04 0.04
0.025 0.028 0.029 0.03
0 0 0 0 0 0 1
1 2 3 4 5 6
0 1 0 0 0 0.1 0.1 0.1`.split('\n'),
    queryLabel: 'Tonight, liters per minute',
    query: '0 2 0 0.02 0.09 0.1 0.12 0.1',
    knob: 'Consecutive minutes',
    min: 1,
    max: 8,
    step: 1,
    value: 3,
    action: 'Learn & scan',
    challenge:
      'Raise the wait to five minutes. Then add a single 10 to the quiet night. Why does a median resist that spike?',
    run(data, query, value) {
      const baseline = readings(data),
        flow = readings(query)
      if (baseline.length < 3) throw Error('Add at least three quiet readings.')
      const middle = median(baseline)
      const mad = median(baseline.map((x) => Math.abs(x - middle)))
      const limit = middle + Math.max(0.01, 3 * mad)
      let run = 0,
        longest = 0,
        first = 0
      flow.forEach((x, i) => {
        run = x > limit ? run + 1 : 0
        longest = Math.max(longest, run)
        if (!first && run >= value) first = i + 1
      })
      return {
        headline: first ? `Alert at minute ${first}` : 'No alert',
        detail: `Longest stretch above ${+limit.toFixed(4)} L/min was ${longest} min. An unusual reading can’t tell you the cause.`,
        items: timeline(flow, 'L/min'),
        trace: [
          `Find the middle reading, ${middle} L/min.`,
          `Add three median absolute deviations, with a minimum margin of 0.01 L/min.`,
          `Count consecutive readings above the limit. Alert once after ${value} min.`,
        ],
      }
    },
  },
  {
    id: 'laundry',
    extraName: 'Two pauses during the spin cycle',
    extraQuery: '3 28 174 12 4 8 152 128 9 4 11 38 210 45 7 4 3 4',
    extraData: `1 0
2 0
3 0
4 0
5 0
6 0
7 0
8 0
9 0
10 1
11 0
12 0
14 1
15 1
17 0
18 1
19 1
21 1
24 1
26 1
45 1
69 1
89 1
135 1
195 1
260 1`,
    name: 'Spin cycle',
    title: 'Train a washer monitor to tell a pause from the end of a load.',
    lesson:
      'The washer draws little power between spins. Fit a threshold from labeled samples, then wait for a stretch of quiet after the motor runs.',
    dataLabel: 'Watts and motor state (0 off, 1 on)',
    data: `1 0
2 0
5 0
3 0
2.5 0
0 0
0.5 0
6 0
7 0
9 0
8 0
4 0
32 1
95 1
180 1
27 1
36 1
45 1
50 1
75 1
230 1
120 1
280 1
355 1`,
    samples: `2 180 5 65 90 3 1 2
0 1 0 2
55 12 11 9 6
170 3 5 88
45 45 0 1 0 35 2
2 7 13 16 19 24
150 100 50 25 12 6 3 1
1 230 2 250 1 280 0
33 0 0
34 0 0 0
120 7 5 3 1 0 0
24 23 22 21 20 19
5 5 5 5 80
15 15 15 15
3 70 5 85 2 3 4 1
0 0 0 0 0 0
210 0 0 0 110 0 0 0
99 16 15 18 15 17 20
90 20 10 5 10 20 90
1 2 3 4 5 6 7 8`.split('\n'),
    queryLabel: 'Power by minute in watts',
    query: '2 180 5 65 90 3 1 2',
    knob: 'Quiet minutes to finish',
    min: 1,
    max: 6,
    step: 1,
    value: 3,
    action: 'Replay the load',
    challenge:
      'Set the wait to one minute. How early would the first notification arrive? Try teaching the monitor that 12 watts also counts as running.',
    run(data, query, value) {
      const samples = rows(data).map((line) => readings(line, 2))
      const power = readings(query)
      if (
        samples.some(([, label]) => label !== 0 && label !== 1) ||
        new Set(samples.map((s) => s[1])).size !== 2
      )
        throw Error('Label both motor states with 0 and 1.')
      const levels = [...new Set(samples.map((s) => s[0]))].sort(
        (a, b) => a - b,
      )
      if (levels.length < 2) throw Error('Add a different power level.')
      const candidates = levels.slice(1).map((x, i) => {
        const cutoff = (x + levels[i]) / 2
        return {
          cutoff,
          errors: samples.filter(([w, y]) => Number(w >= cutoff) !== y).length,
        }
      })
      const best = candidates.sort((a, b) => a.errors - b.errors)[0]
      let status = 'Idle',
        quiet = 0
      const notices: number[] = []
      power.forEach((w, i) => {
        if (w >= best.cutoff) {
          status = 'Running'
          quiet = 0
        } else if (status === 'Running' && ++quiet >= value) {
          status = 'Done'
          notices.push(i + 1)
        }
      })
      return {
        headline: status,
        detail: notices.length
          ? `Simulated finish notices at minute ${notices.join(', ')}. A pause can trigger a false finish.`
          : 'No finish notice so far.',
        items: timeline(power, 'W'),
        trace: [
          `Try ${candidates.length} possible splits between watt readings.`,
          `Pick ${best.cutoff} W as the motor cutoff. It misses ${best.errors} of ${samples.length} labels.`,
          `Require ${value} quiet minutes after activity. Restart on the next spin.`,
        ],
      }
    },
  },
  {
    id: 'solar',
    extraName: 'Afternoon storms',
    extraQuery: '2.6 1.4',
    // Afternoon storms shift the useful window toward the morning.
    extraData: Array.from({ length: 24 }, (_, day) =>
      [0.1, 0.6, 1.55, 2.4, 2.9, 3.3, 3.1, 2.9, 2.1, 1.2, 0.6, 0.15]
        .map((power, hour) =>
          (
            power *
            (0.85 + 0.14 * Math.cos(day + hour)) *
            (hour >= 4 + (day % 4) ? 0.23 : 1)
          ).toFixed(2),
        )
        .join(' '),
    ).join('\n'),
    name: 'Chase the sun',
    title: 'Schedule an appliance around a rooftop solar forecast.',
    lesson:
      'Each row is a day of hourly solar readings. Average the days to predict a new one. Slide the appliance’s energy needs across the predicted surplus and compare how much electricity the house would still need to buy.',
    dataLabel: 'Spare solar from 08:00, kWh per hour per day',
    data: `0 0.2 0.6 1 2.1 2.8 2 1.2 0.4 0 0 0
0 0.3 0.7 1.2 2.4 3 2.5 1.4 0.6 0.2 0 0
0 0.1 0.4 0.8 1.5 1 1.8 1.3 0.8 0.4 0 0
0.2 0.4 1 1.2 0.4 0.2 0.4 0.8 0.2 0 0 0
0 0 0.2 0.1 0.3 0.4 0.6 0.4 0.2 0 0 0
0 0 0.5 1.2 2.2 2.6 2.1 1.5 1 0.5 0 0
0 0.4 0.8 1.6 2.3 2.9 2.7 2 1.1 0.6 0.2 0
0.1 0.3 0.7 1.6 2.2 2.4 2.3 1.7 1 0.4 0 0
0 0.1 0.4 1.1 2 2.3 2.6 2 1.2 0.4 0 0
0 0.2 0.6 1 1.5 0.4 0 0 0 0 0 0
0 0 0 0.1 0.6 1.2 2 1.7 1 0.3 0 0
0 0.1 0.4 0.9 0.2 1.1 0.1 1.4 0.5 0 0 0
0.1 0.4 0.9 1.7 2.2 2.8 2.7 2.3 1.5 0.6 0.1 0
0 0.3 0.6 1.1 2.2 0.1 2.2 1.3 0.8 0.1 0 0
0.2 0.4 1.1 1.7 2.4 2.9 1.1 0.7 0.2 0 0 0
0 0 0 0.1 0.2 0.3 0.4 0.1 0 0 0 0
0 0.3 1 1.5 1.9 2.5 2 1.7 1 0.1 0 0
0 0.2 0.6 1.3 2 2.3 2 1.8 0.8 0 0 0
0 0.1 0.3 0.7 1.8 2.1 2.3 1.7 1.2 0.3 0 0
0 0.2 0.7 1.5 2.4 3.1 2.5 1.5 0.8 0.6 0 0`,
    samples: `1.8 0.5
0.2
1.1
2.5
3
0.5 1.8
0.9 0.9
2.2 2.2
1.3 1.7
0.3 0.5
2.1 0.1
0.1 3
1.2 2.8
1.6 1.4
0.7 0.8
0.9 1.2
1.3 0.4
2.4 0.8
1.5 1.5
2.8 2.6`.split('\n'),
    queryLabel: 'Appliance cycle, kWh per hour',
    query: '1.8 0.5',
    knob: 'Hours available after 08:00',
    min: 2,
    max: 12,
    step: 1,
    value: 9,
    action: 'Compare start times',
    challenge:
      'Keep just the cloudiest day. Try a three-hour appliance cycle. Does starting at the brightest hour still help?',
    run(data, query, value) {
      const days = rows(data).map((line) => readings(line))
      if (days.some((day) => day.length !== days[0].length || day.length > 12))
        throw Error('Use the same number of hours for each day, up to 12.')
      const forecast = days[0].map((_, i) => mean(days.map((day) => day[i])))
      const load = readings(query)
      const end = Math.min(forecast.length, value)
      const total = load.reduce((sum, x) => sum + x, 0)
      if (!total || load.length > end)
        throw Error(
          'Use a nonzero cycle that fits the available hours and forecast.',
        )
      const slots = Array.from(
        { length: end - load.length + 1 },
        (_, start) => {
          const used = load.reduce(
            (s, x, i) => s + Math.min(x, forecast[start + i]),
            0,
          )
          return { label: clock(start), score: used / total, used }
        },
      )
      const best = slots.reduce((a, b) => (a.used >= b.used ? a : b))
      return {
        headline: `Start at ${best.label}`,
        detail: `Use ${best.used.toFixed(2)} kWh of solar and buy ${(total - best.used).toFixed(2)} kWh from the grid. Each bar shows the solar share.`,
        items: slots,
        trace: [
          `Average each hour across ${days.length} daily examples.`,
          `Compare ${slots.length} start times that finish by ${clock(end)}.`,
          'For each hour, use the smaller of the load and spare solar. Assume no battery.',
          'Choose the earliest start with the most solar coverage.',
        ],
      }
    },
  },
  {
    id: 'scenes',
    extraName: 'Recording after dinner',
    extraQuery: 'dinner desk',
    extraData: `dinner desk edit print
dinner desk edit export
dinner desk record dim
dinner desk record mix
walk dinner desk edit
hike dinner desk record
guitar desk record mix
guitar desk record dim
guitar desk record sleep
guitar desk tune record
wine desk record mix
wine desk record dim
wine desk edit dim
dinner camera desk edit
hike camera desk edit
guitar dinner record dim
dinner movie dim sleep
walk desk record save
dinner music dim sleep
movie desk record mix
dinner desk edit crop
dinner desk record save`,
    name: 'One step ahead',
    title:
      'Predict which smart home scene comes next from your evening routines.',
    lesson:
      'One line is one evening. Give each scene a single word. Learn the next scene by matching the end of today’s routine to earlier evenings.',
    dataLabel: 'Past routines, one per line',
    data: `dinner desk edit dim
dinner desk edit sleep
guitar desk record dim
guitar desk record sleep
guitar desk tune record
dinner desk edit print dim
studio desk record playback
practice desk record dim
guitar desk record playback sleep
walk dinner desk edit sleep
coffee desk code break
breakfast desk code lunch
record playback headphones dim
snowboard bootdryer shower dinner
snowboard bootdryer laundry shower
walk dinner movie dim
wine dinner movie sleep
guests dinner music dim
guests wine music lights
coffee kitchen radio breakfast
edit print frame lights
dinner guitar tune record
practice desk record playback
studio desk record headphones`,
    samples: `dinner desk
guitar desk
walk dinner
practice desk
studio desk
guests dinner
wine dinner
snowboard bootdryer
breakfast desk
coffee desk
guests wine
dinner guitar
edit print
record playback
desk record
desk edit
guitar tune
dinner movie
walk dinner desk
coffee kitchen`.split('\n'),
    queryLabel: 'Tonight so far',
    query: 'dinner desk',
    knob: 'Scenes to remember',
    min: 1,
    max: 3,
    step: 1,
    value: 2,
    action: 'Learn the routine',
    challenge:
      'Remember just one scene. Why does the model switch its suggestion? Add a new evening with your own scene names.',
    run(data, query, value) {
      const words = (s: string) => s.trim().toLowerCase().split(/\s+/)
      const history = rows(data).map(words)
      if (!query.trim() || history.some((seq) => seq.length < 2))
        throw Error(
          'Use two or more scenes per past routine and one or more for tonight.',
        )
      const now = words(query)
      const votes = new Map<string, number>()
      let depth = Math.min(value, now.length)
      for (; depth >= 1; depth--) {
        const context = now.slice(-depth)
        for (const seq of history) {
          for (let i = depth; i < seq.length; i++) {
            if (context.every((word, j) => seq[i - depth + j] === word))
              votes.set(seq[i], (votes.get(seq[i]) ?? 0) + 1)
          }
        }
        if (votes.size) break
      }
      if (!votes.size)
        throw Error(
          'Add an example with a scene after the last word of tonight’s routine.',
        )
      const total = Array.from(votes.values()).reduce((a, b) => a + b, 0)
      const items = Array.from(votes, ([label, count]) => ({
        label,
        score: count / total,
      })).sort((a, b) => b.score - a.score)
      const tied = items[0].score === items[1]?.score
      return {
        headline: tied ? 'Tie - ask first' : `Suggest ${items[0].label}`,
        detail: `Found ${total} transitions after “${now.slice(-depth).join(' ')}”. These are suggestions only.`,
        items: items.slice(0, 8),
        trace: [
          `Read ${history.length} evening routines separately.`,
          `Match up to ${value} previous scenes. Shorten the history if nothing matches.`,
          'Count what followed each match. Show the eight most frequent choices as shares of all matches.',
        ],
      }
    },
  },
]
