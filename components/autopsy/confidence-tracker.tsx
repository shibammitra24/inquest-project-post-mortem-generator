type ConfidenceLevel = 'LOW' | 'MEDIUM' | 'HIGH' | null

export interface HypothesisState {
  text: string | null
  level: ConfidenceLevel
}

export interface ConfidenceState {
  H1: HypothesisState
  H2: HypothesisState
  H3: HypothesisState
}

const DOT_COLOR: Record<string, string> = {
  LOW: 'bg-green-500',
  MEDIUM: 'bg-amber-400',
  HIGH: 'bg-red-400',
}

function dot(level: ConfidenceLevel) {
  return level ? DOT_COLOR[level] : 'bg-muted-foreground/30'
}

export function ConfidenceTracker({ state }: { state: ConfidenceState }) {
  const entries = (['H1', 'H2', 'H3'] as const).map((key) => ({
    key,
    ...state[key],
  }))

  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        Hypotheses
      </p>
      {entries.map(({ key, text, level }) => (
        <div key={key} className="flex items-start gap-2">
          <span
            className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full transition-colors duration-500 ${dot(level)}`}
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground">{key}</p>
            <p className="text-xs text-muted-foreground truncate max-w-[176px]">
              {text
                ? text.length > 35
                  ? text.slice(0, 35) + '…'
                  : text
                : 'Scanning codebase...'}
            </p>
            {level && (
              <p className="text-[10px] font-medium mt-0.5 text-muted-foreground uppercase tracking-wide">
                {level}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
