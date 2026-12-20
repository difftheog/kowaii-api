import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildMasterPlaylist,
  estimateBandwidthBps,
  parseBitrateToBps,
  validateMasterPlaylistFile,
  validateMediaPlaylistFile,
  validateWebVtt,
} from '../src/modules/transcoding/hls';
import { formatVttTimestamp, h264CodecString } from '../src/modules/transcoding/encoders';

const tempDirs: string[] = [];

async function tempDir(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'kowaii-hls-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

async function writeValidEpisode(dir: string): Promise<void> {
  await fs.mkdir(path.join(dir, '360p'), { recursive: true });
  await fs.mkdir(path.join(dir, 'audio', 'ja-1'), { recursive: true });
  await fs.writeFile(path.join(dir, '360p', 'segment_000.ts'), Buffer.alloc(1000, 1));
  await fs.writeFile(path.join(dir, 'audio', 'ja-1', 'segment_000.ts'), Buffer.alloc(500, 2));
  await fs.writeFile(
    path.join(dir, '360p', 'index.m3u8'),
    '#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:2\n#EXT-X-MEDIA-SEQUENCE:0\n#EXT-X-PLAYLIST-TYPE:VOD\n#EXTINF:2.000000,\nsegment_000.ts\n#EXT-X-ENDLIST\n',
  );
  await fs.writeFile(
    path.join(dir, 'audio', 'ja-1', 'index.m3u8'),
    '#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:2\n#EXT-X-MEDIA-SEQUENCE:0\n#EXT-X-PLAYLIST-TYPE:VOD\n#EXTINF:2.000000,\nsegment_000.ts\n#EXT-X-ENDLIST\n',
  );
  const master = buildMasterPlaylist({
    renditions: [
      { quality: '360p', width: 640, height: 360, bandwidth: 900000, codecs: 'avc1.64001e,mp4a.40.2', playlistUri: '360p/index.m3u8' },
    ],
    audio: [{ id: 'ja-1', label: 'Japanese', language: 'ja', default: true, channels: 2, playlistUri: 'audio/ja-1/index.m3u8' }],
  });
  await fs.writeFile(path.join(dir, 'master.m3u8'), master);
}

describe('master playlist builder', () => {
  it('builds a valid adaptive master with audio groups', () => {
    const master = buildMasterPlaylist({
      renditions: [
        { quality: '360p', width: 640, height: 360, bandwidth: 700000, codecs: 'avc1.64001e,mp4a.40.2', playlistUri: '360p/index.m3u8' },
        { quality: '720p', width: 1280, height: 720, bandwidth: 2500000, codecs: 'avc1.64001f,mp4a.40.2', playlistUri: '720p/index.m3u8' },
      ],
      audio: [
        { id: 'ja-1', label: 'Japanese', language: 'ja', default: true, channels: 2, playlistUri: 'audio/ja-1/index.m3u8' },
        { id: 'en-2', label: 'English', language: 'en', default: false, channels: 2, playlistUri: 'audio/en-2/index.m3u8' },
      ],
    });
    const lines = master.trim().split('\n');
    expect(lines[0]).toBe('#EXTM3U');
    expect(master).toContain('#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="audio",NAME="Japanese",LANGUAGE="ja",DEFAULT=YES,AUTOSELECT=YES,CHANNELS="2",URI="audio/ja-1/index.m3u8"');
    expect(master).toContain('#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="audio",NAME="English",LANGUAGE="en",DEFAULT=NO,AUTOSELECT=YES,CHANNELS="2",URI="audio/en-2/index.m3u8"');
    expect(master).toContain('#EXT-X-STREAM-INF:BANDWIDTH=700000,AVERAGE-BANDWIDTH=700000,RESOLUTION=640x360,CODECS="avc1.64001e,mp4a.40.2",AUDIO="audio"\n360p/index.m3u8');
    expect(master).toContain('RESOLUTION=1280x720');
    expect(master.endsWith('\n')).toBe(true);
  });

  it('omits AUDIO attributes when there are no audio renditions', () => {
    const master = buildMasterPlaylist({
      renditions: [{ quality: '360p', width: 640, height: 360, bandwidth: 700000, codecs: 'avc1.64001e', playlistUri: '360p/index.m3u8' }],
      audio: [],
    });
    expect(master).not.toContain('#EXT-X-MEDIA');
    expect(master).not.toContain('AUDIO="audio"');
  });

  it('escapes unsafe attribute characters', () => {
    const master = buildMasterPlaylist({
      renditions: [{ quality: '360p', width: 640, height: 360, bandwidth: 1, codecs: 'avc1.64001e', playlistUri: '360p/index.m3u8' }],
      audio: [{ id: 'en-1', label: 'English "Dub"\nTrack', language: 'en', default: true, channels: 2, playlistUri: 'audio/en-1/index.m3u8' }],
    });
    expect(master).toContain('NAME="English Dub Track"');
    expect(master).not.toContain('\nTrack');
  });

  it('refuses to build without renditions', () => {
    expect(() => buildMasterPlaylist({ renditions: [], audio: [] })).toThrow(/without renditions/);
  });
});

describe('playlist and WebVTT validation', () => {
  it('accepts a valid master and referenced media playlists', async () => {
    const dir = await tempDir();
    await writeValidEpisode(dir);
    const result = await validateMasterPlaylistFile(path.join(dir, 'master.m3u8'));
    expect(result.variantPlaylists).toEqual(['360p/index.m3u8']);
    expect(result.audioPlaylists).toEqual(['audio/ja-1/index.m3u8']);
    const summary = await validateMediaPlaylistFile(path.join(dir, '360p', 'index.m3u8'));
    expect(summary).toMatchObject({ segmentCount: 1, durationSeconds: 2, totalBytes: 1000 });
  });

  it('rejects traversal in a media playlist segment reference', async () => {
    const dir = await tempDir();
    await writeValidEpisode(dir);
    await fs.writeFile(path.join(dir, '360p', 'index.m3u8'), '#EXTM3U\n#EXT-X-TARGETDURATION:2\n#EXTINF:2.0,\n../master.m3u8\n#EXT-X-ENDLIST\n');
    await expect(validateMediaPlaylistFile(path.join(dir, '360p', 'index.m3u8'))).rejects.toThrow(/unsafe segment/);
  });

  it('rejects missing segments and non-VOD playlists', async () => {
    const dir = await tempDir();
    await writeValidEpisode(dir);
    await fs.writeFile(path.join(dir, '360p', 'index.m3u8'), '#EXTM3U\n#EXT-X-TARGETDURATION:2\n#EXTINF:2.0,\nmissing.ts\n#EXT-X-ENDLIST\n');
    await expect(validateMediaPlaylistFile(path.join(dir, '360p', 'index.m3u8'))).rejects.toThrow();
    await fs.writeFile(path.join(dir, '360p', 'index.m3u8'), '#EXTM3U\n#EXT-X-TARGETDURATION:2\n#EXTINF:2.0,\nsegment_000.ts\n');
    await expect(validateMediaPlaylistFile(path.join(dir, '360p', 'index.m3u8'))).rejects.toThrow(/not VOD/);
  });

  it('rejects master playlists with absolute or missing references', async () => {
    const dir = await tempDir();
    await writeValidEpisode(dir);
    await fs.writeFile(path.join(dir, 'master.m3u8'), '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1\nevil/../../x.m3u8\n');
    await expect(validateMasterPlaylistFile(path.join(dir, 'master.m3u8'))).rejects.toThrow(/relative and safe/);
    await fs.writeFile(path.join(dir, 'master.m3u8'), '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1\nmissing/index.m3u8\n');
    await expect(validateMasterPlaylistFile(path.join(dir, 'master.m3u8'))).rejects.toThrow();
  });

  it('validates WebVTT headers/cues and storyboard references', async () => {
    const dir = await tempDir();
    const plain = path.join(dir, 'en.vtt');
    await fs.writeFile(plain, 'WEBVTT\n\n00:00:00.000 --> 00:00:01.000\nHello\n');
    await expect(validateWebVtt(plain)).resolves.toBeUndefined();
    await fs.writeFile(plain, 'not a subtitle');
    await expect(validateWebVtt(plain)).rejects.toThrow(/WEBVTT/);

    const storyboard = path.join(dir, 'storyboard.vtt');
    await fs.writeFile(path.join(dir, 'sprite_000.jpg'), Buffer.from([0xff, 0xd8, 0xff]));
    await fs.writeFile(storyboard, 'WEBVTT\n\n00:00:00.000 --> 00:00:10.000\nsprite_000.jpg#xywh=0,0,320,180\n');
    await expect(validateWebVtt(storyboard, true)).resolves.toBeUndefined();
    await fs.writeFile(storyboard, 'WEBVTT\n\n00:00:00.000 --> 00:00:10.000\nsprite_404.jpg#xywh=0,0,320,180\n');
    await expect(validateWebVtt(storyboard, true)).rejects.toThrow();
  });
});

describe('codec/bitrate/timestamp helpers', () => {
  it('converts FFprobe H.264 profile/level to RFC 6381 codec strings', () => {
    expect(h264CodecString({ profile: 'High', level: 31 })).toBe('avc1.64001f');
    expect(h264CodecString({ profile: 'Main', level: 40 })).toBe('avc1.4d0028');
    expect(h264CodecString({ profile: 'Constrained Baseline', level: 30 })).toBe('avc1.42401e');
  });

  it('parses bitrate strings and estimates bandwidth', () => {
    expect(parseBitrateToBps('128k')).toBe(128000);
    expect(parseBitrateToBps('1M')).toBe(1000000);
    expect(parseBitrateToBps('64000')).toBe(64000);
    expect(estimateBandwidthBps(1_000_000, 10)).toBe(800000);
    expect(estimateBandwidthBps(0, 10)).toBe(0);
  });

  it('formats WebVTT timestamps', () => {
    expect(formatVttTimestamp(0)).toBe('00:00:00.000');
    expect(formatVttTimestamp(65.5)).toBe('00:01:05.500');
    expect(formatVttTimestamp(3661.9996)).toBe('01:01:02.000');
  });
});