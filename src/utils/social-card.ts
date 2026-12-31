const summit = {
  image: '/social/sunrise.jpg',
  alt: 'Jeremy London above a snowy Colorado mountain, two pixel gondolas and a village at sunrise. I lead teams building AI and security tools.',
}
const writing = {
  image: '/social/writing.jpg',
  alt: 'Writing by Jeremy London. An orange trail connects numbered posts across a moonlit mountain range.',
}
const lab = {
  image: '/social/model-lab.jpg',
  alt: 'Model Lab by Jeremy London. A pixel robot and a neural network against an orange Colorado sky.',
}

export function socialCard(pathname: string) {
  switch (pathname.split('/')[1]) {
    case 'lab':
      return lab
    case 'blog':
    case 'author':
    case 'category':
    case 'tag':
    case 'rss':
      return writing
    default:
      return summit
  }
}
