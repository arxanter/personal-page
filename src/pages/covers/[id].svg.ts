import type { APIRoute } from 'astro'

import { coverPaths } from '../../lib/content'
export const getStaticPaths = coverPaths
export const GET: APIRoute = ({ props }) =>
  new Response(props.svg, { headers: { 'Content-Type': 'image/svg+xml' } })
