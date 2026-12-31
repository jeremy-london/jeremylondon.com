import type { LoopState } from './creative-project'

export const desks = new WeakMap<
  HTMLElement,
  {
    read(): LoopState
    apply(state: LoopState): void
  }
>()
