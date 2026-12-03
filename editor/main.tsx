import {T, LangSwitch, langCss} from './i18n';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Player, PlayerRef, setTempo, TEMPO_MIN, TEMPO_MAX} from '../runtime';
import {Content, SceneContent, sceneStarts, totalFrames} from './types';
import {Ask, askCss} from './Ask';
import {Rebuild, RebuildState, rebuildCss} from './Rebuild';
import {Handout, HandoutState, handoutCss} from './Handout';
import {Narration, narrationCss} from './Narration';
import {floatCss} from './float';
import {Create, createCss} from './Create';
import {DesignPanel, designCss} from './Design';
import type {DesignCurrent} from './Design';
import {Slides, slidesCss} from './Slides';
import {AgentSettings, agentSettingsCss} from './AgentSettings';
import {Ink, inkCss} from './Ink';

const css = `
*{box-sizing:border-box}
body{margin:0;background:#0a0d18;color:#e8ecf8;font:14px -apple-system,BlinkMacSystemFont,"Helvetica Neue",sans-serif}
.app{display:flex;height:100vh}
.stage{flex:1;min-width:0;display:flex;flex-direction:column;padding:16px;gap:12px}
.screen{position:relative;background:#000;border-radius:10px;overflow:hidden;aspect-ratio:16/9;max-height:calc(100vh - 150px);cursor:pointer;align-self:center;width:100%}
.screen:fullscreen{border-radius:0;max-height:none;aspect-ratio:auto;width:100vw;height:100vh}
.screen:fullscreen.idle{cursor:none}
.run-dot{position:absolute;top:14px;right:14px;opacity:.6;pointer-events:none;z-index:5}
.screen:fullscreen .run-dot{top:22px;right:22px}
.screen,.screen *{user-select:text;-webkit-user-select:text}
.screen ::selection{background:rgba(255,176,32,.55);color:#fff}
.bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
button{background:#1b2442;color:#e8ecf8;border:1px solid #2e3a63;border-radius:8px;padding:8px 12px;font:inherit;cursor:pointer}
button:hover{background:#26315a}
button.primary{background:#8b6cff;border-color:#8b6cff;color:#fff;font-weight:600}
.info{color:#9aa6c7;margin-left:auto;font-variant-numeric:tabular-nums;min-width:31em;text-align:right;white-space:nowrap}
.bar .primary{min-width:9.5em}
.bar button{white-space:nowrap}
.bar .fix-stop{width:10.5em}
.bar .fix-rb{width:11em}
.tlrow{display:flex;gap:8px}
.tl{position:relative;height:34px;display:flex;border-radius:8px;overflow:hidden;cursor:pointer;background:#151c33;min-width:0}
.tl.ov{flex:3 1 0}
.tl.det{flex:1 1 0}
.tl .seg{text-align:center;padding:9px 1px}
.tl.ov .seg{position:relative;overflow:visible;padding:0}
.tl.ov .seg span{position:absolute;left:50%;top:10px;font-size:10px;transform:translateX(-50%);pointer-events:none}
.tl.ov .seg.cur span{color:#fff;font-weight:600}
.seg{text-overflow:ellipsis}
.seg{border-right:1px solid #0a0d18;font-size:11px;color:#9aa6c7;padding:9px 4px;white-space:nowrap;overflow:hidden}
.seg.cur{background:#26315a;color:#fff}
.skip{position:absolute;top:0;height:100%;pointer-events:none;background:repeating-linear-gradient(135deg,rgba(10,13,24,.7) 0 4px,rgba(255,176,32,.18) 4px 8px)}
.sections{display:flex;flex-direction:column;gap:2px;margin:4px 0 10px}
.sec-row{display:flex;align-items:center;gap:8px;padding:4px 8px;border-radius:6px;background:#151c33;font-size:12px;cursor:pointer}
.sec-row.cur{background:#26315a}
.sec-row.skipped .sec-text{opacity:.5;text-decoration:line-through}
.sec-nr{color:#9aa6c7;min-width:1.4em;text-align:right;font-variant-numeric:tabular-nums}
.sec-range{color:#5d6a92;font-variant-numeric:tabular-nums;white-space:nowrap}
.sec-text{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#c9d1ec}
.sec-row label{display:flex;align-items:center;gap:4px;margin:0;color:#9aa6c7;white-space:nowrap;cursor:pointer}
.tick{position:absolute;top:0;width:2px;height:100%;background:#ffb020;pointer-events:none}
.head{position:absolute;top:0;width:2px;height:100%;background:#fff;pointer-events:none}
.panel{width:430px;flex-shrink:0;border-left:1px solid #2e3a63;background:#11162a;overflow-y:auto;padding:16px}
.panel h2{font-size:16px;margin:0 0 4px}
.panel details.ablauf>summary{font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#8b6cff;margin:20px 0 8px;cursor:pointer;font-weight:700}.panel h3{font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#8b6cff;margin:20px 0 8px}
label{display:block;color:#9aa6c7;font-size:12px;margin:10px 0 4px}
textarea,input{width:100%;background:#0a0d18;color:#e8ecf8;border:1px solid #2e3a63;border-radius:8px;padding:8px;font:inherit;resize:vertical}
textarea:focus,input:focus{outline:none;border-color:#8b6cff}
.cap{display:flex;gap:8px;margin-bottom:8px}
.cap input{width:74px;flex-shrink:0;height:36px}
.hint{color:#9aa6c7;font-size:12px;line-height:1.5}
label.chk{display:flex;align-items:center;gap:8px;cursor:pointer;color:#c9d1ec;font-size:13px;margin-top:10px}
label.chk input{width:auto;margin:0;accent-color:#8b6cff}
.pres{margin-bottom:18px;padding-bottom:14px;border-bottom:1px solid #2e3a63}
.pres label{margin-top:0}
.pres-rm{margin-top:8px;margin-right:6px;padding:5px 10px;font-size:12px}
select{width:100%;background:#0a0d18;color:#e8ecf8;border:1px solid #2e3a63;border-radius:8px;padding:8px;font:inherit}
.pres-rm.on{border-color:#8b6cff;color:#fff}
.pres-aibox{margin-top:8px;padding:10px 12px;border:1px solid #2e3a63;border-radius:10px;background:#0d1224}
.pres-err{color:#f87171;font-size:12px;margin-top:6px;line-height:1.4}
.start h2{margin:0}
.start-lead{color:#c9d1ec;line-height:1.5;margin:10px 0 22px}
.start section{border:1px solid #2e3a63;border-radius:12px;padding:14px 16px 16px;margin-bottom:14px;background:#0d1224}
.start h3{display:flex;align-items:center;gap:10px;margin:0 0 4px;font-size:15px}
.start h3 b{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:11px;background:#8b6cff;color:#0b1020;font-size:12px}
.start .hint{margin:0 0 10px}
.start-or{color:#7d89ad;font-size:12px;text-align:center;margin:10px 0}
.start-create{width:100%;padding:9px 12px}
.libs{margin-top:22px;padding-top:10px;border-top:1px solid #2e3a63;font-size:12px;color:#7d89ad}
.libs summary{cursor:pointer}
.libs-row{display:flex;gap:8px;margin-top:6px;line-height:1.45}
.libs-k{flex:none;width:7.5em;color:#5d6a92}
.libs-warn{color:#ffb020}
.libs-hint{margin-top:6px;color:#5d6a92}
.libs.vers,.libs.design,.libs.export{margin-top:10px}
.tempo-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.tempo-row input{width:4.5em;flex:none}.tempo-row button{padding:3px 8px;font-size:12px}.tempo-row button.on{outline:1px solid #8b6cff}.tempo-row button.tempo-all{background:none;border:0;padding:0 2px;margin-left:4px;color:#a99bff;font-size:11px;text-decoration:underline;cursor:pointer;outline:none}.tempo-hint{margin:4px 0 10px}.sec-del{flex:none;margin-left:2px;padding:0 6px;font-size:11px;line-height:18px;background:transparent;border:none;color:#5d6a92;cursor:pointer}.sec-del:hover{color:#f87171}.libs.numbers{margin:6px 0 10px}.jumps-row{display:flex;align-items:center;gap:10px;margin:2px 0 6px}.jumps-row button{flex:none}.export-per{display:flex;align-items:center;gap:14px;margin-top:8px}.export-per label{display:flex;align-items:center;gap:5px;cursor:pointer;white-space:nowrap}.export-row{display:flex;align-items:center;gap:10px;margin-top:8px;line-height:1.35}
.export-row button{flex:none;min-width:9.5em}
.export-gif{margin:2px 0 4px calc(9.5em + 10px)}
.export-sep{border-top:1px dashed #3a4670;margin:12px 0 4px}
.voice-row{display:flex;gap:8px;align-items:center;margin:6px 0 2px;font-size:12px;color:#9aa6c7}
.voice-row select{width:auto;flex:1;min-width:0;font-size:12px;padding:2px 4px}
.warn-text{color:#ffb020}
.narr-sec{font-size:11px;color:#9aa6c7;margin:8px 0 3px}
.export-gif label.chk{margin-top:6px}
.export-gif button.linkish{background:none;border:0;padding:0;margin:0;color:#a99bff;font-size:12px;cursor:pointer;text-decoration:underline;min-width:0}
.vers-row{display:flex;align-items:center;gap:8px;margin-top:5px}
.vers-when{flex:none;width:7.5em;color:#5d6a92;font-variant-numeric:tabular-nums}
.vers-what{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vers-row button{flex:none;font-size:11px;padding:2px 8px}
.lic-note{border-left:3px solid #ffb020;background:#1f1a0d;color:#ffd27a;padding:8px 12px;border-radius:0 8px 8px 0;font-size:13px;line-height:1.45}
@keyframes jobspin{to{transform:rotate(360deg)}}
.job{position:fixed;left:16px;bottom:16px;z-index:40;display:flex;align-items:center;gap:8px;max-width:min(560px,60vw);
  background:#1b2442;border:2px solid #ffb020;border-radius:999px;padding:8px 14px;box-shadow:0 8px 30px rgba(0,0,0,.6);white-space:nowrap;font-variant-numeric:tabular-nums}
.job-spin{width:14px;height:14px;border-radius:50%;border:2px solid #ffb020;border-top-color:transparent;animation:jobspin 1s linear infinite;flex-shrink:0}
.job-step{color:#9aa6c7;font-family:ui-monospace,Menlo,monospace;font-size:12px;overflow:hidden;text-overflow:ellipsis;min-width:0}
.job-done{border-color:#34d399}
.job-x{margin-left:6px;color:#9aa6c7;padding:0 4px}
kbd{background:#1b2442;border:1px solid #2e3a63;border-radius:4px;padding:1px 5px;font:inherit;font-size:11px}
`;

