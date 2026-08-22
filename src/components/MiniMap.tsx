import { Card, CardContent } from '@/components/ui/card'

/**
 * Static preview of a generated world.
 *
 * Sized to survive a four-across grid, so labels stay on one line and the goal
 * clamps rather than reflowing the card to a different height than its neighbours.
 */
export function MiniMap({
  subject,
  goal,
  rows,
}: {
  subject: string
  goal: string
  rows: { emoji: string; label: string }[][]
}) {
  return (
    <Card className="bg-card/40 h-full py-5">
      <CardContent className="flex h-full flex-col gap-4 px-4">
        <div>
          <p className="text-foreground/80 line-clamp-2 text-[13px] leading-snug">“{goal}”</p>
          <p className="text-brand mt-2.5 text-[10px] leading-tight tracking-[0.14em]">
            {subject}
          </p>
        </div>

        <div className="mt-auto space-y-1.5">
          {rows.map((row, i) => (
            <div
              key={i}
              className="flex flex-wrap justify-center gap-1"
              style={{
                opacity: i === rows.length - 1 ? 0.4 : 1 - i * 0.1,
                filter: i === rows.length - 1 ? 'blur(2.5px)' : undefined,
              }}
            >
              {row.map((n) => (
                <span
                  key={n.label}
                  className="border-border bg-secondary/60 text-foreground/75 flex items-center gap-1 rounded-md border px-1.5 py-1 text-[10px] whitespace-nowrap"
                >
                  <span className="text-[11px]">{n.emoji}</span>
                  {n.label}
                </span>
              ))}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
