import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { openDB } from 'idb';
import { Music2, Pause, Play, Repeat1, SkipForward, Trash2, Upload, Volume2 } from 'lucide-react';
import { toast } from 'sonner';

const defaultTrack = {
  id: 'van-su-nhu-y-lounge', title: 'Vạn Sự Như Ý', detail: 'Trúc Nhân · Premium Lounge · 4:03',
};
const popTracks = [
  defaultTrack,
  { id: 'xuan-go-cua', title: 'Xuân Gõ Cửa', detail: 'Pop funk · Trống hội · Kèn đồng' },
  { id: 'tet-cuoi-tuoi', title: 'Tết Cười Tươi', detail: 'Dance pop · Sáo trúc · Bộ gõ' },
];
const acousticTracks = [
  { id: 'loc-xuan', title: 'Lộc Xuân', detail: 'Đàn tranh · Sáo trúc · Dàn dây' },
  { id: 'mai-trong-gio', title: 'Mai Trong Gió', detail: 'Hòa tấu nhẹ nhàng' },
  { id: 'hoi-den-hoa', title: 'Hội Đèn Hoa', detail: 'Trống hội · Dàn dây' },
];

const tracks = [...popTracks, ...acousticTracks];

type Preferences = {
  enabled: boolean;
  volume: number;
  track: string;
  repeat: boolean;
  custom: { id: string; title: string }[];
};
const defaults: Preferences = { enabled: true, volume: 0.25, track: defaultTrack.id, repeat: true, custom: [] };

function readSettings(key: string): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (!saved || !Array.isArray(saved.custom)) return defaults;
    return {
      enabled: saved.enabled !== false,
      volume: Number.isFinite(saved.volume) ? Math.min(1, Math.max(0, saved.volume)) : defaults.volume,
      repeat: saved.repeat === true,
      track: saved.track,
      custom: saved.custom,
    };
  } catch { return defaults; }
}

async function musicStore() {
  return openDB('tutorflow-tet-music', 1, {
    upgrade(db) { db.createObjectStore('songs'); },
  });
}

