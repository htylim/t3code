import { DEFAULT_HOSTED_APP_URL } from "./connectAuth.ts";

/**
 * Rewrites a clicked `t3-thread://v2/` link to its hosted form, since a sandboxed page can open only
 * http(s). Listens on `window` to run before the bootstrap's capture listener on `document`.
 */
export const HTML_RENDER_THREAD_LINK_SCRIPT = `<script id="t3-thread-links">
window.addEventListener("click", function (event) {
  const link = event.composedPath().find(function (target) {
    return target.matches && target.matches("a[href]");
  });
  const thread = link && /^t3-thread:\\/\\/v2\\/([^/]+)\\/(.+)$/.exec(link.getAttribute("href").trim());
  if (!thread) return;
  const path = thread.slice(1).map(encodeURIComponent).join("/");
  link.setAttribute("href", ${JSON.stringify(`${DEFAULT_HOSTED_APP_URL}/threads/`)} + path);
}, true);
</script>`;
