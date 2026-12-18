import { useId } from 'react';
import type { FormId, SpeakerId } from '../game/types';

export function OmnitrixSymbol({
  className = 'w-8 h-8',
  color = '#7cff1a',
  bezel = '#c4d0c8',
}: {
  className?: string;
  color?: string;
  bezel?: string;
}) {
  const clipId = useId();
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill={bezel} />
      <circle cx="32" cy="32" r="25" fill="#090e0a" />
      <clipPath id={clipId}>
        <circle cx="32" cy="32" r="22.5" />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <polygon points="8,8 56,8 35,32 56,56 8,56 29,32" fill={color} stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
      </g>
      <circle cx="32" cy="4.5" r="2.1" fill={color} />
      <circle cx="32" cy="59.5" r="2.1" fill={color} />
      <circle cx="4.5" cy="32" r="2.1" fill={color} />
      <circle cx="59.5" cy="32" r="2.1" fill={color} />
    </svg>
  );
}

/** Custom inline SVG classic-style BEN 10 title lockup. */
export function Ben10TitleLockup({ className = 'w-full max-w-[420px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 132" className={className} role="img" aria-label="Ben 10: Omnitrix Dawn">
      {/* Dark metallic slanted backing emblem */}
      <polygon points="18,16 398,10 382,92 4,98" fill="#0c130e" stroke="#7cff1a" strokeWidth="3.5" />
      <polygon points="24,22 390,16 376,86 12,92" fill="#131d16" />
      {/* Bold angular BEN */}
      <text
        x="34"
        y="76"
        fontFamily="'Chakra Petch', sans-serif"
        fontWeight="700"
        fontStyle="italic"
        fontSize="74"
        letterSpacing="-2"
        fill="#f4f8f5"
        stroke="#050a06"
        strokeWidth="6"
        paintOrder="stroke fill"
      >
        BEN
      </text>
      {/* Classic green 10 */}
      <text
        x="196"
        y="80"
        fontFamily="'Chakra Petch', sans-serif"
        fontWeight="700"
        fontStyle="italic"
        fontSize="82"
        letterSpacing="-4"
        fill="#7cff1a"
        stroke="#050a06"
        strokeWidth="6.5"
        paintOrder="stroke fill"
      >
        10
      </text>
      {/* Integrated Omnitrix crest inside the right flank */}
      <g transform="translate(308, 17)">
        <circle cx="34" cy="34" r="32" fill="#c4d0c8" stroke="#060a07" strokeWidth="4" />
        <circle cx="34" cy="34" r="25" fill="#090e0a" />
        <polygon points="16,14 52,14 37,34 52,54 16,54 31,34" fill="#7cff1a" stroke="#ffffff" strokeWidth="1.8" />
      </g>
      {/* Subtitle ribbon */}
      <polygon points="36,96 298,92 290,122 28,126" fill="#7cff1a" stroke="#060a07" strokeWidth="3" />
      <text
        x="48"
        y="115"
        fontFamily="'Chakra Petch', sans-serif"
        fontWeight="700"
        fontSize="19"
        letterSpacing="3.8"
        fill="#071009"
      >
        OMNITRIX DAWN
      </text>
    </svg>
  );
}