function useTetMusic(uid: string, active: boolean) {
  const key = 'tutorflow_tet_music_' + uid;
  const [prefs, setPrefs] = useState(() => readSettings(key));
  const [status, setStatus] = useState<'paused' | 'loading' | 'playing' | 'blocked' | 'error'>('paused');
  const [busy, setBusy] = useState(false);
  const player = useRef<HTMLAudioElement>(null);
  const position = useRef({ id: '', time: 0 });
  const preset = tracks.find(t => t.id === prefs.track);
  const personal = prefs.custom.find(t => t.id === prefs.track);
  const selected = preset ?? personal ?? defaultTrack;
  const source = personal ? null : '/music/' + selected.id + '.mp3';
  const play = active && prefs.enabled;
  const update = (changes: Partial<Preferences>) => {
    setPrefs(prev => ({ ...prev, ...changes }));
  };

  useEffect(() => {
    if (prefs === defaults) return;
    try { localStorage.setItem(key, JSON.stringify(prefs)); }
    catch { toast.error('Trình duyệt không lưu được cài đặt nhạc.'); }
  }, [prefs, key]);

  useEffect(() => {
    if (player.current) player.current.volume = prefs.volume;
  }, [prefs.volume]);

  // Keep the same element across tracks and modal closes. Only fetch audio for the active theme.
  useEffect(() => {
    const audio = player.current!;
    if (!play) {
      setStatus('paused');
      return;
    }
    let disposed = false;
    let objectUrl: string | undefined;
    const removeListeners = () => {
      document.removeEventListener('click', retry);
      document.removeEventListener('keydown', retry);
    };
    function retry() {
      removeListeners();
      void start();
    }
    async function start() {
      try {
        await audio.play();
        if (!disposed) setStatus('playing');
      } catch (e) {
        if (disposed) return;
        if (e instanceof Error && e.name === 'NotAllowedError') {
          setStatus('blocked');
          document.addEventListener('click', retry);
          document.addEventListener('keydown', retry);
        } else setStatus('error');
      }
    }
    async function load() {
      setStatus('loading');
      if (source) {
        audio.src = source;
      } else {
        const db = await musicStore();
        const file = await db.get('songs', [uid, selected.id]).finally(() => db.close());
        if (disposed) return;
        if (!(file instanceof Blob)) throw new Error('Missing local track');
        objectUrl = URL.createObjectURL(file);
        audio.src = objectUrl;
      }
      if (position.current.id === selected.id && position.current.time > 0) {
        audio.currentTime = position.current.time;
      }
      await start();
    }
    void load().catch(() => { if (!disposed) setStatus('error'); });
    return () => {
      disposed = true;
      removeListeners();
      position.current = { id: selected.id, time: audio.ended ? 0 : audio.currentTime };
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [play, source, selected.id, uid]);

  function next() {
    const list = [...tracks, ...prefs.custom];
    const index = list.findIndex(t => t.id === selected.id);
    update({ track: list[(index + 1) % list.length].id, enabled: true });
  }

  async function addSong(file: File) {
    if (busy || prefs.custom.length >= 3) return;
    if (!file.size || file.size > 25 * 1024 * 1024 || !/\.(mp3|m4a|wav|ogg)$/i.test(file.name)) {
      toast.error('Chọn tệp MP3, M4A, WAV hoặc OGG tối đa 25 MB.');
      return;
    }
    setBusy(true);
    const probe = new Audio();
    const url = URL.createObjectURL(file);
    try {
      await new Promise<void>((resolve, reject) => {
        probe.onloadedmetadata = () => resolve();
        probe.onerror = () => reject(new Error('format'));
        probe.preload = 'metadata';
        probe.src = url;
      });
      const id = crypto.randomUUID();
      const db = await musicStore();
      await db.put('songs', file, [uid, id]).finally(() => db.close());
      const title = file.name.replace(/\.[^.]+$/, '');
      update({ custom: [...prefs.custom, { id, title }], track: id, enabled: true });
    } catch (e) {
      toast.error(e instanceof Error && e.message === 'format'
        ? 'Trình duyệt không phát được tệp này.' : 'Không lưu được nhạc. Hãy kiểm tra dung lượng trình duyệt.');
    } finally {
      URL.revokeObjectURL(url);
      setBusy(false);
    }
  }

  async function removeSong(id: string) {
    setBusy(true);
    try {
      const db = await musicStore();
      await db.delete('songs', [uid, id]).finally(() => db.close());
      update({ custom: prefs.custom.filter(t => t.id !== id), track: defaultTrack.id });
    } catch { toast.error('Không thể xóa bản nhạc khỏi trình duyệt.'); }
    finally { setBusy(false); }
  }

  return { prefs, status, selected, personal, player, busy, update, next, addSong, removeSong };
}

const MusicContext = createContext<ReturnType<typeof useTetMusic> | null>(null);

export function TetMusicProvider({ uid, active, children }: React.PropsWithChildren<{ uid: string; active: boolean }>) {
  const music = useTetMusic(uid, active);
  return (
    <MusicContext.Provider value={music}>
      <audio ref={music.player} preload="none" loop={music.prefs.repeat} onEnded={music.next} />
      {children}
    </MusicContext.Provider>
  );
}

export function TetMusicControls() {
  const music = useContext(MusicContext);
  if (!music) return null;
  const { prefs, status, selected, personal, busy, update, next, addSong, removeSong } = music;
  const waiting = status === 'blocked';
  const messages = {
    playing: 'Đang phát', loading: 'Đang tải…', paused: 'Đã tắt',
    blocked: 'Chạm để phát', error: 'Không phát được. Hãy chọn bài khác.',
  };
  return (
    <div className="mt-3 rounded-2xl border border-amber-200 bg-white/90 p-3 sm:p-4">
      <div className="flex items-center gap-2">
        <Music2 size={17} className="text-red-700" />
        <span className="font-black text-red-900">Nhạc nền Tết</span>
        <span className="ml-auto text-xs text-amber-900" aria-live="polite">{messages[status]}</span>
      </div>
      <div className="mt-3 flex gap-2 items-center">
        <button type="button" aria-label={waiting ? 'Phát nhạc Tết' : prefs.enabled ? 'Tắt nhạc Tết' : 'Bật nhạc Tết'}
          className="shrink-0 grid place-items-center size-10 rounded-full bg-red-800 text-amber-50 hover:bg-red-700 cursor-pointer"
          onClick={() => { if (!waiting) update({ enabled: !prefs.enabled }); }}>
          {prefs.enabled && !waiting ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
        </button>
        <div className="flex-1 min-w-0">
          <select aria-label="Chọn nhạc Tết" value={selected.id} disabled={busy}
            onChange={e => update({ track: e.target.value, enabled: true })}
            className="w-full truncate cursor-pointer font-black text-sm bg-transparent text-red-950">
            <optgroup label="Tết Pop">
              {popTracks.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
            </optgroup>
            <optgroup label="Nhạc xuân hòa tấu">
              {acousticTracks.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
            </optgroup>
            {prefs.custom.length > 0 && <optgroup label="Nhạc của bạn">
              {prefs.custom.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
            </optgroup>}
          </select>
          <p className="text-xs text-amber-900 font-medium truncate">
            {'detail' in selected ? selected.detail : 'Nhạc trên thiết bị này'}
          </p>
        </div>
        <button type="button" aria-label="Bài tiếp theo" onClick={next} disabled={busy}
          className="cursor-pointer p-2 text-red-800"><SkipForward size={17} /></button>
        <button type="button" aria-label="Lặp một bài" title="Lặp một bài" aria-pressed={prefs.repeat}
          onClick={() => update({ repeat: !prefs.repeat })}
          className="cursor-pointer rounded-xl p-2 text-amber-900 aria-pressed:bg-amber-200">
          <Repeat1 size={17} />
        </button>
      </div>
      <label className="mt-3 flex items-center gap-3 text-xs">
        <Volume2 size={17} />
        <input type="range" aria-label="Âm lượng nhạc Tết" min="0" max="100" value={Math.round(prefs.volume * 100)}
          onChange={e => update({volume: Number(e.target.value) / 100})}
          className="flex-1 min-w-0 accent-red-700 cursor-pointer" />
        <span className="w-9 text-right tabular-nums">{Math.round(prefs.volume * 100)}%</span>
      </label>
      <div className="mt-3 flex flex-wrap gap-2 items-center border-t border-amber-100 pt-3 text-xs">
        {prefs.custom.length < 3 && <label className="cursor-pointer flex items-center gap-2 rounded-lg bg-amber-100 px-3 py-2 focus-within:ring-2">
          <Upload size={14} />{busy ? 'Đang lưu…' : 'Thêm nhạc'}
          <input type="file" className="sr-only" disabled={busy} accept=".mp3,.m4a,.wav,.ogg" onChange={e => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void addSong(file);
          }} />
        </label>}
        {personal && <button type="button" className="cursor-pointer flex items-center gap-1 text-red-700 p-1"
          disabled={busy} onClick={() => void removeSong(personal.id)}>
          <Trash2 size={14} /> Gỡ bài
        </button>}
        <span className="font-medium text-amber-900">Lưu trong trình duyệt này · {prefs.custom.length}/3 bài riêng · 25 MB/bài</span>
      </div>
    </div>
  );
}
