"use client";

import { useState, useCallback } from "react";
import { AlertCircle, FileAudio, Upload, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface FileUploaderProps {
  selectedFile: File | null;
  onFileSelected: (file: File | null) => void;
  onTranscribe: () => void;
  disabled?: boolean;
}

const ALLOWED_TYPES = [".mp3", ".wav", ".m4a", ".ogg", ".webm"];
const MAX_MB = 25;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function FileUploader({
  selectedFile,
  onFileSelected,
  onTranscribe,
  disabled,
}: FileUploaderProps) {
  const [dragging, setDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const validateAndSet = useCallback(
    (file: File) => {
      setFileError(null);
      const ext = "." + file.name.split(".").pop()?.toLowerCase();

      if (!ALLOWED_TYPES.includes(ext)) {
        onFileSelected(null);
        setFileError(`Unsupported format. Please upload: ${ALLOWED_TYPES.join(", ")}`);
        return;
      }
      if (file.size > MAX_MB * 1024 * 1024) {
        onFileSelected(null);
        setFileError(`File too large. Maximum allowed size is ${MAX_MB}MB.`);
        return;
      }
      onFileSelected(file);
    },
    [onFileSelected]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) validateAndSet(file);
    },
    [validateAndSet]
  );

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) validateAndSet(file);
    // Let the same file be picked again after clearing it
    e.target.value = "";
  };

  const clearFile = () => {
    onFileSelected(null);
    setFileError(null);
  };

  return (
    <div className="flex flex-col gap-4 py-4">
      {/* Drop zone */}
      <label
        id="file-drop-zone"
        htmlFor="audio-file-input"
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-muted-foreground/25 px-6 py-10 text-center transition-colors",
          dragging ? "border-primary bg-primary/5" : "hover:border-primary/50 hover:bg-accent/50",
          disabled && "pointer-events-none opacity-50"
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={!disabled ? onDrop : undefined}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Upload className="h-5 w-5" />
        </div>
        <div>
          <p className="font-medium">Drag &amp; drop your audio file</p>
          <p className="mt-1 text-sm text-muted-foreground">
            or <span className="text-primary underline underline-offset-4">browse files</span>
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          {ALLOWED_TYPES.join(", ")} · Max {MAX_MB}MB
        </p>
        <input
          id="audio-file-input"
          type="file"
          accept={ALLOWED_TYPES.join(",")}
          className="sr-only"
          onChange={onInputChange}
          disabled={disabled}
        />
      </label>

      {fileError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{fileError}</AlertDescription>
        </Alert>
      )}

      {selectedFile && !fileError && (
        <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/40 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <FileAudio className="h-5 w-5 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{selectedFile.name}</p>
              <p className="text-xs text-muted-foreground">{formatBytes(selectedFile.size)}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={clearFile}
            disabled={disabled}
            aria-label="Remove file"
            className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
          >
            <X />
          </Button>
        </div>
      )}

      <Button
        id="transcribe-btn"
        size="lg"
        onClick={onTranscribe}
        disabled={!selectedFile || !!fileError || disabled}
        className="w-full"
      >
        <Upload />
        Transcribe audio
      </Button>
    </div>
  );
}
