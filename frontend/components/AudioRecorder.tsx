"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { Mic, Square } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SILENCE_MS = 15_000;
const RMS_THRESHOLD = 0.03;
// Relative heights of the level meter bars
const METER_BARS = [0.35, 0.6, 0.85, 1, 0.85, 0.6, 0.35];

function getRecordingError(err: unknown): string {
  const name = err instanceof DOMException ? err.name : "";
  switch (name) {
    case "NotAllowedError":
      return "Microphone access denied. Please allow microphone access in your browser.";
    case "NotFoundError":
      return "No microphone found. Please connect one and try again.";
    case "NotReadableError":
      return "Your microphone could not be started. Another app may be using it.";
    default:
      return `Could not start recording: ${err instanceof Error ? err.message : "unknown error"}`;
  }
}

interface AudioRecorderProps {
  onAudioReady: (file: File) => void;
  disabled?: boolean;
}

export default function AudioRecorder({ onAudioReady, disabled }: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Speech/silence detection (VAD-lite)
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const vadRafRef = useRef<number | null>(null);

  const lastNonSilentAtRef = useRef<number>(0);
  const hasSpokenRef = useRef<boolean>(false);
  const discardOnStopRef = useRef<boolean>(false);
  const stoppingRef = useRef<boolean>(false);
  const mountedRef = useRef<boolean>(false);
  // Live mic level, written straight to the DOM to avoid re-rendering every frame
  const meterRef = useRef<HTMLDivElement | null>(null);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const cleanup = useCallback(() => {
    if (vadRafRef.current) cancelAnimationFrame(vadRafRef.current);
    vadRafRef.current = null;

    analyserRef.current = null;

    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;

    mediaRecorderRef.current = null;
    stoppingRef.current = false;
  }, []);

  const stopRecording = useCallback(() => {
    if (!mediaRecorderRef.current) return;
    if (stoppingRef.current) return;

    stoppingRef.current = true;
    try {
      if (mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
    } catch {
      cleanup();
    } finally {
      setIsRecording(false);
    }
  }, [cleanup]);

  const startVadLoop = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) return;

    const buffer = new Uint8Array(analyser.fftSize);

    const tick = () => {
      if (
        !mediaRecorderRef.current ||
        mediaRecorderRef.current.state === "inactive"
      ) {
        return;
      }

      analyser.getByteTimeDomainData(buffer);

      let sumSq = 0;
      for (let i = 0; i < buffer.length; i++) {
        const v = (buffer[i] - 128) / 128;
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / buffer.length);
      meterRef.current?.style.setProperty("--level", Math.min(1, rms * 8).toFixed(3));

      const now = Date.now();
      if (rms >= RMS_THRESHOLD) {
        lastNonSilentAtRef.current = now;
        hasSpokenRef.current = true;
      }

      // If the silence limit is reached, stop (and discard if nothing was said)
      if (now - lastNonSilentAtRef.current >= SILENCE_MS) {
        discardOnStopRef.current = !hasSpokenRef.current;
        stopRecording();
        return;
      }

      vadRafRef.current = requestAnimationFrame(tick);
    };

    vadRafRef.current = requestAnimationFrame(tick);
  }, [stopRecording]);

  const startRecording = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error("Recording needs a secure page. Open the app on localhost or over HTTPS.");
      return;
    }
    if (
      typeof MediaRecorder === "undefined" ||
      !MediaRecorder.isTypeSupported("audio/webm")
    ) {
      toast.error(
        "This browser can't record in a supported format. Try another browser, or upload a file instead."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        // The user left this tab while the permission prompt was open
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const recorder = new MediaRecorder(stream, { mimeType });

      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        try {
          if (!discardOnStopRef.current) {
            const blob = new Blob(chunksRef.current, { type: mimeType });
            const file = new File([blob], `recording-${Date.now()}.webm`, {
              type: mimeType,
            });
            onAudioReady(file);
          }
        } finally {
          cleanup();
        }
      };

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      analyserRef.current = analyser;
      source.connect(analyser);

      const now = Date.now();
      lastNonSilentAtRef.current = now;
      hasSpokenRef.current = false;
      discardOnStopRef.current = false;
      stoppingRef.current = false;

      recorder.start(100);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setElapsed(0);

      timerRef.current = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);

      startVadLoop();
    } catch (err) {
      cleanup();
      toast.error(getRecordingError(err));
    }
  }, [cleanup, onAudioReady, startVadLoop]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      // Leaving the tab stops the mic; don't submit the unfinished recording
      discardOnStopRef.current = true;
      cleanup();
    };
  }, [cleanup]);

  return (
    <div className="flex flex-col items-center gap-5 py-8">
      <div className="relative rounded-full bg-muted/60 p-3 ring-1 ring-border">
        {isRecording && (
          <span className="absolute inset-0 animate-ping rounded-full bg-destructive/40" />
        )}
        <Button
          id="record-btn"
          size="icon"
          variant={isRecording ? "destructive" : "default"}
          onClick={isRecording ? stopRecording : startRecording}
          disabled={disabled}
          aria-label={isRecording ? "Stop recording" : "Start recording"}
          className={cn(
            "relative h-20 w-20 rounded-full shadow-lg transition-transform [&_svg]:size-8",
            !disabled && "hover:scale-105",
            isRecording ? "shadow-destructive/30" : "shadow-primary/30"
          )}
        >
          {isRecording ? <Square className="fill-current" /> : <Mic />}
        </Button>
      </div>

      {isRecording ? (
        <div className="flex flex-col items-center gap-2">
          <Badge variant="destructive" className="gap-1.5 uppercase tracking-wide">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
            Recording
          </Badge>
          <div
            ref={meterRef}
            aria-hidden
            className="flex h-8 items-center gap-1"
            style={{ "--level": 0 } as React.CSSProperties}
          >
            {METER_BARS.map((weight, i) => (
              <span
                key={i}
                className="w-1 origin-center rounded-full bg-foreground/70 transition-transform duration-75"
                style={{ height: "100%", transform: `scaleY(calc(0.15 + var(--level) * ${weight}))` }}
              />
            ))}
          </div>
          <span id="recording-timer" className="font-mono text-3xl font-semibold tabular-nums">
            {formatTime(elapsed)}
          </span>
          <p className="text-sm text-muted-foreground">
            Auto-stops after {SILENCE_MS / 1000}s of silence
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-1 text-center">
          <p className="text-sm font-medium">Click to start recording</p>
          <p className="text-xs text-muted-foreground">
            Stops when you click again, or after {SILENCE_MS / 1000}s of silence
          </p>
        </div>
      )}
    </div>
  );
}
