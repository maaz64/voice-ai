"use client";

import { Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface ProcessingStatusProps {
  message?: string;
}

export default function ProcessingStatus({
  message = "Processing your audio...",
}: ProcessingStatusProps) {
  return (
    <div className="space-y-6 animate-in fade-in-0" role="status" aria-live="polite">
      <div className="flex items-center justify-center gap-3 text-sm">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span className="font-medium">{message}</span>
        <span className="hidden text-muted-foreground sm:inline">
          This may take a moment depending on audio length
        </span>
      </div>

      {/* Placeholders shaped like the result cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {[0, 1].map((card) => (
          <Card key={card}>
            <CardHeader>
              <Skeleton className="h-5 w-32" />
            </CardHeader>
            <CardContent className="space-y-3">
              {[100, 92, 84, 70].map((w) => (
                <Skeleton key={w} className="h-3" style={{ width: `${w}%` }} />
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
