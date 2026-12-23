export default function ProjectVisual({ project, palette }) {
  const { surface, bg, text, muted, a1, a2, a3, a4, border } = palette
  const id = project?.id ?? ''

  if (id === 'voguecity') {
    return (
      <svg viewBox="0 0 360 215" className="pf-spot-svg" role="img" aria-label="VogueCity multimodal captioning preview">
        <rect x="8" y="8" width="344" height="199" rx="14" fill={surface} stroke={border} />
        <rect x="26" y="30" width="106" height="150" rx="10" fill={bg} stroke={a1} strokeOpacity="0.45" />
        <circle cx="79" cy="94" r="34" fill={a1} fillOpacity="0.22" />
        <circle cx="79" cy="94" r="15" fill={a4} fillOpacity="0.52" />
        <text x="48" y="164" fill={a1} fontSize="10" fontFamily="JetBrains Mono, monospace">GRAD-CAM</text>
        <text x="150" y="52" fill={a2} fontSize="10" fontFamily="JetBrains Mono, monospace">ONNX LATE FUSION · INT8</text>
        <text x="150" y="84" fill={text} fontSize="13" fontFamily="Libre Baskerville, Georgia, serif">“Tailored wool overcoat</text>
        <text x="150" y="105" fill={text} fontSize="13" fontFamily="Libre Baskerville, Georgia, serif">with notched lapels and</text>
        <text x="150" y="126" fill={text} fontSize="13" fontFamily="Libre Baskerville, Georgia, serif">structured shoulders.”</text>
        <text x="150" y="166" fill={muted} fontSize="11" fontFamily="JetBrains Mono, monospace">METEOR 0.674 · BLEU-4 0.343</text>
      </svg>
    )
  }

  if (id === 'bemo') {
    return (
      <svg viewBox="0 0 360 215" className="pf-spot-svg" role="img" aria-label="BEMO autonomous hospital robot fleet simulation diagram">
        <rect x="8" y="8" width="344" height="199" rx="14" fill={surface} stroke={border} />
        <rect x="74" y="82" width="34" height="46" rx="6" fill={bg} stroke={border} />
        <rect x="160" y="112" width="52" height="22" rx="6" fill={bg} stroke={border} />
        <path d="M40 162 L122 162 L122 86 L228 86 L228 54 L314 54" fill="none" stroke={a1} strokeWidth="2.6" strokeDasharray="6 4" />
        <path d="M46 58 L168 58 L168 148 L298 148" fill="none" stroke={a2} strokeWidth="2" strokeDasharray="4 4" />
        <circle cx="122" cy="86" r="17" fill={a1} fillOpacity="0.2" />
        <circle cx="122" cy="86" r="6" fill={a1} />
        <circle cx="228" cy="148" r="14" fill={a2} fillOpacity="0.2" />
        <circle cx="228" cy="148" r="5.5" fill={a2} />
        <circle cx="314" cy="54" r="6" fill={a3} />
        <text x="26" y="32" fill={muted} fontSize="10" fontFamily="JetBrains Mono, monospace">ROS 2 · 3-ROBOT PSO DISPATCH</text>
        <text x="206" y="188" fill={a1} fontSize="11" fontFamily="JetBrains Mono, monospace">-61.1% EMERG. TIME</text>
      </svg>
    )
  }

  if (id === 'outperforming') {
    return (
      <svg viewBox="0 0 360 215" className="pf-spot-svg" role="img" aria-label="Outperforming ETF prediction curve">
        <rect x="8" y="8" width="344" height="199" rx="14" fill={surface} stroke={border} />
        <line x1="30" y1="176" x2="330" y2="176" stroke={border} />
        <line x1="30" y1="126" x2="330" y2="126" stroke={border} strokeDasharray="3 4" />
        <line x1="30" y1="76" x2="330" y2="76" stroke={border} strokeDasharray="3 4" />
        <path d="M32 162 C90 146, 140 124, 210 92 C258 70, 295 58, 326 44" fill="none" stroke={a1} strokeWidth="2.8" />
        <path d="M32 170 C105 158, 180 144, 326 116" fill="none" stroke={a2} strokeWidth="1.8" strokeDasharray="4 4" />
        <circle cx="326" cy="44" r="5" fill={a1} />
        <text x="26" y="32" fill={muted} fontSize="10" fontFamily="JetBrains Mono, monospace">WALK-FORWARD VALIDATION · 4M ROWS</text>
        <text x="242" y="192" fill={a1} fontSize="11" fontFamily="JetBrains Mono, monospace">AUC 0.757</text>
      </svg>
    )
  }

  if (id === 'fote') {
    return (
      <svg viewBox="0 0 360 215" className="pf-spot-svg" role="img" aria-label="Factions of the Elite Discord RPG production metrics">
        <rect x="8" y="8" width="344" height="199" rx="14" fill={surface} stroke={border} />
        <rect x="28" y="48" width="142" height="58" rx="10" fill={bg} stroke={border} />
        <rect x="190" y="48" width="142" height="58" rx="10" fill={bg} stroke={border} />
        <rect x="28" y="122" width="304" height="58" rx="10" fill={bg} stroke={a1} strokeOpacity="0.4" />
        <text x="42" y="72" fill={muted} fontSize="10" fontFamily="JetBrains Mono, monospace">ACTIVE PLAYERS</text>
        <text x="42" y="94" fill={a1} fontSize="18" fontWeight="700" fontFamily="JetBrains Mono, monospace">170+</text>
        <text x="204" y="72" fill={muted} fontSize="10" fontFamily="JetBrains Mono, monospace">DAILY COMMANDS</text>
        <text x="204" y="94" fill={a2} fontSize="18" fontWeight="700" fontFamily="JetBrains Mono, monospace">~1,000/day</text>
        <text x="42" y="146" fill={a4} fontSize="10" fontFamily="JetBrains Mono, monospace">SQLITE WAL + ASYNCIO LOCKS</text>
        <text x="42" y="166" fill={text} fontSize="12" fontFamily="Plus Jakarta Sans, sans-serif">Factions · Gacha · Party Battles · Market</text>
        <text x="28" y="32" fill={muted} fontSize="10" fontFamily="JetBrains Mono, monospace">PRODUCTION ON FLY.IO</text>
      </svg>
    )
  }

  if (id === 'learngram') {
    return (
      <svg viewBox="0 0 360 215" className="pf-spot-svg" role="img" aria-label="LearnGram RAG knowledge graph">
        <rect x="8" y="8" width="344" height="199" rx="14" fill={surface} stroke={border} />
        <line x1="88" y1="88" x2="178" y2="68" stroke={a2} strokeWidth="1.6" />
        <line x1="88" y1="88" x2="152" y2="144" stroke={a2} strokeWidth="1.6" />
        <line x1="178" y1="68" x2="272" y2="104" stroke={a1} strokeWidth="1.8" />
        <line x1="152" y1="144" x2="272" y2="104" stroke={a3} strokeWidth="1.6" />
        <circle cx="88" cy="88" r="14" fill={bg} stroke={a2} strokeWidth="2" />
        <circle cx="178" cy="68" r="16" fill={bg} stroke={a1} strokeWidth="2" />
        <circle cx="152" cy="144" r="13" fill={bg} stroke={a3} strokeWidth="2" />
        <circle cx="272" cy="104" r="18" fill={a1} fillOpacity="0.2" stroke={a1} strokeWidth="2" />
        <text x="26" y="32" fill={muted} fontSize="10" fontFamily="JetBrains Mono, monospace">PGVECTOR RAG · LLM-AS-A-JUDGE</text>
        <text x="26" y="190" fill={a1} fontSize="11" fontFamily="JetBrains Mono, monospace">3,100+ EMBEDDINGS · 1,000+ DOCS</text>
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 360 215" className="pf-spot-svg" role="img" aria-label={`${project?.title ?? 'Project'} preview`}>
      <rect x="8" y="8" width="344" height="199" rx="14" fill={surface} stroke={border} />
      <circle cx="290" cy="70" r="46" fill={a1} fillOpacity="0.14" />
      <circle cx="270" cy="140" r="30" fill={a2} fillOpacity="0.14" />
      <text x="28" y="42" fill={a2} fontSize="10" fontFamily="JetBrains Mono, monospace">{(project?.category ?? 'PROJECT').toUpperCase()}</text>
      <text x="28" y="94" fill={text} fontSize="18" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">{(project?.title ?? '').slice(0, 26)}</text>
      <text x="28" y="126" fill={a1} fontSize="12" fontFamily="JetBrains Mono, monospace">{project?.highlight ?? ''}</text>
      <text x="28" y="178" fill={muted} fontSize="11" fontFamily="JetBrains Mono, monospace">{(project?.stack ?? []).slice(0, 4).join(' · ')}</text>
    </svg>
  )
}
