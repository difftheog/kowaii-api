import fs from 'node:fs/promises';
import path from 'node:path';
import { runCommand } from '../src/utils/process';
import { errorMessage } from '../src/utils/errors';

const SRT = `1
00:00:00,500 --> 00:00:02,500
Hello from the English subtitle track.

2
00:00:03,000 --> 00:00:05,500
Kowaii converts text subtitles to WebVTT.
`;

const ASS = `[Script Info]
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 720
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,42,&H00FFFFFF,&H000000FF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,2,1,2,20,20,24,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:01.00,0:00:04.00,Default,,0,0,0,,{\\an8}Japanese subtitle track (plain WebVTT output)
`;

async function main(): Promise<void> {
  const output = path.resolve(process.argv[2] ?? '.samples/Test-Anime-S01E01.mkv');
  const duration = 8;
  const width = 1280;
  const height = 720;
  const temp = await fs.mkdtemp(path.join(process.cwd(), '.sample-'));
  try {
    const enPath = path.join(temp, 'en.srt');
    const jaPath = path.join(temp, 'ja.ass');
    await fs.writeFile(enPath, SRT, 'utf8');
    await fs.writeFile(jaPath, ASS, 'utf8');
    await fs.mkdir(path.dirname(output), { recursive: true });
    await runCommand(
      process.env.FFMPEG_PATH ?? 'ffmpeg',
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-f',
        'lavfi',
        '-i',
        `testsrc2=size=${width}x${height}:rate=24:duration=${duration}`,
        '-f',
        'lavfi',
        '-i',
        `sine=frequency=440:sample_rate=48000:duration=${duration}`,
        '-f',
        'lavfi',
        '-i',
        `sine=frequency=660:sample_rate=48000:duration=${duration}`,
        '-i',
        enPath,
        '-i',
        jaPath,
        '-map',
        '0:v:0',
        '-map',
        '1:a:0',
        '-map',
        '2:a:0',
        '-map',
        '3:s:0',
        '-map',
        '4:s:0',
        '-c:v',
        'libx264',
        '-preset',
        'ultrafast',
        '-crf',
        '28',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '96k',
        '-c:s',
        'copy',
        '-metadata:s:a:0',
        'language=jpn',
        '-metadata:s:a:0',
        'title=Japanese',
        '-metadata:s:a:1',
        'language=eng',
        '-metadata:s:a:1',
        'title=English',
        '-metadata:s:s:0',
        'language=eng',
        '-metadata:s:s:0',
        'title=English',
        '-metadata:s:s:1',
        'language=jpn',
        '-metadata:s:s:1',
        'title=Japanese',
        '-disposition:s:0',
        'default',
        '-disposition:s:1',
        '0',
        output,
      ],
      { timeoutMs: 120_000 },
    );
    const stat = await fs.stat(output);
    process.stdout.write(`Created sample MKV: ${output} (${stat.size} bytes, 720p, 2 audio tracks, 2 subtitle tracks)\n`);
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
}

main().catch((error) => {
  process.stderr.write(`Sample generation failed: ${errorMessage(error)}\n`);
  process.exit(1);
});
