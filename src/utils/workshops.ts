import { homeLabs } from './home-lab'
import { policyLabs } from './policy-lab'
import { vocabLabs } from './vocab-lab'

export const collections = [
  { group: 'Tokenizers & LLMs', labs: vocabLabs },
  { group: 'Safety & agents', labs: policyLabs },
  { group: 'Home automation', labs: homeLabs },
]
export const workshops = collections.flatMap(({ labs }) => labs)
