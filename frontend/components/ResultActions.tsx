"use client";

import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface ResultActionsProps {
  /** Text to copy or download. */
  text: string;
  /** Used for button ids and the downloaded file name, e.g. "transcript". */
  name: string;
}

export default function ResultActions({ text, name }: ResultActionsProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy. Your browser blocked clipboard access.");
    }
  };

  const handleDownload = () => {
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex items-center gap-1">
      <Button id={`copy-${name}-btn`} variant="ghost" size="sm" onClick={handleCopy}>
        {copied ? <Check /> : <Copy />}
        {copied ? "Copied" : "Copy"}
      </Button>
      <Button id={`download-${name}-btn`} variant="ghost" size="sm" onClick={handleDownload}>
        <Download />
        Download
      </Button>
    </div>
  );
}
