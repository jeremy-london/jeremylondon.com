// For a real print, add a GPS-stripped JPEG to src/assets/photography and
// prepend an entry like { id: 'rain', file: 'rain.jpg', season: 'Spring',
// title: 'After rain', alt: '...', note: '...' }. Only listed images appear.
// WebP exports strip metadata. The page shows selected exposure fields.
export interface Print {
  id: string
  file?: string
  season: 'Spring' | 'Summer' | 'Fall' | 'Winter'
  title: string
  alt: string
  note: string
  sky?: string
  position?: string
}
export const prints: Print[] = [
  {
    id: 'summit',
    season: 'Winter',
    title: 'Blue hour',
    alt: 'Snowy ridge under a pale moon in a deep indigo sky',
    note: 'Try the black and white print. Can you still separate the snow from the sky?',
    sky: '#142043, #ae87ab 45%, #ffc58e',
    position: '45%',
  },
  {
    id: 'spring',
    season: 'Spring',
    title: 'Last chair',
    alt: 'A high pink sky above the last ribbons of spring snow',
    note: 'On a GR III I’d meter for the bright patch of snow. It’s easier to open up a shadow than to get a blown highlight back.',
    sky: '#8646a1, #fc907d 48%, #ffe3a5',
    position: '25%',
  },
  {
    id: 'summer',
    season: 'Summer',
    title: 'Long days',
    alt: 'Green slopes against a clear turquoise sky',
    note: 'A fixed lens makes the walk part of framing the shot. I’d head downhill until a tree broke up that big patch of sky.',
    sky: '#167e9e, #8edcde 40%, #ffefb8',
    position: '75%',
  },
  {
    id: 'fall',
    season: 'Fall',
    title: 'One more lap',
    alt: 'Golden trees across the mountainside in low orange light',
    note: 'Look at the trees with and without the warm print. I’d keep the cooler shadows so the gold has something to push against.',
    sky: '#c43d20, #ff9641 44%, #ffd174',
    position: '58%',
  },
]
export const sourceFile = (print: Print) =>
  print.file
    ? `src/assets/photography/${print.file}`
    : `public/peak/${print.id}.webp`
