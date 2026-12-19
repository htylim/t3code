// oxlint-disable effecttsgo/node-builtin-import -- runs once at test setup, outside any Effect runtime.
import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";

// Canonicalize Windows short names and the macOS /var alias so Git and fixture paths agree.
// oxlint-disable-next-line t3code/no-global-process-runtime -- test bootstrap needs the real host before Effect is loaded.
const platform = process.platform;
if (platform === "win32" || platform === "darwin") {
  try {
    const canonicalTempDirectory = NodeFS.realpathSync.native(NodeOS.tmpdir());
    if (platform === "win32") {
      process.env.TEMP = canonicalTempDirectory;
      process.env.TMP = canonicalTempDirectory;
    } else {
      process.env.TMPDIR = canonicalTempDirectory;
    }
  } catch {}
}
