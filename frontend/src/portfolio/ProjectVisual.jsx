const BASE = import.meta.env?.BASE_URL ?? '/'

export const PROJECT_IMAGES = {
  voguecity: { src: `${BASE}images/voguecity.png`, alt: 'VogueCity multimodal fashion captioning studio interface', fit: 'cover' },
  bemo: { src: `${BASE}images/bemo.gif`, alt: 'BEMO autonomous 3-robot hospital fleet simulation in ROS 2', fit: 'contain' },
  outperforming: { src: `${BASE}images/outperforming.png`, alt: 'Outperforming ETF screener UI with score distribution, model agreement, and sparklines', fit: 'cover' },
  fote: { src: `${BASE}images/fote.png`, alt: 'Factions of the Elite Discord RPG grid-based mini-game embed', fit: 'contain' },
  learngram: { src: `${BASE}images/learngram.png`, alt: 'LearnGram RAG-powered technical study feed interface', fit: 'cover' },
  visionai: { src: `${BASE}images/visionai.png`, alt: 'VisionAI batched object detection workbench screenshot', fit: 'cover' },
  zero2synced: { src: `${BASE}images/zero2synced.png`, alt: 'Zero2Synced AI data pipeline agent dashboard', fit: 'cover' },
  'endless-hour': { src: `${BASE}images/endless-hour.png`, alt: 'Endless Hour 2D action platformer environment artwork', fit: 'cover' },
  'smart-parking-system': { src: `${BASE}images/smart-parking-system.jpg`, alt: 'Smart Parking System Arduino hardware prototype with RFID, LCD, IR sensors, and servo gate', fit: 'cover' },
}

export default function ProjectVisual({ project, palette }) {
  const { surface, bg, text, muted, a1, a2, a3, a4, border } = palette
  const id = project?.id ?? ''
  const media = PROJECT_IMAGES[id]

  if (media) {
    return (
      <div className="pf-media-frame">
        <img
          src={media.src}
          alt={media.alt}
          className={`pf-media-img${media.fit === 'contain' ? ' is-contain' : ''}`}
          loading="lazy"
        />
      </div>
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
