import { runCommand } from '../../utils/process';
import type { ProbeStream } from './ffprobe';

export type EncoderKind = 'libx264' | 'h264_nvenc' | 'h264_qsv' | 'h264_vaapi';

export interface EncoderSelection {
  kind: EncoderKind;
  hardware: boolean;
  name: string;
}

export interface VideoEncodeOptions {
  height: number;
  crf: number;
  preset: string;
  maxrate: string | null;
  bufsize: string | null;
}

export interface VideoEncodeArgs {
  inputArgs: string[];
  filterArgs: string[];
  codecArgs: string[];
}

export interface EncoderDetectorConfig {
  ffmpegPath: string;
  hwaccel: 'auto' | 'none' | 'nvenc' | 'qsv' | 'vaapi';
  ffmpegTimeoutMs: number;
}

const VAAPI_DEVICE = '/dev/dri/renderD128';

const DETECTION_COMMANDS: Record<'nvenc' | 'qsv' | 'vaapi', { kind: EncoderKind; args: string[] }> = {
  nvenc: {
    kind: 'h264_nvenc',
    args: [
      '-hide_banner',
      '-loglevel',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=c=black:s=256x256:r=25:d=1',
      '-c:v',
      'h264_nvenc',
      '-f',
      'null',
      '-',
    ],
  },
  qsv: {
    kind: 'h264_qsv',
    args: [
      '-hide_banner',
      '-loglevel',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=c=black:s=256x256:r=25:d=1',
      '-c:v',
      'h264_qsv',
      '-f',
      'null',
      '-',
    ],
  },
  vaapi: {
    kind: 'h264_vaapi',
    args: [
      '-hide_banner',
      '-loglevel',
      'error',
      '-vaapi_device',
      VAAPI_DEVICE,
      '-f',
      'lavfi',
      '-i',
      'color=c=black:s=256x256:r=25:d=1',
      '-vf',
      'format=nv12,hwupload',
      '-c:v',
      'h264_vaapi',
      '-f',
      'null',
      '-',
    ],
  },
};

export function buildVideoEncodeArgs(kind: EncoderKind, options: VideoEncodeOptions): VideoEncodeArgs {
  const rateArgs = [
    ...(options.maxrate ? ['-maxrate', options.maxrate] : []),
    ...(options.bufsize ? ['-bufsize', options.bufsize] : []),
  ];
  switch (kind) {
    case 'libx264':
      return {
        inputArgs: [],
        filterArgs: ['-vf', `scale=-2:${options.height}:flags=lanczos`],
        codecArgs: [
          '-c:v',
          'libx264',
          '-preset',
          options.preset,
          '-crf',
          String(options.crf),
          '-profile:v',
          'high',
          '-pix_fmt',
          'yuv420p',
          ...rateArgs,
        ],
      };
    case 'h264_nvenc':
      return {
        inputArgs: [],
        filterArgs: ['-vf', `scale=-2:${options.height}:flags=lanczos`],
        codecArgs: [
          '-c:v',
          'h264_nvenc',
          '-preset',
          'p4',
          '-tune',
          'hq',
          '-rc',
          'vbr',
          '-cq',
          String(options.crf),
          '-b:v',
          '0',
          '-profile:v',
          'high',
          '-pix_fmt',
          'yuv420p',
          ...rateArgs,
        ],
      };
    case 'h264_qsv':
      return {
        inputArgs: [],
        filterArgs: ['-vf', `scale=-2:${options.height}:flags=lanczos`],
        codecArgs: [
          '-c:v',
          'h264_qsv',
          '-preset',
          'medium',
          '-global_quality',
          String(options.crf),
          '-profile:v',
          'high',
          '-pix_fmt',
          'nv12',
          ...rateArgs,
        ],
      };
    case 'h264_vaapi':
      return {
        inputArgs: ['-vaapi_device', VAAPI_DEVICE],
        filterArgs: ['-vf', `format=nv12,hwupload,scale_vaapi=w=-2:h=${options.height}:format=nv12`],
        codecArgs: ['-c:v', 'h264_vaapi', '-qp', String(options.crf), '-profile:v', 'high', ...rateArgs],
      };
  }
}

/**
 * Detect a usable H.264 encoder by running a tiny real encode. Hardware is
 * selected only if that probe succeeds; CPU libx264 is always the fallback.
 */
export async function detectEncoder(
  config: EncoderDetectorConfig,
  onWarning?: (message: string) => void,
): Promise<EncoderSelection> {
  const cpu: EncoderSelection = { kind: 'libx264', hardware: false, name: 'libx264 (CPU)' };
  if (config.hwaccel === 'none') return cpu;

  const candidates: Array<'nvenc' | 'qsv' | 'vaapi'> =
    config.hwaccel === 'auto' ? ['nvenc', 'qsv', 'vaapi'] : [config.hwaccel];

  for (const candidate of candidates) {
    const test = DETECTION_COMMANDS[candidate];
    try {
      await runCommand(config.ffmpegPath, test.args, {
        timeoutMs: Math.min(config.ffmpegTimeoutMs, 60_000),
        maxStderrChars: 4096,
      });
      return { kind: test.kind, hardware: true, name: `${test.kind} (hardware)` };
    } catch (error) {
      if (config.hwaccel !== 'auto') {
        const detail = error instanceof Error ? error.message : String(error);
        onWarning?.(`Requested hardware encoder ${candidate} is unavailable; falling back to libx264: ${detail}`);
      }
    }
  }
  return cpu;
}

const PROFILE_IDS: Record<string, number> = {
  'constrained baseline': 66,
  baseline: 66,
  main: 77,
  'high 10': 110,
  high: 100,
  'high 4:2:2': 122,
  'high 4:4:4 predictive': 244,
};

/**
 * Convert an FFprobe H.264 stream description into an RFC 6381 codec string
 * suitable for EXT-X-STREAM-INF CODECS.
 */
export function h264CodecString(stream: Pick<ProbeStream, 'profile' | 'level'>): string {
  const profileName = (stream.profile ?? 'High').trim().toLowerCase();
  const profileId = PROFILE_IDS[profileName] ?? 100;
  const constraint = profileName === 'constrained baseline' ? '40' : '00';
  const level = typeof stream.level === 'number' && stream.level > 0 ? Math.min(255, Math.round(stream.level)) : 40;
  return `avc1.${profileId.toString(16).padStart(2, '0')}${constraint}${level.toString(16).padStart(2, '0')}`;
}

export function formatVttTimestamp(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const milliseconds = Math.round((clamped - Math.floor(clamped)) * 1000);
  let seconds = Math.floor(clamped);
  if (milliseconds === 1000) seconds += 1;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const ms = milliseconds === 1000 ? 0 : milliseconds;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}
