import React from "react"
import { Sparkles, FlaskConical } from "lucide-react"
import { Badge } from "@/components/ui/badge"

export function SourceBadge({ isDemo, notice }: { isDemo: boolean; notice?: string }) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {isDemo ? (
        <Badge variant="amber" className="gap-1 text-[11px]">
          <FlaskConical className="w-3 h-3" /> Demo Fallback Output
        </Badge>
      ) : (
        <Badge variant="violet" className="gap-1 text-[11px]">
          <Sparkles className="w-3 h-3" /> Live AI Output
        </Badge>
      )}
      {notice && <span className="text-xs text-muted-foreground">{notice}</span>}
    </div>
  )
}

