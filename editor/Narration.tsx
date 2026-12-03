import React, {useEffect, useRef, useState} from 'react';
import {useDraft, useFloat, useFollowLog} from './float';
import {T} from './i18n';
import {isBad, RebuildState} from './Rebuild';

export const narrationCss = `
.nar{left:auto;right:2.5%}
.nar textarea{font-size:1em;min-height:5.5em;max-height:14em}
.nar .ask-in{flex-wrap:wrap}
.nar-opts{display:flex;gap:14px;align-items:center;flex-wrap:wrap;padding:0 .9em .6em;font-size:.85em;color:#9aa6c7}
.nar-opts label{display:flex;gap:6px;align-items:center;cursor:pointer;white-space:normal}
.nar-opts input{width:auto;flex:none;margin:0}
.nar-opts .nar-sep{flex-basis:100%;height:0}
.nar-hist{font-size:.8em;color:#9aa6c7;padding:.4em .9em 0;max-height:6em;overflow:auto}
.nar-hist li{margin-left:1.1em}
`;

export type NarrationMode = 'fill' | 'revise' | 'new';

/**
 * "Generate spoken text": instructions for the AI (audience, tone, length …); it writes one paragraph per section of
 * all slides or only the one shown, from the slide texts, a picture of every section and the sources. The server
 * enters the text into content.json. Modes: fill the empty sections, revise the text that is there according to the
 * instruction ("shorter", "slide 3 in more detail"), or write everything anew. Earlier instructions are shown and go
 * along to the AI (until "write anew").
 */
export const Narration: React.FC<{
  agentName: string;
  /** path of the presentation shown (the instruction is kept per presentation) */
  presentation: string;
  sceneName: string;
  state: RebuildState | null;
  /** the presentation has spoken text already (then "revise" is offered first) */
  hasText: boolean;
  onStart: (instruction: string, onlyThis: boolean, mode: NarrationMode) => void;
  onClose: () => void;
}> = ({agentName, presentation, sceneName, state, hasText, onStart, onClose}) => {
  const log = useFollowLog(state);
  const fl = useFloat('narration-box', {l: 0.52, t: 0.06, w: 0.46});
  // the instruction stays after starting: the same one ("for students, formal") usually fits the next run too
  const [text, setText] = useDraft(`narration:${presentation}`);
  const [onlyThis, setOnlyThis] = useState(false);
  const [mode, setMode] = useState<NarrationMode>(hasText ? 'revise' : 'fill');
  const [history, setHistory] = useState<string[]>([]);
  const area = useRef<HTMLTextAreaElement>(null);
  const running = !!state?.running;

  useEffect(() => {
    area.current?.focus();
  }, []);
  // earlier instructions (they go along to the AI): on opening and after every run
  useEffect(() => {
    if (running) return;
    fetch('/api/narration')
      .then((r) => r.json())
      .then((st: {history?: string[]}) => setHistory(st.history ?? []))
      .catch(() => setHistory([]));
  }, [running, presentation]);
  useEffect(() => {
    if (hasText && mode === 'fill' && !running) setMode('revise');
  }, [hasText]);

  // revising needs to know what to change
  const needsText = mode === 'revise' && !text.trim();
  const start = () => {
    if (running || needsText) return;
    onStart(text.trim(), onlyThis, mode);
  };

  return (
    <div className="ask nar" ref={fl.ref} style={fl.style} onClick={(e) => e.stopPropagation()}>
      <div {...fl.head}>
        {T.narrationWinHead} <span>{agentName}</span>
        <button title={T.rebuildClose} onClick={onClose}>
          ✕
        </button>
      </div>
      <div className="ask-log" {...log}>
        {!state?.instruction ? (
          <div className="ask-dim">{T.narrationWinIntro}</div>
        ) : (
          <>
            <div className="ask-q">{state.instruction}</div>
            {state.log.map((l, i) =>
              l.kind === 'tool' ? (
                <div key={i} className="rb-tool">
                  ▸ {l.text}
                </div>
              ) : (
                <div key={i} className={isBad(l) ? 'ask-err ask-a' : l.kind === 'check' ? 'rb-ok ask-a' : l.kind === 'warn' ? 'rb-warn ask-a' : 'ask-a'}>
                  {l.text}
                </div>
              ),
            )}
            {running ? <div className="ask-dim">{T.working(state.seconds)}</div> : null}
          </>
        )}
      </div>
      {history.length && mode !== 'new' ? (
        <div className="nar-hist" title={T.narrationHistoryTitle}>
          {T.narrationHistory}
          <ul>
            {history.map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="ask-in">
        <textarea
          ref={area}
          value={text}
          disabled={running}
          placeholder={running ? T.handoutBusy : mode === 'revise' ? T.narrationPlaceholderRevise : T.narrationPlaceholderWin}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) start();
            if (e.key === 'Escape') onClose();
          }}
        />
        <button className="primary" onClick={start} disabled={running || needsText} title={needsText ? T.narrationReviseNeeds : undefined}>
          {mode === 'revise' ? T.narrationRevise : T.narrationStart}
        </button>
      </div>
      <div className="nar-opts">
        <label>
          <input type="radio" name="nar-scope" checked={!onlyThis} disabled={running} onChange={() => setOnlyThis(false)} />
          {T.narrationAll}
        </label>
        <label>
          <input type="radio" name="nar-scope" checked={onlyThis} disabled={running} onChange={() => setOnlyThis(true)} />
          {T.narrationThis(sceneName)}
        </label>
        <span className="nar-sep" />
        {(['fill', 'revise', 'new'] as const).map((m) => (
          <label key={m} title={T.narrationModeTitle[m]}>
            <input type="radio" name="nar-mode" checked={mode === m} disabled={running || (m === 'revise' && !hasText)} onChange={() => setMode(m)} />
            {T.narrationMode[m]}
          </label>
        ))}
      </div>
      {fl.grip}
    </div>
  );
};
