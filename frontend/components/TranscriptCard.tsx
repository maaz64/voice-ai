"use client";

import { FileText } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import ResultActions from "@/components/ResultActions";

interface TranscriptCardProps {
  transcript: string;
}

export default function TranscriptCard({ transcript }: TranscriptCardProps) {
  const words = transcript.split(/\s+/).filter(Boolean).length;

  return (
    <Card className="flex h-full flex-col animate-in fade-in-0 slide-in-from-bottom-2">
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center gap-2 text-base">
          <FileText className="h-4 w-4 text-primary" />
          Transcript
        </CardTitle>
        <ResultActions text={transcript} name="transcript" />
      </CardHeader>
      <CardContent className="flex-1">
        {/* Cap the height; Radix needs the limit on its viewport to scroll */}
        <ScrollArea className="[&>[data-radix-scroll-area-viewport]]:max-h-72">
          <p className="whitespace-pre-wrap pr-3 text-sm leading-relaxed text-muted-foreground">
            {transcript}
          </p>
        </ScrollArea>
      </CardContent>
      <CardFooter className="text-xs text-muted-foreground">
        {words} {words === 1 ? "word" : "words"}
      </CardFooter>
    </Card>
  );
}
