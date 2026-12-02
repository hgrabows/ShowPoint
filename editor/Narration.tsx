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
`;

/**
 * "Generate spoken text": instructions for the AI (audience, tone, length …); it writes one paragraph per section of
 * all slides or only the one shown, from the slide texts, a picture of every section and the sources. The server
 * enters the text into content.json; sections with a text keep it unless "overwrite" is ticked.
 */
export const Narration: React.FC<{
  agentName: string;
  /** path of the presentation shown (the instruction is kept per presentation) */
  presentation: string;
  sceneName: string;
  state: RebuildState | null;
  onStart: (instruction: string, onlyThis: boolean, overwrite: boolean) => void;
  onClose: () => void;
}> = ({agentName, presentation, sceneName, state, onStart, onClose}) => {
  const log = useFollowLog(state);
  const fl = useFloat('narration-box', {l: 0.52, t: 0.06, w: 0.46});
  // the instruction stays after starting: the same one ("for students, formal") usually fits the next run too
  const [text, setText] = useDraft(`narration:${presentation}`);
  const [onlyThis, setOnlyThis] = useState(false);
  const [overwrite, setOverwrite] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const running = !!state?.running;

  useEffect(() => {
    area.current?.focus();
  }, []);

  const start = () => {
    if (running) return;
    onStart(text.trim(), onlyThis, overwrite);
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
      <div className="ask-in">
        <textarea
          ref={area}
          value={text}
          disabled={running}
          placeholder={running ? T.handoutBusy : T.narrationPlaceholderWin}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) start();
            if (e.key === 'Escape') onClose();
          }}
        />
        <button className="primary" onClick={start} disabled={running}>
          {T.narrationStart}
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
        <label title={T.narrationOverwriteTitle}>
          <input type="checkbox" checked={overwrite} disabled={running} onChange={(e) => setOverwrite(e.target.checked)} />
          {T.narrationOverwrite}
        </label>
      </div>
      {fl.grip}
    </div>
  );
};
