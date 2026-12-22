"use client";

import { Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import ResultActions from "@/components/ResultActions";
import { getProvider } from "@/lib/providers";

interface SummaryCardProps {
  summary: string;
  providerUsed?: string;
  durationSeconds?: number;
}

export default function SummaryCard({ summary, providerUsed, durationSeconds }: SummaryCardProps) {
  return (
    <Card className="flex h-full flex-col animate-in fade-in-0 slide-in-from-bottom-2">
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-4 w-4 text-primary" />
          AI Summary
        </CardTitle>
        <ResultActions text={summary} name="summary" />
      </CardHeader>
      <CardContent className="flex-1">
        <p className="text-sm leading-relaxed">{summary}</p>
      </CardContent>
      {(providerUsed || durationSeconds !== undefined) && (
        <CardFooter className="flex-wrap gap-3 text-xs text-muted-foreground">
          {providerUsed && (
            <Badge variant="secondary" className="gap-1 font-medium">
              <Sparkles className="h-3 w-3" />
              {getProvider(providerUsed)?.badge ?? providerUsed}
            </Badge>
          )}
          {durationSeconds !== undefined && <span>Processed in {durationSeconds}s</span>}
        </CardFooter>
      )}
    </Card>
  );
}