/** Crisp iconic classic Omnitrix black-silhouette / accent icon for each form. */
export function AlienSilhouette({
  id,
  className = 'w-8 h-8',
  fill = '#081009',
  accent = '#7cff1a',
}: {
  id: FormId;
  className?: string;
  fill?: string;
  accent?: string;
}) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {id === 'ben' && (
        <g fill={fill}>
          <path d="M18 26 L16 14 L25 18 L31 9 L37 17 L47 13 L45 26 C45 35 39 40 32 40 C25 40 19 35 18 26 Z" />
          <path d="M16 58 L20 42 L44 42 L48 58 Z" />
          <rect x="29" y="42" width="6" height="16" fill={accent} />
        </g>
      )}
      {id === 'heatblast' && (
        <g fill={fill}>
          {/* Flaming crown & broad volcanic shoulders */}
          <path d="M32 6 L38 17 L46 11 L43 24 C43 30 38 35 32 35 C26 35 21 30 21 24 L18 11 L26 17 Z" />
          <path d="M9 28 L20 34 L44 34 L55 28 L49 58 L39 58 L36 45 L28 45 L25 58 L15 58 Z" />
          <polygon points="25,25 30,27 26,28" fill={accent} />
          <polygon points="39,25 34,27 38,28" fill={accent} />
        </g>
      )}
      {id === 'fourarms' && (
        <g fill={fill}>
          {/* Towering silhouette with 4 muscular flexing arms */}
          <rect x="25" y="10" width="14" height="14" rx="3" />
          <polygon points="32,4 29,11 35,11" />
          <path d="M6 16 L15 16 L19 25 L45 25 L49 16 L58 16 L56 32 L46 33 L44 44 L20 44 L18 33 L8 32 Z" />
          <path d="M8 38 L20 39 L19 48 L10 52 Z" />
          <path d="M56 38 L44 39 L45 48 L54 52 Z" />
          <rect x="20" y="45" width="9" height="15" />
          <rect x="35" y="45" width="9" height="15" />
          <circle cx="29" cy="15" r="1.4" fill={accent} />
          <circle cx="35" cy="15" r="1.4" fill={accent} />
          <circle cx="29.5" cy="19" r="1.1" fill={accent} />
          <circle cx="34.5" cy="19" r="1.1" fill={accent} />
        </g>
      )}
      {id === 'xlr8' && (
        <g fill={fill}>
          {/* Swept-back pointed raptor helmet, sleek torso & curling tail */}
          <path d="M12 14 L42 12 L52 19 L40 26 L26 24 Z" />
          <path d="M26 25 L40 27 L34 44 L18 42 Z" />
          <path d="M19 40 C10 42 5 38 4 32 C10 34 15 34 21 34 Z" />
          <path d="M21 43 L16 54 L23 54 L28 44 Z" />
          <path d="M31 44 L38 54 L45 54 L36 43 Z" />
          <circle cx="19" cy="57" r="3.8" />
          <circle cx="42" cy="57" r="3.8" />
          <rect x="36" y="16" width="11" height="3" rx="1" fill={accent} />
        </g>
      )}
      {id === 'diamondhead' && (
        <g fill={fill}>
          {/* Faceted crystal head & jagged twin back shards */}
          <polygon points="32,6 41,20 37,32 27,32 23,20" />
          <polygon points="10,10 24,26 16,32" />
          <polygon points="54,10 40,26 48,32" />
          <polygon points="12,30 52,30 46,58 36,58 32,46 28,58 18,58" />
          <polygon points="48,34 61,52 50,52" />
          <rect x="26" y="21" width="4" height="2.2" fill={accent} />
          <rect x="34" y="21" width="4" height="2.2" fill={accent} />
        </g>
      )}
      {id === 'wildmutt' && (
        <g fill={fill}>
          {/* Quadrupedal hound with spiked dorsal mane */}
          <path d="M12 30 L18 22 L23 26 L29 18 L34 23 L42 18 L54 24 L56 32 L46 35 L42 32 L48 54 L39 54 L34 38 L22 40 L16 54 L9 54 L14 37 Z" />
          <line x1="39" y1="27" x2="39" y2="32" stroke={accent} strokeWidth="2" />
          <line x1="42.5" y1="27" x2="42.5" y2="32" stroke={accent} strokeWidth="2" />
          <line x1="46" y1="27" x2="46" y2="32" stroke={accent} strokeWidth="2" />
        </g>
      )}
      {id === 'greymatter' && (
        <g fill={fill}>
          {/* Oversized frog-like cranium & rectangular eyes */}
          <ellipse cx="32" cy="24" rx="22" ry="15" />
          <rect x="23" y="38" width="18" height="14" rx="4" />
          <path d="M15 41 L24 41 L23 47 L16 49 Z" />
          <path d="M49 41 L40 41 L41 47 L48 49 Z" />
          <path d="M23 51 L19 59 L28 59 L29 51 Z" />
          <path d="M41 51 L45 59 L36 59 L35 51 Z" />
          <rect x="15" y="21" width="12" height="7" rx="1.5" fill={accent} />
          <rect x="37" y="21" width="12" height="7" rx="1.5" fill={accent} />
          <rect x="20" y="21" width="2" height="7" fill={fill} />
          <rect x="42" y="21" width="2" height="7" fill={fill} />
        </g>
      )}
      {id === 'upgrade' && (
        <g fill={fill}>
          {/* Sleek domed head with iconic glowing ring eye */}
          <circle cx="32" cy="20" r="12" />
          <path d="M16 34 C16 30 48 30 48 34 L52 58 L42 58 L39 46 L25 46 L22 58 L12 58 Z" />
          <circle cx="32" cy="20" r="6" fill="none" stroke={accent} strokeWidth="2.8" />
          <path d="M20 40 L28 40 L31 44 M44 40 L36 40 L33 44" stroke={accent} strokeWidth="2" fill="none" />
        </g>
      )}
      {id === 'stinkfly' && (
        <g fill={fill}>
          {/* Wide outstretched 4 wings, 4 eyestalks & stinger tail */}
          <path d="M30 28 C16 14 4 16 6 28 C8 36 20 36 30 33 Z" />
          <path d="M34 28 C48 14 60 16 58 28 C56 36 44 36 34 33 Z" />
          <path d="M29 35 C18 37 12 43 16 48 C22 50 28 44 30 39 Z" />
          <path d="M35 35 C46 37 52 43 48 48 C42 50 36 44 34 39 Z" />
          <ellipse cx="32" cy="34" rx="6" ry="14" />
          <polygon points="32,48 28,60 36,60" />
          <circle cx="22" cy="14" r="3" fill={accent} />
          <circle cx="27" cy="11" r="2.6" fill={accent} />
          <circle cx="42" cy="14" r="3" fill={accent} />
          <circle cx="37" cy="11" r="2.6" fill={accent} />
          <path d="M29 22 L22 14 M30 21 L27 11 M35 22 L42 14 M34 21 L37 11" stroke={fill} strokeWidth="2" />
        </g>
      )}
      {id === 'ripjaws' && (
        <g fill={fill}>
          {/* Anglerfish lure & wide fanged jaw */}
          <path d="M32 16 C32 8 42 7 45 12" stroke={fill} strokeWidth="2.5" fill="none" />
          <circle cx="46" cy="13" r="3.2" fill={accent} />
          <polygon points="24,18 32,10 40,18" />
          <path d="M18 22 C18 16 46 16 46 22 L48 31 L16 31 Z" />
          <polygon points="20,31 23,36 26,31 29,36 32,31 35,36 38,31 41,36 44,31" fill={accent} />
          <path d="M14 38 L50 38 L44 58 L20 58 Z" />
          <polygon points="8,42 16,38 14,50" />
          <polygon points="56,42 48,38 50,50" />
        </g>
      )}
      {id === 'ghostfreak' && (
        <g fill={fill}>
          {/* Pointed hooded shroud curving into wispy phantom tail + single eye */}
          <path d="M34 6 C22 12 18 22 18 30 L10 44 L17 45 L21 38 L24 48 C22 54 16 58 10 58 C24 62 38 56 42 44 L47 38 L51 45 L56 42 L46 28 C46 18 42 10 34 6 Z" />
          <path d="M22 25 L42 22" stroke={accent} strokeWidth="1.6" />
          <circle cx="34" cy="23.5" r="4" fill={accent} />
          <circle cx="34" cy="23.5" r="1.5" fill={fill} />
        </g>
      )}
    </svg>
  );
}