const AGENTS = {claude: 'Claude Code', codex: 'OpenAI Codex', custom: 'Custom (.env)', gemini: 'Gemini (Antigravity)'} as const;
type Presentation = {
  current: string;
  title: string;
  path: string;
  videoUrl: string;
  licenses?: {name: string; version: string; license: string}[];
  packages?: {name: string; version: string; license: string; free: boolean}[];
  builtins?: string[];
  specs?: {file: string; title: string}[];
  versions?: {id: string; time: number; kind: string; instruction: string; scene: string}[];
  design?: DesignCurrent;
  agent?: 'claude' | 'codex' | 'custom' | 'gemini';
  agents?: {claude: boolean; codex: boolean; custom: boolean; gemini: boolean};
  list: {dir: string; title: string; path: string; linked: boolean}[];
  error?: string;
};

const Area: React.FC<{value: string; onChange: (v: string) => void; rows?: number; placeholder?: string}> = ({
  value,
  onChange,
  rows,
  placeholder,
}) => (
  <textarea
    value={value}
    placeholder={placeholder}
    rows={rows ?? Math.max(1, Math.ceil(value.length / 48))}
    onChange={(e) => onChange(e.target.value)}
  />
);

const App: React.FC = () => {
  const [content, setContent] = useState<Content | null>(null);
  // The slides (Video.tsx) come from the chosen content folder and are loaded at runtime.
  const [pres, setPres] = useState<Presentation | null>(null);
  const [Video, setVideo] = useState<React.FC<{content: Content}> | null>(null);
  const [presError, setPresError] = useState('');
  const [aiOpen, setAiOpen] = useState(false);
  const [inking, setInking] = useState(false);
  const stopInk = useCallback(() => setInking(false), []);
  useEffect(() => {
    fetch('/api/presentation')
      .then((r) => r.json())
      .then(async (p: Presentation) => {
        setPres(p);
        if (!p.videoUrl) return; // no presentation chosen yet
        const mod = await import(/* @vite-ignore */ p.videoUrl);
        if (typeof mod.Video !== 'function') throw new Error(T.noVideoExport);
        setVideo(() => mod.Video);
      })
      .catch((e) => setPresError(String(e?.message ?? e)));
  }, []);
  const switchTo = useCallback(async (body: object) => {
    setPresError('');
    const r = await fetch('/api/presentation', {method: 'POST', body: JSON.stringify(body)});
    const p: Presentation = await r.json();
    if (p.error) return setPresError(p.error);
    if (p.current !== pres?.current) location.reload();
    else setPres(p);
  }, [pres]);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [saved, setSaved] = useState(T.loaded);
  const [asking, setAsking] = useState(false);
  const [rebuilding, setRebuilding] = useState(false);
  // "Handout (A4)": window with instructions for the AI; the job runs on the server like a rebuild
  const [handingOut, setHandingOut] = useState(false);
  const [handoutExists, setHandoutExists] = useState(false);
  // "Generate spoken text": window with instructions; the job runs on the server like a rebuild
  const [narrating, setNarrating] = useState(false);
  const [rbDraft, setRbDraft] = useState<{text: string; n: number} | null>(null);
  type ExportState = {running: boolean; progress: number; file: string; error: string; phase?: string};
  const [exports, setExports] = useState<{pdf?: ExportState; pptx?: ExportState; mp4?: ExportState}>({});
  // video with sound: on or off (remembered in this browser) and the voices (stimmen/*.json for Qwen3-TTS, Piper)
  const [withSound, setWithSound] = useState(() => {
    try {
      return localStorage.getItem('export-ton') !== '0';
    } catch {
      return true;
    }
  });
  const [voices, setVoices] = useState<{voices: {id: string; name: string; ready: boolean}[]; current: string; use: string} | null>(null);
  const loadVoices = useCallback(() => {
    fetch('/api/voices')
      .then((r) => r.json())
      .then(setVoices)
      .catch(() => setVoices(null));
  }, []);
  // one page/slide per stop or only per scene (its final state); remembered in this browser
  const [perScene, setPerScene] = useState(() => {
    try {
      return localStorage.getItem('export-per') === 'scene';
    } catch {
      return false;
    }
  });
  const choosePer = (scene: boolean) => {
    setPerScene(scene);
    try {
      localStorage.setItem('export-per', scene ? 'scene' : 'stop');
    } catch {}
  };
  // follows a running export until it ends, then opens (or downloads) the result
  const followExport = useCallback(async (kind: 'pdf' | 'pptx' | 'mp4', st: ExportState) => {
    const set = (x: ExportState) => setExports((e) => ({...e, [kind]: x}));
    set(st);
    while (st.running) {
      await new Promise((r) => setTimeout(r, 1000));
      st = await fetch(`/api/${kind}`)
        .then((r) => r.json())
        .catch(() => st); // the server is restarting: ask again
      set(st);
    }
    if (st.error) window.alert(T.exportFailed({pdf: 'PDF', pptx: 'PowerPoint', mp4: 'Video'}[kind], st.error));
    else if (st.file && kind !== 'pptx') window.open(`/api/${kind}/file?v=${Date.now()}`, '_blank');
    else if (st.file) window.location.href = '/api/pptx/file'; // a download, the page stays
  }, []);
  const exportAs = useCallback(async (kind: 'pdf' | 'pptx' | 'mp4') => {
    if (exports[kind]?.running) return;
    const query = kind === 'mp4' ? (withSound ? '?ton=1' : '') : perScene ? '?per=scene' : '';
    const st: ExportState = await fetch(`/api/${kind}${query}`, {method: 'POST'}).then((r) => (r.ok ? r.json() : r.text().then((t) => ({running: false, progress: 0, file: '', error: t}))));
    await followExport(kind, st);
  }, [exports, perScene, withSound, followExport]);
  // an export still running after the page was reloaded (a video takes long): show its progress again
  useEffect(() => {
    for (const kind of ['pdf', 'pptx', 'mp4'] as const)
      fetch(`/api/${kind}`)
        .then((r) => r.json())
        .then((st: ExportState) => {
          if (st.running) followExport(kind, st);
        })
        .catch(() => {});
  }, [followExport]);
  // "Check jumps": sections in which only new text appears get the jump (server: scripts/spruenge.mjs)
  const [jumps, setJumps] = useState<{running: boolean; progress: number; error: string; count: number} | null>(null);
  const checkJumps = useCallback(async () => {
    let st = await fetch('/api/jumps', {method: 'POST'}).then((r) => r.json());
    setJumps(st);
    while (st.running) {
      await new Promise((r) => setTimeout(r, 1000));
      st = await fetch('/api/jumps').then((r) => r.json());
      setJumps(st);
    }
    // the server wrote content.json: take it over, so the editor does not write the old state back
    dirty.current = false;
    restorePending.current = true;
    fetch('/api/content')
      .then((r) => r.json())
      .then(setContent);
  }, []);
  const [ablaufOpen, setAblaufOpen] = useState(() => {
    try {
      return localStorage.getItem('ablauf-open') === '1';
    } catch {
      return false;
    }
  });
  const [creating, setCreating] = useState(false);
  const creatingRef = useRef(false);
  creatingRef.current = creating;
  const [rb, setRb] = useState<RebuildState | null>(null);
  // Which finished create job has already been acknowledged (start time as id).
  const [seen, setSeen] = useState(() => {
    try {
      return localStorage.getItem('create-seen') ?? '';
    } catch {
      return '';
    }
  });
  const markSeen = useCallback(() => {
    const v = String(rb?.startedAt ?? '');
    setSeen(v);
    try {
      localStorage.setItem('create-seen', v);
    } catch {
      // not remembered
    }
  }, [rb]);
  const createDone = rb?.kind === 'create' && !rb.running && !!rb.instruction && String(rb.startedAt) !== seen;
  const jobMark = rb?.running ? '⏳ ' : createDone ? '✓ ' : '';
  const rbWas = useRef(false);
  const [quote, setQuote] = useState('');
  const [sel, setSel] = useState<{text: string; x: number; y: number; above: boolean} | null>(null);
  const [idle, setIdle] = useState(false);
  const hadSel = useRef(false);
  const player = useRef<PlayerRef>(null);
  const screen = useRef<HTMLDivElement>(null);
  const last = useRef(0);
  const playingRef = useRef(false);
  const stopsRef = useRef<number[]>([]);
  const dirty = useRef(false);

  useEffect(() => {
    fetch('/api/content')
      .then((r) => (r.ok ? r.json() : null))
      .then(setContent);
  }, []);

  // Rebuild by Claude Code: poll the state; if one is running (also after a reload), show its window.
  // The slide being shown (scene id + frame within it). Kept in sessionStorage so a page reload – e.g. when Claude
  // changed slide code during a rebuild – returns to the same slide; restored after content refreshes as well.
  const pos = useRef<{id: string; local: number} | null>(null);
  const restorePending = useRef(false);
  const posKey = () => `showpoint-pos:${pres?.current ?? ''}`;

  // Which running rebuild the user has closed the window of (survives page reloads during the rebuild).
  const closedJob = () => {
    try {
      return sessionStorage.getItem('showpoint-rb-closed') ?? '';
    } catch {
      return '';
    }
  };

  const pollRebuild = useCallback(async () => {
    try {
      const st: RebuildState = await fetch('/api/rebuild').then((r) => r.json());
      setRb(st);
      // A rebuild found running (e.g. after a reload) opens its window once; closed, it stays closed – the badge
      // bottom left shows the progress, and a click on it opens the window again.
      // Not if the user had closed (minimised) the window for this very job – e.g. before Claude changed slide code
      // and the page reloaded.
      if (st.running && !rbWas.current && st.kind === 'rebuild' && closedJob() !== String(st.id)) setRebuilding(true);
      if (st.running && !rbWas.current && st.kind === 'handout') setHandingOut(true);
      if (st.running && !rbWas.current && st.kind === 'narration') setNarrating(true);
      // a handout finished: does the presentation shown have one now (a further instruction changes it)?
      if (rbWas.current && !st.running && st.kind === 'handout') {
        fetch('/api/handout')
          .then((r) => r.json())
          .then((h: HandoutState) => setHandoutExists(!!h.exists));
      }
      // A new presentation is created in the background; its window only opens by itself once it is done.
      if (rbWas.current && !st.running && st.kind === 'create') setCreating(true);
      if (rbWas.current && !st.running && (st.kind === 'rebuild' || st.kind === 'narration')) {
        // done: reload the texts from the server so the editor does not write stale content back
        dirty.current = false;
        restorePending.current = true;
        fetch('/api/content')
          .then((r) => r.json())
          .then(setContent);
        // a rebuild may have installed packages: refresh the licence notice
        fetch('/api/presentation')
          .then((r) => r.json())
          .then((p: Presentation) => setPres((old) => (old ? {...old, licenses: p.licenses, packages: p.packages, builtins: p.builtins, specs: p.specs, versions: p.versions, design: p.design} : p)));
      }
      rbWas.current = st.running;
    } catch {
      // server is restarting
    }
  }, []);
  useEffect(() => {
    if (!rb?.running || rb.kind !== 'rebuild') return;
    try {
      if (rebuilding) sessionStorage.removeItem('showpoint-rb-closed');
      else sessionStorage.setItem('showpoint-rb-closed', String(rb.id));
    } catch {
      // not remembered – the window may open again after a reload
    }
  }, [rebuilding, rb?.running, rb?.id, rb?.kind]);
  useEffect(() => {
    pollRebuild();
    const id = setInterval(pollRebuild, 1500);
    return () => clearInterval(id);
  }, [pollRebuild]);
  const rebuildPost = useCallback(
    (body: object) =>
      fetch('/api/rebuild', {method: 'POST', body: JSON.stringify(body)})
        .then((r) => r.json())
        .then((st: RebuildState) => {
          setRb(st);
          rbWas.current = st.running || rbWas.current;
          if (!st.running) pollRebuild();
        }),
    [pollRebuild],
  );

  // Save (debounced) as soon as something changed
  useEffect(() => {
    if (!content || !dirty.current) return;
    setSaved(T.saving);
    const id = setTimeout(() => {
      fetch('/api/content', {method: 'POST', body: JSON.stringify(content)})
        .then((r) => setSaved(r.ok ? T.saved : T.saveError))
        .catch(() => setSaved(T.saveError));
    }, 400);
    return () => clearTimeout(id);
  }, [content]);

  const title = content?.title;
  useEffect(() => {
    document.title = `${jobMark}${title ? `${title} – ShowPoint` : 'ShowPoint'}`;
  }, [title, jobMark]);
  const nameOf = (sid: string) => content?.scenes[sid]?.name || sid;

  const starts = useMemo(() => (content ? sceneStarts(content) : []), [content]);
  const total = content ? totalFrames(content) : 1;
  const stops = useMemo(() => {
    if (!content) return [];
    const all = content.order.flatMap((id, i) =>
      content.scenes[id].stops.map((s) => starts[i] + s),
    );
    return [...new Set(all)].filter((s) => s > 0 && s < total).sort((a, b) => a - b);
  }, [content, starts, total]);
  stopsRef.current = stops;
  // Sections marked "jump": absolute [start, end) – advancing at their start jumps straight to their end.
  const skips = useMemo(() => {
    if (!content) return [];
    return content.order.flatMap((sid, i) => {
      const sc = content.scenes[sid];
      const bounds = sectionBounds(sc);
      return (sc.skip ?? [])
        .filter((s) => bounds.includes(s) && s < sc.dur)
        .map((s) => ({start: starts[i] + s, end: starts[i] + bounds[bounds.indexOf(s) + 1]}));
    });
  }, [content, starts]);
  // Width of the slide overview bar, for its layout (see ovLayout).
  const [ovWidth, setOvWidth] = useState(0);
  const ovObserver = useRef<ResizeObserver | null>(null);
  const ovRef = useCallback((el: HTMLDivElement | null) => {
    ovObserver.current?.disconnect();
    if (!el) return;
    ovObserver.current = new ResizeObserver(() => setOvWidth(el.clientWidth));
    ovObserver.current.observe(el);
  }, []);
  const skipsRef = useRef(skips);
  skipsRef.current = skips;

  let idx = 0;
  starts.forEach((s, i) => {
    if (frame >= s) idx = i;
  });

  const ready = content !== null && Video !== null;

  /** Shows the remembered slide again (same frame within it); does nothing if that slide no longer exists. */
  const restorePos = useCallback(() => {
    const p = pos.current;
    const pl = player.current;
    if (!p || !content || !pl) return;
    const i = content.order.indexOf(p.id);
    if (i < 0) return;
    const f = sceneStarts(content)[i] + Math.min(p.local, content.scenes[p.id].dur - 1);
    pl.pause();
    pl.seekTo(f);
    last.current = f;
    setFrame(f);
  }, [content]);

  // remember the current slide (only once the remembered one has been restored after loading)
  const restoredOnLoad = useRef(false);
  useEffect(() => {
    if (!content || !ready || !restoredOnLoad.current || restorePending.current) return;
    const id = content.order[idx];
    if (!id) return;
    pos.current = {id, local: frame - (starts[idx] ?? 0)};
    try {
      sessionStorage.setItem(posKey(), JSON.stringify(pos.current));
    } catch {
      // not remembered – only this page
    }
  }, [frame, idx, content, ready]);

  // after loading the page: back to the remembered slide
  useEffect(() => {
    if (!ready || restoredOnLoad.current) return;
    restoredOnLoad.current = true;
    try {
      const saved = JSON.parse(sessionStorage.getItem(posKey()) ?? 'null');
      if (saved?.id) {
        pos.current = saved;
        restorePos();
      }
    } catch {
      // nothing remembered
    }
  }, [ready, restorePos]);

  // after a rebuild or undo refreshed the texts: stay on the same slide even if durations changed
  useEffect(() => {
    if (!restorePending.current || !content) return;
    restorePending.current = false;
    restorePos();
  }, [content, restorePos]);
  useEffect(() => {
    const p = player.current;
    if (!p) return;
    const onFrame = (e: {detail: {frame: number}}) => {
      const f = e.detail.frame;
      if (playingRef.current) {
        const hit = stopsRef.current.find((s) => s > last.current && s <= f);
        if (hit !== undefined) {
          p.pause();
          p.seekTo(hit);
          last.current = hit;
          setFrame(hit);
          return;
        }
        // running into a "jump" section that does not start at a stop (e.g. a new slide): straight to its end
        const sk = skipsRef.current.find((k) => f >= k.start && f < k.end);
        if (sk) {
          if (stopsRef.current.includes(sk.end)) p.pause();
          p.seekTo(sk.end);
          last.current = sk.end;
          setFrame(sk.end);
          return;
        }
      }
      last.current = f;
      setFrame(f);
    };
    const onPlay = () => {
      playingRef.current = true;
      setPlaying(true);
    };
    const onPause = () => {
      playingRef.current = false;
      setPlaying(false);
    };
    p.addEventListener('frameupdate', onFrame);
    p.addEventListener('play', onPlay);
    p.addEventListener('pause', onPause);
    return () => {
      p.removeEventListener('frameupdate', onFrame);
      p.removeEventListener('play', onPlay);
      p.removeEventListener('pause', onPause);
    };
  }, [ready]);

  const goto = useCallback((f: number) => {
    const p = player.current;
    if (!p) return;
    p.pause();
    p.seekTo(f);
    last.current = f;
    setFrame(f);
  }, []);

  /** Next: plays to the next stop. While playing: jump there. */
  const advance = useCallback(() => {
    const p = player.current;
    if (!p) return;
    const cur = p.getCurrentFrame();
    if (playingRef.current) {
      const next = stopsRef.current.find((s) => s > cur);
      if (next !== undefined) goto(next);
    } else {
      // standing at the start of a "jump" section: show its end at once
      const sk = skipsRef.current.find((k) => cur >= k.start && cur < k.end);
      if (sk) {
        if (stopsRef.current.includes(sk.end)) return goto(sk.end);
        goto(sk.end);
        last.current = sk.end;
        p.play();
        return;
      }
      last.current = cur;
      p.play();
    }
  }, [goto]);


  const back = useCallback(() => {
    const p = player.current;
    if (!p) return;
    const cur = p.getCurrentFrame();
    const prev = [0, ...stopsRef.current].filter((s) => s < cur);
    goto(prev.length ? prev[prev.length - 1] : 0);
  }, [goto]);

  const edit = useCallback((fn: (c: Content) => void) => {
    dirty.current = true;
    setContent((prev) => {
      if (!prev) return prev;
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
  }, []);

  const toggleStop = useCallback(() => {
    const p = player.current;
    if (!p || !content) return;
    const cur = p.getCurrentFrame();
    const st = sceneStarts(content);
    let i = 0;
    st.forEach((s, k) => {
      if (cur >= s) i = k;
    });
    const local = cur - st[i];
    if (local < 1) return;
    edit((c) => {
      const sc = c.scenes[c.order[i]];
      sc.stops = sc.stops.includes(local)
        ? sc.stops.filter((s) => s !== local)
        : [...sc.stops, local].sort((a, b) => a - b);
      cleanSkip(sc);
    });
  }, [content, edit]);

  /** J: switch "jump" for the section at the current frame (at a stop: the one that comes next). */
  const toggleSkip = useCallback(() => {
    const p = player.current;
    if (!p || !content) return;
    const cur = p.getCurrentFrame();
    const st = sceneStarts(content);
    let i = 0;
    st.forEach((s, k) => {
      if (cur >= s) i = k;
    });
    const local = cur - st[i];
    edit((c) => {
      const sc = c.scenes[c.order[i]];
      const bounds = sectionBounds(sc);
      let k = 0;
      while (k < bounds.length - 2 && local >= bounds[k + 1]) k++;
      const start = bounds[k];
      setSkip(sc, start, !(sc.skip ?? []).includes(start));
    });
  }, [content, edit]);

  const openAsk = useCallback(() => {
    player.current?.pause();
    setAsking(true);
  }, []);

  /** Marked text inside the slide (or an answer), otherwise null. */
  const selectedText = useCallback(() => {
    const s = window.getSelection();
    const root = screen.current;
    if (!s || s.isCollapsed || !root || !s.rangeCount) return null;
    const range = s.getRangeAt(0);
    if (!root.contains(range.commonAncestorContainer)) return null;
    const text = s.toString().replace(/\s+/g, ' ').trim();
    if (!text) return null;
    const r = range.getBoundingClientRect();
    const box = root.getBoundingClientRect();
    // Button below the selection; if there is no room, above it.
    const above = r.bottom - box.top + 60 > box.height;
    return {
      text,
      x: Math.min(Math.max(r.left + r.width / 2 - box.left, 90), box.width - 90),
      y: above ? r.top - box.top - 8 : r.bottom - box.top + 8,
      above,
    };
  }, []);

  // After marking text, an “ask about this” button appears at the selection.
  useEffect(() => {
    const update = () => setTimeout(() => setSel(selectedText()), 0);
    const clear = () => {
      if (window.getSelection()?.isCollapsed) setSel(null);
    };
    document.addEventListener('mouseup', update);
    document.addEventListener('selectionchange', clear);
    return () => {
      document.removeEventListener('mouseup', update);
      document.removeEventListener('selectionchange', clear);
    };
  }, [selectedText]);

  const askAbout = useCallback(
    (text: string) => {
      setQuote(text);
      setSel(null);
      window.getSelection()?.removeAllRanges();
      openAsk();
    },
    [openAsk],
  );

  // In fullscreen the cursor only disappears once the mouse rests.
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const move = () => {
      setIdle(false);
      clearTimeout(id);
      id = setTimeout(() => setIdle(true), 2500);
    };
    window.addEventListener('mousemove', move);
    return () => {
      window.removeEventListener('mousemove', move);
      clearTimeout(id);
    };
  }, []);

  const fullscreen = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen();
    else screen.current?.requestFullscreen();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT' || el.tagName === 'SELECT') {
        if (e.key === 'Escape') el.blur();
        return;
      }
      if (e.key === '?') {
        e.preventDefault();
        const cur = selectedText();
        if (cur) askAbout(cur.text);
        else openAsk();
        return;
      }
      if (e.key === 'Escape') {
        setAsking(false);
        setRebuilding(false);
        setCreating(false);
        setHandingOut(false);
        setNarrating(false);
        return;
      }
      if (creatingRef.current) return;
      if ((e.key === 'u' || e.key === 'U') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        player.current?.pause();
        setRebuilding(true);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if ([' ', 'ArrowRight', 'PageDown', 'Enter'].includes(e.key)) {
        e.preventDefault();
        advance();
      } else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) {
        e.preventDefault();
        back();
      } else if (e.key === 's' || e.key === 'S') {
        toggleStop();
      } else if (e.key === 'j' || e.key === 'J') {
        toggleSkip();
      } else if (e.key === 'f' || e.key === 'F') {
        fullscreen();
      } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        setInking((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance, back, toggleStop, toggleSkip, fullscreen, openAsk, selectedText, askAbout]);

  const presSelect = pres ? (
      <select
        value={pres.current}
        onChange={(e) => {
          const v = e.target.value;
          if (v === '') return;
          if (v === '#pick') switchTo({pick: true});
          else if (v === '#path') {
            const p = window.prompt(T.pathPrompt);
            if (p) switchTo({path: p});
          } else switchTo({dir: v});
        }}
      >
        {pres.current === '' ? <option value="">{T.pleaseChoose}</option> : null}
        {pres.list.map((q) => (
          <option key={q.dir} value={q.dir} title={q.path}>
            {q.title} — {q.path}
          </option>
        ))}
        <option value="#pick">{T.pickFolder}</option>
        <option value="#path">{T.typePath}</option>
      </select>
  ) : null;
  const createButton = (cls: string) => (
      <button
        className={cls}
        title={T.createTitle}
        onClick={() => {
          player.current?.pause();
          setCreating(true);
        }}
      >
        {rb?.running && rb.kind === 'create' ? T.createRunning : T.createNew}
      </button>
  );
  const agentSelect = pres ? (
        <select value={pres.agent ?? 'claude'} onChange={(e) => switchTo({agent: e.target.value})}>
          {(['claude', 'codex', 'gemini', 'custom'] as const).map((a) => (
            <option key={a} value={a}>
              {AGENTS[a]}
              {pres.agents && !pres.agents[a] ? ` – ${a === 'custom' ? T.agentCustomMissing : T.agentMissing}` : ''}
            </option>
          ))}
        </select>
  ) : null;
  const agentHint = pres?.agents && !pres.agents[pres.agent ?? 'claude'] ? <div className="pres-err">{pres.agent === 'custom' ? T.agentCustomHint : T.agentMissingHint(AGENTS[pres.agent ?? 'claude'])}</div> : null;
  const agentDetails = pres ? <AgentSettings agent={pres.agent ?? 'claude'} available={!!pres.agents?.[pres.agent ?? 'claude']} /> : null;
  const chooser = pres ? (
    <div className="pres">
      <div className="pres-top">
        <label>{T.presentation}</label>
        <LangSwitch />
      </div>
      {presSelect}
      {pres.list.find((q) => q.dir === pres.current)?.linked ? (
        <button
          className="pres-rm"
          title={T.removeTitle}
          onClick={() => {
            if (window.confirm(T.removeConfirm(pres.title, pres.path)))
              switchTo({remove: pres.current});
          }}
        >
          {T.removeFromList}
        </button>
      ) : null}
      {createButton('pres-rm')}
      <button className={`pres-rm${aiOpen ? ' on' : ''}`} title={T.agentTitle} onClick={() => setAiOpen(!aiOpen)}>
        {T.agentLabel}: {AGENTS[pres.agent ?? 'claude']} {aiOpen ? '▴' : '▾'}
      </button>
      {aiOpen ? (
        <div className="pres-aibox">
          {agentSelect}
          {agentDetails}
        </div>
      ) : null}
      {agentHint}
      {presError ? <div className="pres-err">{presError}</div> : null}
    </div>
  ) : null;

  // Persistent badge bottom left while a job runs or a new presentation waits to be opened.
  const lastStep = rb?.log.filter((l) => l.kind === 'tool').pop()?.text ?? '';
  const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  const jobBadge =
    rb?.running && !(rb.kind === 'create' ? creating : rb.kind === 'handout' ? handingOut : rb.kind === 'narration' ? narrating : rebuilding) ? (
      <button className="job" onClick={() => (rb.kind === 'create' ? setCreating(true) : rb.kind === 'handout' ? setHandingOut(true) : rb.kind === 'narration' ? setNarrating(true) : setRebuilding(true))} title={T.badgeLogTitle}>
        <span className="job-spin" />
        <b>{rb.kind === 'create' ? T.badgeCreating : rb.kind === 'handout' ? T.badgeHandout : rb.kind === 'narration' ? T.badgeNarration : T.badgeRebuilding}</b> · {mmss(rb.seconds)}
        {lastStep ? <span className="job-step">{lastStep}</span> : null}
      </button>
    ) : createDone && !creating ? (
      <button className="job job-done" onClick={() => setCreating(true)} title={T.badgeDoneTitle}>
        <b>{T.badgeDone}</b> · {T.badgeView}
        <span
          className="job-x"
          title={T.hide}
          onClick={(e) => {
            e.stopPropagation();
            markSeen();
          }}
        >
          ✕
        </span>
      </button>
    ) : null;

  const createBox = creating ? (
    <Create
      agentName={AGENTS[pres?.agent ?? 'claude']}
      state={rb}
      seen={seen}
      onSeen={markSeen}
      onStarted={(st) => {
        setRb(st);
        rbWas.current = st.running;
      }}
      onOpen={(dir) => {
        markSeen();
        if (dir === pres?.current) location.reload();
        else switchTo({dir});
      }}
      onClose={() => setCreating(false)}
    />
  ) : null;

  if (!content || !Video)
    return (
      <div style={{padding: 30, maxWidth: 640}}>
        <style>{css + askCss + rebuildCss + handoutCss + narrationCss + createCss + designCss + langCss + agentSettingsCss}</style>
        {createBox}
        {jobBadge}
        {pres && !pres.videoUrl ? (
          <div className="start">
            <div className="pres-top">
              <h2>ShowPoint</h2>
              <LangSwitch />
            </div>
            <p className="start-lead">{T.startLead}</p>
            <section>
              <h3><b>1</b>{T.startAiHead}</h3>
              <p className="hint">{T.startAiText}</p>
              {agentSelect}
              {agentHint}
              {agentDetails}
            </section>
            <section>
              <h3><b>2</b>{T.startOpenHead}</h3>
              <p className="hint">{pres.list.length ? T.startOpenText : T.startOpenEmpty}</p>
              {presSelect}
              <div className="start-or">{T.startOr}</div>
              {createButton('primary start-create')}
            </section>
            {presError ? <div className="pres-err">{presError}</div> : null}
          </div>
        ) : presError ? (
          <>
            <p className="pres-err">{T.loadFailed(presError)}</p>
            {chooser}
          </>
        ) : (
          <>
            {T.loading}
            {chooser}
          </>
        )}
      </div>
    );

  const id = content.order[idx];
  const sc: SceneContent = content.scenes[id];
  const local = frame - starts[idx];
  const onStop = stops.includes(frame);
  const ov = ovLayout(content.order.map((sid) => content.scenes[sid].dur), ovWidth, idx);
  const caption = [...(sc.captions ?? [])].reverse().find((cp) => local >= cp.at)?.text ?? '';
  const scene = (fn: (s: SceneContent) => void) => edit((c) => fn(c.scenes[id]));

  return (
    <div className="app">
      <style>{css + askCss + rebuildCss + handoutCss + narrationCss + floatCss + createCss + designCss + langCss + slidesCss + agentSettingsCss + inkCss}</style>
      {createBox}
      {jobBadge}
      <div className="stage">
        <div
          className={`screen${idle ? ' idle' : ''}`}
          ref={screen}
          onMouseDown={() => {
            hadSel.current = !window.getSelection()?.isCollapsed;
          }}
          onClick={() => {
            // Marking text or clearing a selection does not advance.
            if (asking || rebuilding || hadSel.current || !window.getSelection()?.isCollapsed) return;
            advance();
          }}
        >
          <Player
            ref={player}
            component={Video}
            inputProps={{content}}
            durationInFrames={total}
            compositionWidth={1920}
            compositionHeight={1080}
            fps={30}
            style={{width: '100%', height: '100%'}}
          />
          {playing ? <RunDot frame={frame} stops={stops} total={total} /> : null}
          {inking ? <Ink clearKey={id} onExit={stopInk} /> : null}
          {asking ? (
            <Ask
              sceneId={id}
              sceneName={`${idx + 1} · ${nameOf(id)}`}
              caption={caption}
              quote={quote}
              onClearQuote={() => setQuote('')}
              onClose={() => setAsking(false)}
              agentName={AGENTS[pres?.agent ?? 'claude']}
              presentation={pres?.path ?? ''}
              onHandover={(text, sid) => {
                // rebuild the slide the question was about, also when another one is shown by now
                if (sid !== id && content.order.includes(sid)) goto(starts[content.order.indexOf(sid)] + midOf(content.scenes[sid]));
                setRbDraft((d) => ({text, n: (d?.n ?? 0) + 1}));
                setRebuilding(true);
              }}
            />
          ) : null}
          {rebuilding ? (
            <Rebuild
      agentName={AGENTS[pres?.agent ?? 'claude']}
              sceneId={id}
              sceneName={`${idx + 1} · ${nameOf(id)}`}
              state={rb?.kind !== 'rebuild' || rb?.presentation !== pres?.path ? null : rb}
              draft={rbDraft}
              onStart={(instruction) => {
                if (rb?.running) return window.alert(T.createBusy);
                rebuildPost({instruction, sceneId: id, frame: local});
              }}
              onUndo={() => rebuildPost({undo: true}).then(() => {
                dirty.current = false;
                restorePending.current = true;
                fetch('/api/content')
                  .then((r) => r.json())
                  .then(setContent);
              })}
              onClose={() => setRebuilding(false)}
            />
          ) : null}
          {narrating ? (
            <Narration
              agentName={AGENTS[pres?.agent ?? 'claude']}
              presentation={pres?.path ?? ''}
              sceneName={`${idx + 1} · ${nameOf(id)}`}
              state={rb?.kind !== 'narration' || rb?.presentation !== pres?.path ? null : rb}
              hasText={content.order.some((k) => narrationOf(content.scenes[k]).some((x) => x.text.trim()))}
              onStart={(instruction, onlyThis, mode) => {
                if (rb?.running) return window.alert(T.createBusy);
                fetch('/api/narration', {method: 'POST', body: JSON.stringify({instruction, scene: onlyThis ? id : null, mode})})
                  .then((r) => r.json())
                  .then((st: RebuildState) => {
                    setRb(st);
                    rbWas.current = st.running || rbWas.current;
                  });
              }}
              onClose={() => setNarrating(false)}
            />
          ) : null}
          {handingOut ? (
            <Handout
              agentName={AGENTS[pres?.agent ?? 'claude']}
              presentation={pres?.path ?? ''}
              state={rb?.kind !== 'handout' || rb?.presentation !== pres?.path ? null : rb}
              exists={handoutExists}
              onStart={(instruction, fresh) => {
                if (rb?.running) return window.alert(T.createBusy);
                fetch('/api/handout', {method: 'POST', body: JSON.stringify({instruction, fresh})})
                  .then((r) => r.json())
                  .then((st: HandoutState) => {
                    setRb(st);
                    rbWas.current = st.running || rbWas.current;
                  });
              }}
              onClose={() => setHandingOut(false)}
            />
          ) : null}
          {sel ? (
            <button
              className="selbtn"
              style={{left: sel.x, top: sel.y, transform: `translate(-50%, ${sel.above ? '-100%' : '0'})`}}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                askAbout(sel.text);
              }}
            >
              {T.askAbout}
            </button>
          ) : null}
        </div>
        <div className="tlrow">
          {/* left: all slides (overview); right: the sections of the current slide (detail) */}
          <div
            className="tl ov"
            ref={ovRef}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const x = (e.clientX - r.left) / r.width;
              let i = ov.left.findIndex((l, k) => x < l + ov.width[k]);
              if (i < 0) i = ov.left.length - 1;
              const d = content.scenes[content.order[i]].dur;
              goto(starts[i] + Math.min(d - 1, Math.max(0, Math.round(((x - ov.left[i]) / ov.width[i]) * d))));
            }}
          >
            {content.order.map((sid, i) => (
              <div
                key={sid}
                className={`seg${i === idx ? ' cur' : ''}`}
                title={`${i + 1} · ${nameOf(sid)}`}
                style={{flex: `${ov.width[i]} 0 0`}}
              >
                {ov.shown[i] ? <span>{i + 1}</span> : null}
              </div>
            ))}
            <div className="head" style={{left: `${(ov.left[idx] + (local / sc.dur) * ov.width[idx]) * 100}%`}} />
          </div>
          <div
            className="tl det"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              goto(starts[idx] + Math.round(((e.clientX - r.left) / r.width) * (sc.dur - 1)));
            }}
          >
            {sectionBounds(sc)
              .slice(0, -1)
              .map((b, k, arr) => {
                const end = sectionBounds(sc)[k + 1];
                return (
                  <div
                    key={b}
                    className={`seg${k + 1 === sectionOf(sc, local)[0] ? ' cur' : ''}`}
                    title={T.sectionSeg(k + 1, arr.length, b, end)}
                    style={{flex: `${end - b} 0 0`}}
                  >
                    {k + 1}
                  </div>
                );
              })}
            {skips
              .filter((k) => k.start >= starts[idx] && k.start < starts[idx] + sc.dur)
              .map((k) => (
                <div
                  key={`j${k.start}`}
                  className="skip"
                  title={T.skipTitle}
                  style={{left: `${((k.start - starts[idx]) / sc.dur) * 100}%`, width: `${((k.end - k.start) / sc.dur) * 100}%`}}
                />
              ))}
            {[...new Set(sc.stops)]
              .filter((s) => s > 0 && s < sc.dur)
              .map((s) => (
                <div key={s} className="tick" style={{left: `${(s / sc.dur) * 100}%`}} />
              ))}
            <div className="head" style={{left: `${(local / sc.dur) * 100}%`}} />
          </div>
        </div>
        <div className="bar">
          <button onClick={back}>{T.back}</button>
          <button className="primary" title={T.nextTitle} onClick={advance}>
            {playing ? T.jump : T.next}
          </button>
          <button className="fix-stop" title={T.stopTitle} onClick={toggleStop}>
            {onStop ? T.stopRemove : T.stopAdd}
          </button>
          <button onClick={fullscreen}>{T.fullscreen}</button>
          <button onClick={openAsk}>{T.askSlide}</button>
          <button
            className="fix-rb"
            onClick={() => {
              player.current?.pause();
              setRebuilding(true);
            }}
          >
            {rb?.running && rb.kind === 'rebuild' ? T.rebuildRunning : T.rebuildSlide}
          </button>
          <span className="info">
            {T.info(idx + 1, content.order.length, ...sectionOf(sc, local), local, sc.dur, saved)}
          </span>
        </div>
        <div className="hint">{T.keys}</div>
        {pres?.licenses?.length ? (
          <div className="lic-note" title={pres.licenses.map((l) => `${l.name}@${l.version}: ${l.license}`).join('\n')}>
            {T.licenseNote(pres.licenses.map((l) => l.name).join(', '))}
          </div>
        ) : null}
      </div>

      <div className="panel">
        {chooser}
        <Slides
          order={content.order}
          current={id}
          nameOf={nameOf}
          durOf={(sid) => content.scenes[sid].dur}
          onJump={(sid) => goto(starts[content.order.indexOf(sid)] + midOf(content.scenes[sid]))}
          removed={Object.keys(content.scenes).filter((sid) => !content.order.includes(sid))}
          onRemove={(sid) => {
            const i = content.order.indexOf(sid);
            const next = content.order.filter((x) => x !== sid);
            const startOf = (sid2: string) => next.slice(0, next.indexOf(sid2)).reduce((a, x) => a + content.scenes[x].dur, 0);
            edit((c) => {
              c.order = next;
              c.removed = [...(c.removed ?? []).filter((r) => r.id !== sid), {id: sid, after: i > 0 ? content.order[i - 1] : null}];
            });
            // removed the slide being shown: show the one that takes its place; otherwise stay where we are
            if (sid === id) {
              const take = next[Math.min(i, next.length - 1)];
              goto(startOf(take) + midOf(content.scenes[take]));
            }
            else goto(startOf(id) + local);
          }}
          onRestore={(sid) => {
            const hint = content.removed?.find((r) => r.id === sid);
            const next = [...content.order];
            const at = hint?.after === null ? 0 : hint && next.includes(hint.after) ? next.indexOf(hint.after) + 1 : next.length;
            next.splice(at, 0, sid);
            edit((c) => {
              c.order = next;
              c.removed = (c.removed ?? []).filter((r) => r.id !== sid);
              if (!c.removed.length) delete c.removed;
            });
            goto(next.slice(0, next.indexOf(sid)).reduce((a, x) => a + content.scenes[x].dur, 0) + midOf(content.scenes[sid]));
          }}
          onReorder={(next) => {
            // keep showing the same slide at the same point after the move
            const start = next.slice(0, next.indexOf(id)).reduce((a, sid) => a + content.scenes[sid].dur, 0);
            edit((c) => {
              c.order = next;
            });
            goto(start + local);
          }}
        />
        <h2>
          {idx + 1} · {nameOf(id)}
        </h2>
        <div className="hint">{T.liveEdit}</div>

        <label>{T.shortName}</label>
        <input value={sc.name ?? ''} onChange={(e) => scene((s) => (s.name = e.target.value))} />

        {sc.title !== undefined ? (
          <>
            <h3>{T.heading}</h3>
            <label>{T.kicker}</label>
            <Area value={sc.kicker ?? ''} onChange={(v) => scene((s) => (s.kicker = v))} />
            <label>{T.title}</label>
            <Area value={sc.title} onChange={(v) => scene((s) => (s.title = v))} />
          </>
        ) : null}

        {sc.captions?.length ? (
          <>
            <h3>{T.captions}</h3>
            {sc.captions.map((cap, i) => (
              <div className="cap" key={i}>
                <input
                  type="number"
                  value={cap.at}
                  onChange={(e) => scene((s) => (s.captions![i].at = Number(e.target.value) || 0))}
                />
                <Area value={cap.text} onChange={(v) => scene((s) => (s.captions![i].text = v))} />
              </div>
            ))}
          </>
        ) : null}

        {/* spoken text per section: read aloud only in the video with sound */}
        <details className="ablauf">
          <summary>{T.narrationHead}</summary>
          <div className="libs-hint">{T.narrationIntro}</div>
          <div className="jumps-row">
            <button
              onClick={() => {
                player.current?.pause();
                setNarrating(true);
              }}
              disabled={rb?.running && rb.kind === 'narration' && narrating}
              title={T.narrationGenerateTitle}
            >
              {rb?.running && rb.kind === 'narration' ? `${T.badgeNarration} …` : T.narrationGenerate}
            </button>
          </div>
          {narrationOf(sc).map((n, k) => {
            const cap = [...(sc.captions ?? [])].filter((c) => c.at < n.end).pop();
            return (
              <div key={`${id}-${n.at}`}>
                <div className="narr-sec">{T.narrationSection(k + 1, n.at, n.end, (cap?.text ?? '').slice(0, 40))}</div>
                <Area value={n.text} placeholder={T.narrationPlaceholder} onChange={(v) => scene((s) => setNarration(s, n.at, n.end, v))} />
              </div>
            );
          })}
        </details>

        {Object.keys(sc.t).length ? <h3>{T.texts}</h3> : null}
        {Object.entries(sc.t).map(([k, v]) => (
          <div key={k} style={{marginBottom: 8}}>
            <Area value={v} onChange={(nv) => scene((s) => (s.t[k] = nv))} />
          </div>
        ))}

        {Object.entries(sc.lists).map(([k, list]) => (
          <div key={k}>
            <h3>{T.listHead(k)}</h3>
            <Area
              rows={list.length + 1}
              value={list.join('\n')}
              onChange={(v) => scene((s) => (s.lists[k] = v.split('\n')))}
            />
          </div>
        ))}

        {/* timing: folded away like Export – open or closed is remembered in this browser */}
        <details
          className="ablauf"
          open={ablaufOpen}
          onToggle={(e) => {
            const open = (e.currentTarget as HTMLDetailsElement).open;
            setAblaufOpen(open);
            try {
              localStorage.setItem('ablauf-open', open ? '1' : '');
            } catch {}
          }}
        >
        <summary>{T.timing}</summary>
        <label title={T.tempoTitle}>{T.tempoLabel}</label>
        <TempoInput
          key={id + (sc.tempo ?? 1)}
          tempo={sc.tempo ?? 1}
          onChange={(t) => scene((s) => setTempo(s, t))}
          // the whole presentation faster or slower: every slide gets this tempo
          onAll={content.order.some((k) => (content.scenes[k].tempo ?? 1) !== (sc.tempo ?? 1))
            ? () => edit((c) => c.order.forEach((k) => setTempo(c.scenes[k], sc.tempo ?? 1)))
            : undefined}
        />
        <div className="libs-hint tempo-hint">
          {sc.base && sc.base.dur !== sc.dur ? T.tempoDur(sc.base.dur, sc.dur) : T.durShort(sc.dur)}
        </div>
        <label>{T.sectionsLabel}</label>
        <div className="jumps-row">
          <button onClick={checkJumps} disabled={jumps?.running || !!rb?.running} title={T.jumpsTitle}>
            {jumps?.running ? T.jumpsRunning(jumps.progress) : T.jumpsCheck}
          </button>
          {jumps && !jumps.running ? <span className="libs-hint">{jumps.error ? T.jumpsFailed : T.jumpsDone(jumps.count)}</span> : null}
        </div>
        <div className="sections">
          {sectionBounds(sc).slice(0, -1).map((b, k) => {
            const end = sectionBounds(sc)[k + 1];
            const on = (sc.skip ?? []).includes(b);
            const cap = [...(sc.captions ?? [])].filter((c) => c.at <= Math.max(b, end - 1) && c.at < end).pop();
            return (
              <div
                key={b}
                className={`sec-row${sectionOf(sc, local)[0] === k + 1 ? ' cur' : ''}${on ? ' skipped' : ''}`}
                title={T.sectionRowTitle}
                onClick={() => goto((starts[idx] ?? 0) + b)}
              >
                <span className="sec-nr">{k + 1}</span>
                <span className="sec-range">{b}–{end}</span>
                <span className="sec-text">{cap?.text ?? ''}</span>
                <label onClick={(e) => e.stopPropagation()} title={T.skipTitle}>
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => scene((s) => setSkip(s, b, !on))}
                  />
                  {T.skipLabel}
                </label>
                {end < sc.dur ? (
                  <button
                    className="sec-del"
                    title={T.stopDelTitle(end)}
                    onClick={(e) => {
                      e.stopPropagation();
                      scene((s) => {
                        s.stops = s.stops.filter((x) => x !== end);
                        cleanSkip(s);
                      });
                    }}
                  >
                    ✕
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
        <div className="libs-hint">{T.stopAddHint}</div>
        {/* the frame numbers themselves: rarely needed by hand */}
        <details className="libs numbers">
          <summary>{T.numbersSummary}</summary>
          <label>{T.durLabel}</label>
          <input
            type="number"
            value={sc.dur}
            onChange={(e) => scene((s) => (s.dur = Math.max(30, Number(e.target.value) || 30)))}
          />
          <label>{T.stopsLabel}</label>
          <StopsInput
            key={id + sc.stops.join(',')}
            stops={sc.stops}
            onChange={(v) => scene((s) => {
              s.stops = v;
              cleanSkip(s);
            })}
          />
        </details>
        </details>
        <Libraries builtins={pres?.builtins ?? []} packages={pres?.packages ?? []} specs={pres?.specs ?? []} />
        <DesignPanel
          design={pres?.design}
          locked={!!rb?.running}
          onChanged={() =>
            // only design.json changed: the slides reload by themselves; refresh the name and "Earlier states"
            fetch('/api/presentation')
              .then((x) => x.json())
              .then((p: Presentation) => setPres((old) => (old ? {...old, versions: p.versions, design: p.design} : p)))
          }
        />
        <Versions
          versions={pres?.versions ?? []}
          busy={!!rb?.running}
          onRestore={(vid) =>
            fetch('/api/versions', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({restore: vid})}).then((r) => {
              if (!r.ok) return window.alert(T.versionsFailed);
              // like after "Undo": take the restored texts from the server, do not write stale ones back
              dirty.current = false;
              restorePending.current = true;
              fetch('/api/content')
                .then((x) => x.json())
                .then(setContent);
              fetch('/api/presentation')
                .then((x) => x.json())
                .then((p: Presentation) => setPres((old) => (old ? {...old, licenses: p.licenses, packages: p.packages, builtins: p.builtins, specs: p.specs, versions: p.versions, design: p.design} : p)));
              fetch('/api/rebuild')
                .then((x) => x.json())
                .then(setRb);
            })
          }
        />
        {/* not needed during the talk: folded away at the bottom of the panel */}
        <details className="libs export" onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && loadVoices()}>
          <summary>{exports.pdf?.running || exports.pptx?.running || exports.mp4?.running ? T.exportRunning : T.exportSummary}</summary>
          <div className="export-per" title={T.perTitle}>
            <span>{T.exportPer}</span>
            <label><input type="radio" name="export-per" checked={!perScene} onChange={() => choosePer(false)} />{T.perStop}</label>
            <label><input type="radio" name="export-per" checked={perScene} onChange={() => choosePer(true)} />{T.perScene}</label>
          </div>
          <div className="export-row">
            <button onClick={() => exportAs('pdf')} disabled={exports.pdf?.running} title={T.pdfTitle}>
              {exports.pdf?.running ? `PDF … ${exports.pdf.progress} %` : '⤓ PDF'}
            </button>
            <span>{T.pdfShort(perScene)}</span>
          </div>
          <div className="export-row">
            <button onClick={() => exportAs('pptx')} disabled={exports.pptx?.running} title={T.pptxTitle}>
              {exports.pptx?.running ? `PowerPoint … ${exports.pptx.progress} %` : '⤓ PowerPoint'}
            </button>
            <span>{T.pptxShort(perScene)}</span>
          </div>
          {/* which slides become animated GIFs: set on the slide shown, all chosen ones listed below (a click jumps there) */}
          <div className="export-gif">
            <label className="chk" title={T.pptxGifHint}>
              <input
                type="checkbox"
                checked={!!sc.pptxGif}
                onChange={(e) => scene((s) => {
                  if (e.target.checked) s.pptxGif = true;
                  else delete s.pptxGif;
                })}
              />
              {T.pptxGif}
            </label>
            <div className="libs-hint">
              {T.pptxGifChosen}{' '}
              {content.order.some((k) => content.scenes[k]?.pptxGif)
                ? content.order.map((k, i) =>
                    content.scenes[k]?.pptxGif ? (
                      <React.Fragment key={k}>
                        <button className="linkish" onClick={() => goto(starts[i] ?? 0)}>
                          {i + 1} · {nameOf(k)}
                        </button>{' '}
                      </React.Fragment>
                    ) : null,
                  )
                : T.pptxGifNone}
            </div>
          </div>
          {/* the video plays through the whole film (no pages, no scope); with sound the spoken text is read aloud */}
          <div className="export-sep" />
          <div className="export-row">
            <button
              onClick={() => {
                // with sound but no spoken text anywhere: nothing to read aloud – offer to have it written first
                const spoken = content.order.some((k) => narrationOf(content.scenes[k]).some((x) => x.text.trim()));
                if (withSound && !spoken) {
                  if (window.confirm(T.videoNoNarration)) {
                    player.current?.pause();
                    setNarrating(true);
                  }
                  return;
                }
                exportAs('mp4');
              }}
              disabled={exports.mp4?.running}
              title={T.videoTitle}
            >
              {exports.mp4?.running ? T.videoPhase(exports.mp4.phase ?? '', exports.mp4.progress) : '⤓ Video (MP4)'}
            </button>
            <span>{T.videoShort(withSound)}</span>
          </div>
          <div className="export-gif">
            <label className="chk" title={T.videoSoundTitle}>
              <input
                type="checkbox"
                checked={withSound}
                disabled={exports.mp4?.running}
                onChange={(e) => {
                  setWithSound(e.target.checked);
                  try {
                    localStorage.setItem('export-ton', e.target.checked ? '1' : '0');
                  } catch {}
                }}
              />
              {T.videoSound}
            </label>
            {withSound ? (
              <>
                <label className="voice-row">
                  {T.videoVoice}
                  <select
                    value={voices?.current ?? ''}
                    disabled={!voices || exports.mp4?.running}
                    onChange={(e) =>
                      fetch('/api/voices', {method: 'POST', body: JSON.stringify({voice: e.target.value})})
                        .then((r) => r.json())
                        .then(setVoices)
                    }
                  >
                    {(voices?.voices ?? []).map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                        {v.ready ? '' : ` – ${T.videoVoiceMissing}`}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="libs-hint">
                  {voices && !voices.use ? <span className="warn-text">{T.videoNoVoice}</span> : null}
                  {voices && !voices.use ? <br /> : null}
                  {(() => {
                    const all = content.order.flatMap((k) => narrationOf(content.scenes[k]));
                    return T.videoNarration(all.filter((x) => x.text).length, all.length);
                  })()}
                </div>
              </>
            ) : null}
          </div>
          {/* the handout is a page of its own (written by the AI), not pictures of the slides: set apart */}
          <div className="export-sep" />
          <div className="export-row">
            <button
              onClick={() => {
                player.current?.pause();
                fetch('/api/handout')
                  .then((r) => r.json())
                  .then((h: HandoutState) => setHandoutExists(!!h.exists))
                  .finally(() => setHandingOut(true));
              }}
              disabled={rb?.running && rb.kind === 'handout' && handingOut}
              title={T.handoutTitle}
            >
              {rb?.running && rb.kind === 'handout' ? T.handoutRunning : T.handoutButton}
            </button>
            <span>{T.handoutShort}</span>
          </div>
          <div className="libs-hint">{T.exportWhere}</div>
        </details>
      </div>
    </div>
  );
};

/** Start frames of a slide's sections plus its end: [0, stop1, stop2, …, dur]. */
/**
 * Layout of the slide overview bar: widths follow the slide durations, but every slide gets at least the room for its
 * number (short slides would otherwise be a few pixels wide). Only when even that does not fit, the numbers appear
 * like on a ruler – every 2nd/5th/10th/… slide plus the current one, none overlapping another.
 * The exact timing of the current slide is shown in the section bar next to it.
 */
const ovLayout = (durs: number[], width: number, cur: number) => {
  const W = width || 1000;
  const n = durs.length;
  const MIN = 15; // px: a two-digit number (10 px font) with a little space
  const min = Math.min(MIN, W / n);
  // proportional widths; slides below the minimum are fixed at it, the rest share what is left (repeat until stable)
  const fixed = durs.map(() => false);
  let w: number[] = [];
  for (let round = 0; round <= n; round++) {
    const room = W - fixed.filter(Boolean).length * min;
    const free = durs.reduce((acc, d, i) => acc + (fixed[i] ? 0 : d), 0);
    w = durs.map((d, i) => (fixed[i] ? min : (d / free) * room));
    const more = w.map((x, i) => !fixed[i] && x < min);
    if (!more.some(Boolean)) break;
    more.forEach((m, i) => m && (fixed[i] = true));
  }
  const left: number[] = [];
  w.reduce((acc, x, i) => ((left[i] = acc), acc + x), 0);
  const need = (i: number) => String(i + 1).length * 5.8 + 3;
  const centre = (i: number) => left[i] + w[i] / 2;
  let shown = durs.map(() => true);
  if (width && durs.some((_, i) => w[i] < need(i))) {
    const step = [2, 5, 10, 20, 50, 100, 200].find((st) => st * (W / n) >= 22 * 1.3) ?? 500;
    shown = durs.map(() => false);
    const taken: number[] = [centre(cur)];
    shown[cur] = true;
    durs.forEach((_, i) => {
      if (i === cur || ((i + 1) % step !== 0 && i !== 0)) return;
      if (taken.every((t) => Math.abs(t - centre(i)) >= 22)) {
        shown[i] = true;
        taken.push(centre(i));
      }
    });
  }
  return {left: left.map((x) => x / W), width: w.map((x) => x / W), shown};
};

const sectionBounds = (sc: SceneContent) => [0, ...[...new Set(sc.stops.filter((s) => s > 0 && s < sc.dur))].sort((a, b) => a - b), sc.dur];

/** The spoken text of every section (paragraphs whose `at` is no longer a section start count for the one they fall in). */
const narrationOf = (sc: SceneContent) => {
  const b = sectionBounds(sc);
  return b.slice(0, -1).map((at, k) => {
    const end = b[k + 1];
    const last = k === b.length - 2;
    const text = (sc.narration ?? [])
      .filter((n) => n.at >= at && (n.at < end || last))
      .sort((x, y) => x.at - y.at)
      .map((n) => n.text)
      .join(' ');
    return {at, end, text};
  });
};
/** Sets the spoken text of the section [at, end) (changes the scene in place); empty removes it. */
const setNarration = (s: SceneContent, at: number, end: number, text: string) => {
  const last = end >= s.dur;
  const rest = (s.narration ?? []).filter((n) => !(n.at >= at && (n.at < end || last)));
  const next = text.trim() ? [...rest, {at, text}] : rest;
  next.sort((x, y) => x.at - y.at);
  if (next.length) s.narration = next;
  else delete s.narration;
};

/** Tempo of a scene: any factor (comma or point), applied on Enter or when leaving the field, or one of the buttons. */
const TEMPO_PRESETS = [0.5, 0.75, 1, 1.5, 2];
const TempoInput: React.FC<{tempo: number; onChange: (t: number) => void; onAll?: () => void}> = ({tempo, onChange, onAll}) => {
  const [text, setText] = useState(String(tempo).replace('.', T.decimal));
  const commit = () => {
    const t = Number(text.replace(',', '.'));
    if (!Number.isFinite(t) || t <= 0) return setText(String(tempo).replace('.', T.decimal));
    const c = Math.min(TEMPO_MAX, Math.max(TEMPO_MIN, t));
    if (c !== tempo) onChange(c);
    setText(String(c).replace('.', T.decimal));
  };
  return (
    <div className="tempo-row">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
        inputMode="decimal"
      />
      <span>×</span>
      {TEMPO_PRESETS.map((p) => (
        <button key={p} className={p === tempo ? 'on' : ''} onClick={() => p !== tempo && onChange(p)}>
          {String(p).replace('.', T.decimal)}×
        </button>
      ))}
      {onAll ? (
        <button className="linkish tempo-all" onClick={onAll} title={T.tempoAllTitle(String(tempo).replace('.', T.decimal))}>
          {T.tempoAll}
        </button>
      ) : null}
    </div>
  );
};

/** Drop "jump" marks whose section no longer exists (its stop was removed). */
const cleanSkip = (sc: SceneContent) => {
  const bounds = sectionBounds(sc);
  for (const key of ['skip', 'autoSkip', 'noSkip'] as const) {
    if (!sc[key]) continue;
    sc[key] = sc[key].filter((s) => bounds.includes(s) && s < sc.dur);
    if (!sc[key].length) delete sc[key];
  }
};

/**
 * Switches the jump of the section starting at `start` by hand. Switched off, it is remembered (noSkip), so the
 * automatic check ("only new text") does not set it again; switched on, it counts as set by hand.
 */
const setSkip = (sc: SceneContent, start: number, on: boolean) => {
  const bounds = sectionBounds(sc);
  const list = (xs?: number[]) => (xs ?? []).filter((x) => bounds.includes(x) && x !== start);
  const skip = list(sc.skip);
  const no = list(sc.noSkip);
  sc.skip = on ? [...skip, start].sort((a, b) => a - b) : skip;
  sc.noSkip = on ? no : [...no, start].sort((a, b) => a - b);
  sc.autoSkip = list(sc.autoSkip);
  for (const key of ['skip', 'autoSkip', 'noSkip'] as const) if (!sc[key]?.length) delete sc[key];
};

/**
 * Section of a slide = stretch between two of its stops, counted from 1. Paused exactly at a stop, it is the
 * section that has just played up to it (the same rule the rebuild uses when it tells Claude the position).
 */
const sectionOf = (sc: SceneContent, local: number): [number, number] => {
  const stops = [...new Set(sc.stops.filter((s) => s > 0 && s < sc.dur))].sort((a, b) => a - b);
  const bounds = [0, ...stops, sc.dur];
  const n = bounds.length - 1;
  const at = stops.indexOf(local);
  if (at >= 0) return [at + 1, n];
  let k = 0;
  while (k < n - 1 && local >= bounds[k + 1]) k++;
  return [k + 1, n];
};

/**
 * Small mark top right while the animation runs, only in the presenter (not in PDF or video): a dot with a thin ring
 * that fills up until the next stop. No mark = standing at a stop, the next key press starts the next step.
 */
const RunDot: React.FC<{frame: number; stops: number[]; total: number}> = ({frame, stops, total}) => {
  const prev = [0, ...stops].filter((s) => s <= frame).pop() ?? 0;
  const next = stops.find((s) => s > frame) ?? total - 1;
  const p = Math.max(0, Math.min(1, (frame - prev) / Math.max(1, next - prev)));
  const r = 9;
  const c = 2 * Math.PI * r;
  return (
    <svg className="run-dot" width={24} height={24} viewBox="0 0 24 24" aria-hidden>
      <circle cx={12} cy={12} r={r} fill="none" stroke="rgba(255,255,255,.18)" strokeWidth={2} />
      <circle cx={12} cy={12} r={r} fill="none" stroke="#ffb020" strokeWidth={2} strokeDasharray={`${c * p} ${c}`} transform="rotate(-90 12 12)" />
      <circle cx={12} cy={12} r={3.5} fill="#ffb020" />
    </svg>
  );
};

/** Bottom of the side panel, unobtrusive: which libraries the slides really use (built in and installed). */
/** Earlier states of the presentation (one before every rebuild), folded away at the bottom of the panel. */
const Versions: React.FC<{versions: NonNullable<Presentation['versions']>; busy: boolean; onRestore: (id: string) => void}> = ({versions, busy, onRestore}) => {
  if (!versions.length) return null;
  return (
    <details className="libs vers">
      <summary>{T.versionsSummary(versions.length)}</summary>
      {versions.map((v) => {
        const when = T.versionsWhen(new Date(v.time));
        const what = v.kind !== 'rebuild' ? v.instruction : T.versionsBefore(v.scene, v.instruction);
        return (
          <div key={v.id} className="vers-row" title={v.instruction}>
            <span className="vers-when">{when}</span>
            <span className="vers-what">{what}</span>
            <button
              disabled={busy}
              onClick={() => {
                if (window.confirm(T.versionsConfirm(when))) onRestore(v.id);
              }}
            >
              {T.versionsRestore}
            </button>
          </div>
        );
      })}
      <div className="libs-hint">{T.versionsHint}</div>
    </details>
  );
};

const Libraries: React.FC<{builtins: string[]; packages: NonNullable<Presentation['packages']>; specs: NonNullable<Presentation['specs']>}> = ({builtins, packages, specs}) => {
  if (!builtins.length && !packages.length && !specs.length) return null;
  return (
    <details className="libs">
      <summary>{T.libsSummary(builtins.length + packages.length, specs.length)}</summary>
      {builtins.length ? (
        <div className="libs-row">
          <span className="libs-k">{T.libsBuiltin}</span>
          <span>{builtins.map((b) => T.builtinName[b as keyof typeof T.builtinName] ?? b).join(', ')}</span>
        </div>
      ) : null}
      {packages.length ? (
        <div className="libs-row">
          <span className="libs-k">{T.libsInstalled}</span>
          <span>
            {packages.map((p, i) => (
              <React.Fragment key={p.name}>
                {i ? ', ' : ''}
                <span title={p.license} className={p.free ? '' : 'libs-warn'}>
                  {p.free ? '' : '⚠ '}
                  {p.name} {p.version}
                </span>
              </React.Fragment>
            ))}
          </span>
        </div>
      ) : null}
      {specs.length ? (
        <div className="libs-row">
          <span className="libs-k">{T.libsSpecs}</span>
          <span>
            {specs.map((sp, i) => (
              <React.Fragment key={sp.file}>
                {i ? ', ' : ''}
                <span title={`vorgaben/${sp.file}`}>{sp.title}</span>
              </React.Fragment>
            ))}
          </span>
        </div>
      ) : null}
      <div className="libs-hint">
        {T.libsHint}
        {specs.length ? ` ${T.libsSpecsHint}` : ''}
      </div>
    </details>
  );
};

/**
 * Where to show a slide when jumping to it: not its (often still empty) first frame, but the stop closest to its
 * middle, so “Next” continues from there; without stops, the middle frame.
 */
const midOf = (sc: SceneContent) => {
  const mid = sc.dur / 2;
  const inner = sc.stops.filter((s) => s > 0 && s < sc.dur);
  return inner.length ? inner.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a)) : Math.floor(mid);
};

const StopsInput: React.FC<{stops: number[]; onChange: (v: number[]) => void}> = ({
  stops,
  onChange,
}) => {
  const [text, setText] = useState(stops.join(', '));
  return (
    <input
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={() =>
        onChange(
          [...new Set(text.split(/[,\s]+/).map(Number).filter((n) => Number.isFinite(n) && n > 0))].sort(
            (a, b) => a - b,
          ),
        )
      }
    />
  );
};

createRoot(document.getElementById('root')!).render(<App />);
