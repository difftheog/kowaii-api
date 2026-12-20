import { runCommand } from '../../utils/process';

export interface ProbeStream {
  index: number;
  codec_type?: string;
  codec_name?: string;
  profile?: string;
  width?: number;
  height?: number;
  avg_frame_rate?: string;
  r_frame_rate?: string;
  bit_rate?: string;
  duration?: string;
  channels?: number;
  channel_layout?: string;
  level?: number;
  tags?: Record<string, string>;
  disposition?: Record<string, number>;
}

export interface RawProbeResult {
  streams: ProbeStream[];
  format: {
    duration?: string;
    bit_rate?: string;
    format_name?: string;
    tags?: Record<string, string>;
  };
}

export interface MediaVideoStream {
  streamIndex: number;
  codec: string;
  profile: string | null;
  width: number;
  height: number;
  fps: number;
  bitrate: number | null;
  level: number | null;
}

export interface MediaAudioStream {
  streamIndex: number;
  ordinal: number;
  codec: string;
  channels: number;
  languageTag: string | null;
  title: string | null;
  bitrate: number | null;
}

export interface MediaSubtitleStream {
  streamIndex: number;
  ordinal: number;
  codec: string;
  languageTag: string | null;
  title: string | null;
}

export interface MediaInfo {
  durationSeconds: number;
  bitrate: number | null;
  formatName: string;
  video: MediaVideoStream | null;
  audio: MediaAudioStream[];
  subtitles: MediaSubtitleStream[];
}

export interface ProbeRunner {
  probe(filePath: string): Promise<RawProbeResult>;
}

function parsePositiveNumber(value: string | undefined): number | null {
  if (value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function parseFrameRate(value: string | undefined): number {
  if (!value) return 0;
  const [numeratorText, denominatorText] = value.split('/');
  const numerator = Number(numeratorText);
  const denominator = denominatorText === undefined ? 1 : Number(denominatorText);
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || numerator <= 0 || denominator <= 0) return 0;
  return numerator / denominator;
}

export async function runFfprobeJson(
  filePath: string,
  ffprobePath: string,
  timeoutMs: number,
): Promise<RawProbeResult> {
  const result = await runCommand(
    ffprobePath,
    ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', filePath],
    { timeoutMs, maxStdoutChars: 8 * 1024 * 1024 },
  );
  let parsed: unknown;
  try {
    parsed = JSON.parse(result.stdout);
  } catch {
    throw new Error('FFprobe returned invalid JSON');
  }
  const candidate = parsed as Partial<RawProbeResult>;
  return {
    streams: Array.isArray(candidate.streams) ? candidate.streams : [],
    format: candidate.format ?? {},
  };
}

export class FfprobeRunner implements ProbeRunner {
  constructor(
    private readonly ffprobePath: string,
    private readonly timeoutMs: number,
  ) {}

  async probe(filePath: string): Promise<RawProbeResult> {
    return runFfprobeJson(filePath, this.ffprobePath, this.timeoutMs);
  }
}

export function summarizeProbe(raw: RawProbeResult): MediaInfo {
  const durationSeconds = parsePositiveNumber(raw.format.duration) ?? 0;
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    throw new Error('Could not determine a positive media duration with FFprobe');
  }
  const formatName = raw.format.format_name ?? 'unknown';
  const formatBitrate = parsePositiveNumber(raw.format.bit_rate);

  const videoStreams = raw.streams.filter(
    (stream) => stream.codec_type === 'video' && stream.disposition?.attached_pic !== 1,
  );
  const firstVideo = videoStreams[0] ?? null;
  let video: MediaVideoStream | null = null;
  if (firstVideo && firstVideo.width && firstVideo.height) {
    video = {
      streamIndex: firstVideo.index,
      codec: firstVideo.codec_name ?? 'unknown',
      profile: firstVideo.profile ?? null,
      width: firstVideo.width,
      height: firstVideo.height,
      fps: parseFrameRate(firstVideo.avg_frame_rate) || parseFrameRate(firstVideo.r_frame_rate) || 0,
      bitrate: parsePositiveNumber(firstVideo.bit_rate),
      level: typeof firstVideo.level === 'number' ? firstVideo.level : null,
    };
  }

  let audioOrdinal = 0;
  let subtitleOrdinal = 0;
  const audio: MediaAudioStream[] = [];
  const subtitles: MediaSubtitleStream[] = [];
  for (const stream of raw.streams) {
    const tags = stream.tags ?? {};
    if (stream.codec_type === 'audio') {
      audio.push({
        streamIndex: stream.index,
        ordinal: audioOrdinal,
        codec: stream.codec_name ?? 'unknown',
        channels: stream.channels ?? 2,
        languageTag: tags.language ?? tags.LANGUAGE ?? null,
        title: tags.title ?? tags.TITLE ?? null,
        bitrate: parsePositiveNumber(stream.bit_rate),
      });
      audioOrdinal += 1;
    } else if (stream.codec_type === 'subtitle') {
      subtitles.push({
        streamIndex: stream.index,
        ordinal: subtitleOrdinal,
        codec: stream.codec_name ?? 'unknown',
        languageTag: tags.language ?? tags.LANGUAGE ?? null,
        title: tags.title ?? tags.TITLE ?? null,
      });
      subtitleOrdinal += 1;
    }
  }

  return { durationSeconds, bitrate: formatBitrate, formatName, video, audio, subtitles };
}

export function parseFractionalFrameRate(value: string | undefined): number {
  return parseFrameRate(value);
}
