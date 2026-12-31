import { workshops } from './workshops'

// Shipped only with the optional WebMCP resource. Never serialize visitor input.
export const experimentGuides: Record<
  string,
  { steps: string; check: string }
> = {
  train: {
    steps:
      'Load sample examples, choose Train model and wait for 600 epochs. Open Compare steady and shaky shots to score the same 256 held-out scenes twice.',
    check:
      'Increase shutter speed at fixed subject speed. Pixel travel falls. The network only sees speed and exposure, so hidden shake can still cause mistakes.',
  },
  classification: {
    steps:
      'Train with bookings, retrain with snowfall and compare costs on 40 validation mornings before revealing the separate test set.',
    check:
      'At 0% call on everyone. At 100% call on nobody. Precision is undefined without positive predictions.',
  },
  regression: {
    steps:
      'Fit a line and curve, inject the bad reading, then exclude the fastest run.',
    check:
      'Compare absolute errors on 20 independent runs. Beyond 45 km/h is extrapolation.',
  },
  forecast: {
    steps:
      'Reveal a week, run five backtests and compare three weeks with seven.',
    check:
      'Changing one past Saturday affects the current forecast. The five backtests always use the original history.',
  },
  motion: {
    steps:
      'Train one lap, step forward and reverse direction. Compare the prediction error with copying the last frame.',
    check:
      'A sudden turn can make the learner worse than the baseline. It predicts a representation, not a video.',
  },
  energy: {
    steps:
      'Select a scenario, load its samples, then adjust the target temperature.',
    check:
      'The learned thermal model simulates 4096 schedules. Comfort takes priority, so the best feasible compromise may cost more.',
  },
  decision: {
    steps: 'Run a choice, switch to Noul for yes or no, then rate two reviews.',
    check:
      'A rating averages ordered options by their scores. It is not an objective measure of quality.',
  },
  'zero-shot': {
    steps:
      'Compare the example with three descriptions. Make the two best descriptions identical.',
    check:
      'A tie should pass to review. No training occurs when the descriptions change.',
  },
  safety: {
    steps:
      'Train on challenges and find the lowest cost. Vary the penalty for missing a contact.',
    check:
      'Compare both classifiers at the same cutoff. Minimum cost on this audit does not guarantee future performance.',
  },
  agent: {
    steps: 'Train the router and try the curveball.',
    check:
      'An unfamiliar request should pass when its best score or lead is too small. Tools are local simulations.',
  },
  tokens: {
    steps: 'Train, sample a token and restart the prompt. Reduce temperature.',
    check:
      'Lower temperature concentrates probability on higher scores. Later tokens cannot influence earlier attention rows.',
  },
  text: {
    steps:
      'Train locally, route a message and compare the compact and standard settings.',
    check:
      'The last message from each desk checks the fit. Two checks are too few to establish reliability.',
  },
  extract: {
    steps: 'Choose a note and extract fields. Change a date and extract again.',
    check:
      'Pattern matching ignores completed tasks, rejects invalid calendar dates and removes duplicates. No training occurs.',
  },
  search: {
    steps:
      'Rank both models, sweep the duplicate cutoff and train the smaller model.',
    check:
      'Compare the held-out final line separately from training error. A high cutoff retains more results.',
  },
  signals: {
    steps:
      'Train on challenges. Change the telemetry and address cutoffs separately.',
    check:
      'Anomaly is different from maliciousness. Synthetic address scores cannot certify a link as safe.',
  },
  review: {
    steps: 'Compare small and large patches. Change the minimum vote count.',
    check:
      'Repeat edits are a proxy, not confirmed bugs. Compare errors against skipping all reviews.',
  },
  camera: {
    steps: 'Expand sample examples, train and test. Try opposite pairs.',
    check:
      'The practice pairs simulate pose measurements. Real camera classification requires collecting new examples.',
  },
  banana: {
    steps: 'Load sample examples, train on drawings and try a fresh drawing.',
    check:
      'Compare green, yellow and spotted peels. A yellow object can fool the color classifier.',
  },
  custom: {
    steps: 'Load sample examples, train on drawings and try a fresh drawing.',
    check:
      'The example classifier recognizes mug and book drawings. Unknown objects may still get a label.',
  },
  sound: {
    steps: 'Expand sample examples and train. Choose a different feature pair.',
    check:
      'Snap, clap and whistle use simulated sound features. Collect separate recordings to test room noise.',
  },
  tilt: {
    steps: 'Load sample examples, train on drawings and try a fresh drawing.',
    check:
      'Compare upright with left and right. This matches cropped appearances rather than measuring angles.',
  },
  gaze: {
    steps: 'Load sample examples, train on drawings and try a fresh drawing.',
    check:
      'This compares small eye crops. A head movement can imitate a gaze change.',
  },
  finger: {
    steps: 'Load sample examples, train on drawings and try a fresh drawing.',
    check:
      'Test four directions with the model pad before launching. Real pointing depends on framing.',
  },
  paper: {
    steps: 'Load sample examples, train on drawings and try a fresh drawing.',
    check:
      'Check all four predictions on the model pad. Launch and steer using the recognized direction.',
  },
  guitar: {
    steps:
      'Compare fret five on low E with open A. Then try the octave button.',
    check:
      'The same pitch can occur in multiple places. The waveform is synthesized, not learned.',
  },
  pitch: {
    steps:
      'Choose a silent frequency and test pitch. Compare possible positions on the neck.',
    check:
      '110 Hz maps to A2. Chords are outside this single-note detector. Test tones stay out of MIDI.',
  },
  tone: {
    steps:
      'Use the simulated pairs in both instrument and household modes. Train, test another pair and restore.',
    check:
      'Compare held-out readings before refitting. These examples do not measure performance on recorded sound.',
  },
  tabs: {
    steps:
      'Train and score multiple patterns at a fixed tempo and fret shift, then rate an attack.',
    check:
      'The score is the maximum estimated effort. Skipping strings differs from a sweep. Ratings are illustrative.',
  },
  photos: {
    steps:
      'Load the roll, train on picks and inspect unmarked frames. Change a label and retrain.',
    check:
      'Each task has its own labels. Two held-out crops are a sanity check, not evidence of generalization.',
  },
  wine: {
    steps:
      'Match a tasting note, change the price cap and inspect the four sample labels.',
    check:
      'Nearest text similarity does not establish taste. Multiple candidate harvests need review.',
  },
  viewfinder: {
    steps: 'Vary framing and light, then reset.',
    check: 'This is an interactive composition tool. No model is fitted.',
  },
  ...Object.fromEntries(
    workshops.map((lab) => [
      lab.id,
      {
        steps: `Use the supplied examples, choose a scenario and select ${lab.action}. Vary ${lab.knob} and run again.`,
        check: lab.challenge,
      },
    ]),
  ),
}
