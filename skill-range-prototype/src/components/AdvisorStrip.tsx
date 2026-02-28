// ============================================================
// AdvisorStrip.tsx — Single-line advisor message bar.
// Sits between HUD and city grid. Fades in/out.
// ============================================================

import type { AdvisorMessage } from '../game/advisorMessages';

interface Props {
  message: AdvisorMessage | null;
}

/** Convert **bold** markers to <strong> tags. */
function renderText(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g);
  return parts.map((part, i) =>
    i % 2 === 1
      ? <strong key={i} className="text-gray-100 font-semibold">{part}</strong>
      : <span key={i}>{part}</span>
  );
}

export default function AdvisorStrip({ message }: Props) {
  return (
    <div
      className="overflow-hidden transition-all duration-300 ease-out"
      style={{
        maxHeight: message ? 40 : 0,
        opacity: message ? 1 : 0,
      }}
    >
      {message && (
        <div className="bg-gray-800/80 backdrop-blur-sm px-4 py-1.5 text-center">
          <span className="text-[11px] text-gray-400 leading-tight">
            {renderText(message.text)}
          </span>
        </div>
      )}
    </div>
  );
}
