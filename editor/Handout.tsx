import React, {useEffect, useRef, useState} from 'react';
import {useDraft, useFloat, useFollowLog} from './float';
import {T} from './i18n';
import {isBad, RebuildState} from './Rebuild';

export type HandoutState = RebuildState & {file?: string; exists?: boolean};

export const handoutCss = `
.ho{left:auto;right:2.5%}
.ho textarea{font-size:1em;min-height:5.5em;max-height:14em}
.ho .ask-in{flex-wrap:wrap}
.ho-opts{display:flex;gap:14px;align-items:center;flex-wrap:wrap;padding:0 .9em .6em;font-size:.85em;color:#9aa6c7}
.ho-opts label{display:flex;gap:6px;align-items:center;cursor:pointer;white-space:normal}
.ho-opts input{width:auto;flex:none;margin:0}
.ho-open{color:#34d399;font-weight:600}
`;

const KEY = (pres: string) => `showpoint-handout:${pres}`;

/**
 * Handout as one A4 page (PDF): instructions for the AI (layout, author line, what to leave out …), then the server
 * renders pictures of the scenes, the AI writes the page and Chrome prints it. A further instruction changes the last
 * handout ("larger font"), unless "start anew" is ticked.
 */
export const Handout: React.FC<{
  agentName: string;
  /** path of the presentation shown (the last instruction is remembered per presentation) */
  presentation: string;
  state: HandoutState | null;
  /** an earlier handout exists for this presentation */
  exists: boolean;
  onStart: (instruction: string, fresh: boolean) => void;
  onClose: () => void;
}> = ({agentName, presentation, state, exists, onStart, onClose}) => {
  const log = useFollowLog(state);
  const fl = useFloat('handout-box', {l: 0.52, t: 0.06, w: 0.46});
  // the instruction of the last new handout (author line, layout …) – offered again when starting anew
  const stored = () => {
    try {
      return localStorage.getItem(KEY(presentation)) ?? '';
    } catch {
      return '';
    }
  };
  const [text, setText] = useDraft(`handout:${presentation}`, () => (exists ? '' : stored()));
  const [fresh, setFresh] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const running = !!state?.running;

  useEffect(() => {
    area.current?.focus();
  }, []);

  const start = () => {
    if (running) return;
    const t = text.trim();
    const anew = fresh || !exists;
    if (anew) {
      try {
        localStorage.setItem(KEY(presentation), t);
      } catch {}
    }
    onStart(t, anew);
    setText('');
    setFresh(false);
  };

  return (
    <div className="ask ho" ref={fl.ref} style={fl.style} onClick={(e) => e.stopPropagation()}>
      <div {...fl.head}>
        {T.handoutHead} <span>A4 · PDF · {agentName}</span>
        <button title={T.rebuildClose} onClick={onClose}>
          ✕
        </button>
      </div>
      <div className="ask-log" {...log}>
        {!state?.instruction ? (
          <div className="ask-dim">{T.handoutIntro}</div>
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
            {!running && state.file ? (
              <div className="ask-a">
                <a className="ho-open" href={`/api/handout/file?v=${state.id}`} target="_blank" rel="noreferrer">
                  {T.handoutOpen}
                </a>
              </div>
            ) : null}
          </>
        )}
      </div>
      <div className="ask-in">
        <textarea
          ref={area}
          value={text}
          disabled={running}
          placeholder={running ? T.handoutBusy : T.handoutPlaceholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) start();
            if (e.key === 'Escape') onClose();
          }}
        />
        <button className="primary" onClick={start} disabled={running}>
          {exists && !fresh ? T.handoutChange : T.handoutStart}
        </button>
      </div>
      {exists ? (
        <div className="ho-opts">
          <label title={T.handoutFreshTitle}>
            <input type="checkbox" checked={fresh} disabled={running} onChange={(e) => {
                setFresh(e.target.checked);
                if (e.target.checked && !text.trim()) setText(stored());
              }} />
            {T.handoutFresh}
          </label>
        </div>
      ) : null}
      {fl.grip}
    </div>
  );
};
