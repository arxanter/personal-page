import type { APIRoute } from 'astro'
import sharp from 'sharp'

import { coverPaths } from '../../lib/content'
export const getStaticPaths = coverPaths
export const GET: APIRoute = async ({ props }) => {
  const png = await sharp(Buffer.from(props.svg), { density: 90 })
    .resize(1200, 630, { fit: 'contain', background: '#f2efe6' })
    .png()
    .toBuffer()
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } })
}
