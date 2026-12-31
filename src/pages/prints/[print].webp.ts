import { prints, sourceFile } from '@data/gallery'
import type { APIRoute } from 'astro'
import sharp from 'sharp'

export function getStaticPaths() {
  return prints.flatMap((print) =>
    [360, 1600].map((size) => ({
      params: { print: `${print.id}-${size}` },
      props: { source: sourceFile(print), size },
    })),
  )
}

export const GET: APIRoute = async ({ props }) => {
  const bytes = await sharp(props.source)
    .rotate()
    .resize(props.size, props.size, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 81 })
    .toBuffer()
  return new Response(new Uint8Array(bytes), {
    headers: { 'Content-Type': 'image/webp' },
  })
}
