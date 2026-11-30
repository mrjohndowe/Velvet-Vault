import crypto from "crypto";
import fs from "fs";
import path from "path";
import { runTool, toolAvailable } from "./media";
import { dataDir, statIfExists } from "./paths";
import { streamFile } from "./stream";
import { extOf, isPlayable } from "./util";

let activeJob: string | undefined;
let lastFailure: { key: string; until: number } | undefined;

async function encode(source: string, output: string, ffmpeg: string) {
  const temporary = `${output}.${crypto.randomUUID()}.mp4`;
  try {
    const result = await runTool(ffmpeg, [
      "-nostdin", "-loglevel", "error", "-i", source,
      "-map", "0:V:0", "-map", "0:a:0?",
      "-vf", "scale=w='min(1920,iw)':h='min(1920,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-ac", "2", "-movflags", "+faststart", temporary,
    ], 6 * 60 * 60 * 1000);
    if (!result.ok || !(await statIfExists(temporary))?.size) throw new Error("Encoding failed");
    await fs.promises.rename(temporary, output);
  } finally {
    await fs.promises.rm(temporary, { force: true });
  }
}

/** Called only after the media route authorizes access to the source. */
export async function servePlayback(req: Request, source: string, ffmpeg: string) {
  const url = new URL(req.url);
  const mode = url.searchParams.get("playback");
  if (mode !== "prepare" && mode !== "compatible") return streamFile(req, source);

  const reply = (body: object, status = 200) =>
    Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
  const stat = await statIfExists(source);
  if (!stat?.isFile()) return reply({ error: "The video file is missing or inaccessible." }, 404);
  const key = crypto.createHash("sha256")
    .update(JSON.stringify([1, source, stat.size, stat.mtimeMs, stat.ctimeMs]))
    .digest("hex");
  const output = path.join(dataDir(), "playback", `${key}.mp4`);

  if (mode === "compatible") {
    if (url.searchParams.get("version") !== key || !(await statIfExists(output))?.isFile()) {
      return reply({ error: "The playback copy is unavailable. Retry to prepare it again." }, 404);
    }
    return streamFile(req, output);
  }
  if ((await statIfExists(output))?.isFile()) return reply({ version: key });
  if (!(await toolAvailable(ffmpeg))) {
    return isPlayable(extOf(source))
      ? reply({ original: true })
      : reply({ error: "FFmpeg is unavailable. Check its path in Vault Settings." }, 503);
  }
  if (lastFailure?.key === key && lastFailure.until > Date.now()) {
    return reply({ error: "FFmpeg could not prepare this video. Check the source file and available disk space, then retry in 30 seconds." }, 422);
  }
  if (!activeJob) {
    activeJob = key;
    void fs.promises.mkdir(path.dirname(output), { recursive: true })
      .then(() => encode(source, output, ffmpeg))
      .catch(() => { lastFailure = { key, until: Date.now() + 30_000 }; })
      .finally(() => { activeJob = undefined; });
  }
  return reply({ pending: true }, 202);
}
