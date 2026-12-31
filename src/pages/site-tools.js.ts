import { experimentGuides } from '@utils/experiment-guides'
import registration from '@utils/site-tools.js?raw'
import {
  webmcpBlogIndex,
  webmcpExperiments,
  webmcpPageTargets,
} from '@utils/webmcp'

// One static, same-origin resource, requested only by WebMCP-capable browsers.
export function GET() {
  const data = JSON.stringify({
    experimentGuides,
    webmcpBlogIndex,
    webmcpExperiments,
    webmcpPageTargets,
  })
  return new Response(
    `{const {experimentGuides,webmcpBlogIndex,webmcpExperiments,webmcpPageTargets}=${data};
${registration}
}`,
    { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } },
  )
}