/** Stylized classic cartoon-inspired inline SVG portraits for dialogue boxes. */
export function SpeakerPortrait({ speaker, className = 'w-16 h-16' }: { speaker: SpeakerId; className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <rect width="80" height="80" fill="#0d1610" />
      <polygon points="0,60 80,46 80,80 0,80" fill="#182b1e" />
      {speaker === 'ben' && (
        <g>
          <path d="M16 80 L22 58 L58 58 L64 80 Z" fill="#f2f5f2" stroke="#080d09" strokeWidth="2.5" />
          <rect x="35" y="58" width="10" height="22" fill="#141916" />
          <circle cx="40" cy="40" r="18" fill="#f4c29f" stroke="#080d09" strokeWidth="2.5" />
          <path d="M20 34 L18 17 L30 22 L39 10 L47 21 L60 15 L58 34 C54 26 26 26 20 34 Z" fill="#6b3e22" stroke="#080d09" strokeWidth="2.5" />
          <rect x="29" y="36" width="7" height="6" rx="1" fill="#ffffff" />
          <rect x="44" y="36" width="7" height="6" rx="1" fill="#ffffff" />
          <rect x="31" y="37" width="4" height="5" fill="#28c74a" />
          <rect x="46" y="37" width="4" height="5" fill="#28c74a" />
          <path d="M33 49 Q40 54 48 48" stroke="#6e3627" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>
      )}
      {speaker === 'gwen' && (
        <g>
          <path d="M16 80 L23 58 L57 58 L64 80 Z" fill="#2368b8" stroke="#080d09" strokeWidth="2.5" />
          <circle cx="40" cy="69" r="5" fill="#ffd166" />
          <path d="M18 52 C16 24 24 14 40 14 C56 14 64 24 62 52 L54 54 L54 34 L26 34 L26 54 Z" fill="#e05d19" stroke="#080d09" strokeWidth="2.5" />
          <circle cx="40" cy="40" r="16" fill="#f7c9aa" stroke="#080d09" strokeWidth="2.5" />
          <rect x="46" y="23" width="10" height="4" rx="1" fill="#4cb8ff" transform="rotate(14 46 23)" />
          <rect x="30" y="37" width="6" height="5" fill="#ffffff" />
          <rect x="44" y="37" width="6" height="5" fill="#ffffff" />
          <rect x="32" y="38" width="3.5" height="4" fill="#28c74a" />
          <rect x="46" y="38" width="3.5" height="4" fill="#28c74a" />
          <path d="M34 49 Q40 51 46 47" stroke="#854534" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </g>
      )}
      {speaker === 'max' && (
        <g>
          <path d="M10 80 L18 56 L62 56 L70 80 Z" fill="#c82333" stroke="#080d09" strokeWidth="2.5" />
          <circle cx="28" cy="69" r="5" fill="#ffd166" />
          <circle cx="52" cy="72" r="5" fill="#ffd166" />
          <rect x="22" y="22" width="36" height="36" rx="10" fill="#e5ad88" stroke="#080d09" strokeWidth="2.5" />
          <path d="M21 30 C21 16 59 16 59 30 L52 26 L28 26 Z" fill="#9aa4ab" stroke="#080d09" strokeWidth="2.5" />
          <rect x="28" y="34" width="9" height="3" fill="#8b969e" />
          <rect x="43" y="34" width="9" height="3" fill="#8b969e" />
          <circle cx="32.5" cy="40" r="2.6" fill="#1e2428" />
          <circle cx="47.5" cy="40" r="2.6" fill="#1e2428" />
          <path d="M33 49 Q40 53 47 49" stroke="#6e4333" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>
      )}
      {speaker === 'omnitrix' && (
        <g transform="translate(8,8)">
          <OmnitrixSymbol className="w-16 h-16" />
        </g>
      )}
      {speaker === 'drone' && (
        <g>
          <circle cx="40" cy="40" r="24" fill="#b8c4cc" stroke="#080d09" strokeWidth="3" />
          <rect x="14" y="35" width="52" height="10" fill="#1e242b" />
          <circle cx="40" cy="40" r="9" fill="#ff2434" stroke="#080d09" strokeWidth="2" />
          <circle cx="37" cy="37" r="3" fill="#ffb3b8" />
        </g>
      )}
    </svg>
  );
}
