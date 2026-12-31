import { extendLines } from './workshop'
export const guestExamples = [
  [
    'Rentals',
    'Can I rent boots here?',
    'I need a helmet',
    'Do you carry snowboards for kids?',
    'My bindings need adjusting',
    'Where do I return this snowboard?',
    'Can I swap to a shorter board?',
    'I lost a strap on the rental bindings',
    'How much to rent a snowboard for two days?',
    'The heel lifts in my boots',
    'Can I pick up my equipment tonight?',
    'Is there a damage waiver for the board?',
    'Do I have to reserve my gear?',
    'Where is the rental shop?',
    'Please extend my helmet rental',
    'Can I change my binding stance?',
    'I need a wide snowboard',
    'The buckle on this boot broke',
    'Is waxing included in the board rental?',
    'My child needs a smaller helmet',
    'What happens if I return my gear late?',
    'Do you have my boot size?',
  ],
  [
    'Tickets',
    'How much is a lift pass?',
    'Can I get a refund on my ticket?',
    'What does a season pass cost?',
    'Buy a day ticket online',
    'My pass stopped scanning',
    'Can I change the date on my lift ticket?',
    'I lost my pass at the base',
    'Where is the ticket window?',
    'How do I activate a season pass?',
    'Do kids ride free on the lifts?',
    'Can I pay for afternoon access only?',
    'Which days are blacked out on my pass?',
    'How do I redeem a ticket voucher?',
    'I need another day on my lift card',
    'Can I transfer this ticket to a friend?',
    'Is my pass valid at the other mountain?',
    'Can I load a ticket on my phone?',
    'The turnstile rejected my lift card',
    'May I cancel a ticket purchased online?',
    'Are there discounted passes for families?',
    'Is there a student ticket discount?',
  ],
]

export const guestPractice = [
  `Can I exchange my rental boots?
My right foot hurts in this pair
My bindings feel loose
I booked a board but forgot a helmet
Can I collect my gear before the lifts open?
Refund the deposit for the snowboard
I have a ticket but still need boots
Can I rent a longer board for deep snow?
Where is the overnight equipment return?
My pass includes gear, can I swap the helmet?
Is my size back in stock?
The strap on my rental board broke`,
  `How do I buy a lift ticket?
My pass disappeared from my phone
Does my day ticket include night riding?
The lift gate rejected my pass
Can I get a refund for a closed lift?
My helmet is sorted but I need a ticket
Can I collect my pass at the window?
Can you change my lift date?
Do you have cheaper afternoon tickets?
We need two child passes
Which mountains accept a weekend pass?
Can I move my lift ticket to Friday?`,
]
export const agentPractice = [
  `I taste cedar and smoke in this glass
Compare notes of vanilla and red fruit
What wine has a finish like sour cherry?
Suggest a crisp bottle for a summer concert
Match a wine with toasted oak and butter
Does my glass smell more like apple or plum?`,
  `Which string changes when I tune to drop D?
Write the six pitches for an electric guitar
Notes for a standard guitar tuning
My low string sounds flat
Tune a guitar before a studio session
Show open strings from low to high`,
  `Freeze a guitarist moving at 650 px/s
Shutter speed to capture a bottle at 450 px/s
My photo has motion blur on the strings
Photograph a concert at 1300 px/s
What exposure keeps a rider sharp?
Estimate shutter time for a moving glass`,
]
export const packingPractice = `I pack my strings for the show.
I pack my strings for the studio.
I take my guitar for the walk.
I pack my camera for the show.
I take my guitar to the mountain.
I pack my boots for the walk.`
export const searchPractice = `Archive the latest photo shoot
Back up the latest shoot
Back up the edited photo files
Photo backup finished
Photo backup failed
Upload the raw files to the photo archive
Restore missing images from backup
Delete a duplicate copy of the album
Print the best three shots
Replace the camera battery
Disable automatic photo uploads
Enable automatic photo uploads
A duplicate photo appeared after restore
Queue an overnight backup
Export only the selected images
Archive the latest audio recording
Audio backup finished
A new RAW file has no preview
Keep both versions of the photograph
Restore the archived photo files
Back up the latest edited images`

export function extendInbox(data: string, extra: string) {
  const lines = data.split(/\r?\n/).filter((s) => s.trim())
  const holdout = lines.pop()
  if (!holdout) throw Error('Add an unseen message at the end of each desk.')
  const key = (line: string) => line.trim().replace(/\s+/g, ' ').toLowerCase()
  const seen = new Set([...lines, holdout].map(key))
  const additions = extra.split('\n').filter((line) => !seen.has(key(line)))
  if (lines.length + additions.length >= 100)
    throw Error('Remove some rows to make space for the sample messages.')
  const merged = extendLines(
    lines.join('\n'),
    additions.join('\n'),
    24100 - holdout.length - 1,
  )
  return [merged, holdout].join('\n')
}
