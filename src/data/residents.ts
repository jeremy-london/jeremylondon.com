export const neighbors = {
  penguin: [
    'Pip',
    'penguin',
    '#405375',
    'My board is taller than I am. Can you wax it?',
    'Wax the board',
    'Fastest belly slide in Colorado.',
  ],
  bunny: [
    'Clover',
    'rabbit',
    '#eca4a9',
    'I counted four crocuses on the bunny hill. One more?',
    'Plant a flower',
    'Five! I’ll keep the marmots away.',
  ],
  bear: [
    'Maple',
    'bear',
    '#c17a41',
    'I brought the picnic. I forgot the camera.',
    'Take a picture',
    'One for the fridge. I even kept my eyes open.',
  ],
  fox: [
    'Rue',
    'fox',
    '#ff7022',
    'I’m trying to match my coat to the aspens.',
    'Toss some leaves',
    'Close enough. You can barely see my ears.',
  ],
  owl: [
    'Otis',
    'owl',
    '#9b83da',
    'I’ve been up all night learning a new chord.',
    'Give a high five',
    'Two wings, six strings. I’m getting there.',
  ],
  yeti: [
    'Flurry',
    'yeti',
    '#9ae6f6',
    'Three inches at Winter Park and I’m already making snowballs.',
    'Throw one back',
    'Right in my goggles! Rematch tomorrow?',
  ],
} as const

export const clues: Record<keyof typeof neighbors, string> = {
  penguin: 'Winter days. Look for an orange hat and a board two sizes too big.',
  bunny: 'Spring days. Follow the tiny paw prints past the crocuses.',
  bear: 'Summer days. Somebody packed a picnic and forgot the camera.',
  fox: 'Fall days. Watch for two ears poking out of the aspens.',
  owl: 'From 8 pm to 6 am in Denver, listen for a very slow guitar solo.',
  yeti: 'When Winter Park gets 3 inches in 24 hours, duck! Snowball incoming.',
}
