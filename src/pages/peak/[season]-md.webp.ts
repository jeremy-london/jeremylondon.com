import type { APIRoute } from 'astro'
import sharp from 'sharp'

// Between the phone crop and the 3000px panorama for high-density displays.
export function getStaticPaths() {
  return ['summit', 'spring', 'summer', 'fall'].map((season) => ({
    params: { season },
    props: { season },
  }))
}

export const GET: APIRoute = async ({ props }) => {
  const image = await sharp(`public/peak/${props.season}.webp`)
    .resize(2048)
    .webp({ quality: 84, effort: 5 })
    .toBuffer()
  return new Response(new Uint8Array(image), {
    headers: { 'Content-Type': 'image/webp' },
  })
}
