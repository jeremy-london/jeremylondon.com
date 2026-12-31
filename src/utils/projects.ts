import { webmcpExperiments } from './webmcp-core'
import { collections, workshops } from './workshops'

const groups = [
  [
    'Model building',
    ['train', 'classification', 'regression', 'forecast', 'motion', 'energy'],
  ],
  [
    'Language & safety',
    [
      'decision',
      'zero-shot',
      'safety',
      'agent',
      'tokens',
      'text',
      'extract',
      'search',
      'signals',
      'review',
    ],
  ],
  [
    'Sight & sound',
    ['camera', 'banana', 'custom', 'sound', 'tilt', 'gaze', 'finger', 'paper'],
  ],
  [
    'Creative tools',
    ['guitar', 'pitch', 'tone', 'tabs', 'photos', 'wine', 'viewfinder'],
  ],
  ...collections.map(
    ({ group, labs }) => [group, labs.map((lab) => lab.id)] as const,
  ),
] as const

const names: Record<string, string> = {
  ...Object.fromEntries(workshops.map(({ id, name }) => [id, name])),
  tone: 'Tone print',
  pitch: 'Pitch tracker',
  photos: 'Contact sheet',
  signals: 'Odd signals',
  energy: 'Warm front',
  review: 'Second pass',
  tabs: 'Tab effort',
  search: 'Near misses',
  train: 'Neural playground',
  classification: 'Morning rush',
  regression: 'Glide lab',
  forecast: 'First chair',
  motion: 'Read the turn',
  decision: 'Decision desk',
  'zero-shot': 'First impressions',
  safety: 'Safety filter',
  agent: 'Switchboard',
  tokens: 'Next token',
  text: 'Lift dispatch',
  extract: 'Text extraction',
  camera: 'Camera studio',
  banana: 'Banameter',
  custom: 'Your own labels',
  sound: 'Sound studio',
  tilt: 'Head tilt',
  gaze: 'Side eye',
  finger: 'Finger control',
  paper: 'Paper Snake',
  guitar: 'Six strings',
  wine: 'Après',
  viewfinder: 'Viewfinder',
}

export const projects = groups.flatMap(([group, ids]) =>
  ids.map((id) => {
    const entry = webmcpExperiments.find((item) => item.id === id)
    if (!entry) throw Error(`Missing lab route for ${id}`)
    return { ...entry, name: names[id], group }
  }),
)
export const sections = groups.map(([group]) => group)
