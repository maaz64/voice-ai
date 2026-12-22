"use client";

import { useState, useCallback } from "react";
import { FileText, Mic, RotateCcw, Sparkles, Upload, Zap } from "lucide-react";
import { toast } from "sonner";
import AudioRecorder from "@/components/AudioRecorder";
import FileUploader from "@/components/FileUploader";
import ModeToggle from "@/components/ModeToggle";
import ProcessingStatus from "@/components/ProcessingStatus";
import ProviderSelect from "@/components/ProviderSelect";
import SummaryCard from "@/components/SummaryCard";
import TranscriptCard from "@/components/TranscriptCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { transcribeAudio, TranscribeResult } from "@/lib/api";
import { Provider, getProvider } from "@/lib/providers";

type Tab = "record" | "upload";

const STEPS = [
  { icon: Mic, title: "Record or upload", text: "Use your mic, or drop in an audio file up to 25MB." },
  { icon: FileText, title: "Get the transcript", text: "A word-for-word transcript of everything said." },
  { icon: Sparkles, title: "Read the summary", text: "The main points in a few clear sentences." },
];

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<Tab>("record");
  const [provider, setProvider] = useState<Provider>("gemini");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<TranscribeResult | null>(null);

  const handleAudioReady = useCallback(
    async (file: File) => {
      setIsProcessing(true);
      setResult(null);
      try {
        const data = await transcribeAudio(file, provider);
        setResult(data);
        toast.success("Transcription complete!");
      } catch (err: unknown) {
        const e = err as { response?: { data?: { detail?: string } }; message?: string };
        toast.error(e?.response?.data?.detail || e?.message || "An unexpected error occurred.");
      } finally {
        setIsProcessing(false);
      }
    },
    [provider]
  );

  const handleTranscribeUpload = useCallback(async () => {
    if (!selectedFile) return;
    await handleAudioReady(selectedFile);
  }, [selectedFile, handleAudioReady]);

  const activeProvider = getProvider(provider)!;

  const handleClear = () => {
    setResult(null);
    setSelectedFile(null);
    setIsProcessing(false);
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab as Tab);
    handleClear();
  };

  return (
    <div className="relative flex min-h-screen flex-col">
      {/* Faint dot grid that fades out below the hero */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(hsl(var(--border))_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
      />
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <Mic className="h-4 w-4" />
            </div>
            <span className="font-semibold tracking-tight">VoiceScribe AI</span>
          </div>
          <div className="flex items-center gap-2">
            <ProviderSelect value={provider} onChange={setProvider} disabled={isProcessing} />
            <Separator orientation="vertical" className="h-6" />
            <ModeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6">
        <section className="mb-10 text-center">
          <Badge variant="outline" className="mb-4 gap-1.5 bg-background/60 px-3 py-1 text-xs font-medium">
            <Zap className="h-3.5 w-3.5" />
            Powered by Gemini &amp; Hugging Face
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
            Transcribe &amp; summarize
            <span className="block bg-gradient-to-b from-foreground/90 to-muted-foreground bg-clip-text pb-1 text-transparent">
              any audio instantly
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Record from your mic or upload an audio file. Get a full transcript and an
            AI-powered summary in seconds.
          </p>
        </section>

        <Card className="mx-auto mb-10 max-w-2xl shadow-lg shadow-black/5 dark:shadow-black/40">
          <CardHeader className="flex-row items-start justify-between gap-4 space-y-0 pb-4">
            <div className="space-y-1">
              <CardTitle className="text-lg">New transcription</CardTitle>
              <CardDescription>Record your voice or upload an audio file.</CardDescription>
            </div>
            <Badge variant="secondary" className="shrink-0 gap-1.5 font-medium">
              <activeProvider.icon className="h-3 w-3" />
              {activeProvider.badge}
            </Badge>
          </CardHeader>
          <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6">
            <Tabs value={activeTab} onValueChange={handleTabChange}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger id="tab-record" value="record" disabled={isProcessing} className="gap-2">
                  <Mic className="h-4 w-4" />
                  Record
                </TabsTrigger>
                <TabsTrigger id="tab-upload" value="upload" disabled={isProcessing} className="gap-2">
                  <Upload className="h-4 w-4" />
                  Upload
                </TabsTrigger>
              </TabsList>
              <TabsContent value="record">
                <AudioRecorder onAudioReady={handleAudioReady} disabled={isProcessing} />
              </TabsContent>
              <TabsContent value="upload">
                <FileUploader
                  selectedFile={selectedFile}
                  onFileSelected={setSelectedFile}
                  onTranscribe={handleTranscribeUpload}
                  disabled={isProcessing}
                />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {!result && !isProcessing && (
          <section className="mx-auto grid max-w-3xl grid-cols-1 gap-6 sm:grid-cols-3">
            {STEPS.map((step, i) => (
              <div key={step.title} className="flex flex-col items-center text-center">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border bg-background shadow-sm">
                  <step.icon className="h-4 w-4" />
                </div>
                <p className="text-sm font-medium">
                  <span className="mr-1 text-muted-foreground">{i + 1}.</span>
                  {step.title}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{step.text}</p>
              </div>
            ))}
          </section>
        )}

        {isProcessing && <ProcessingStatus />}

        {result && !isProcessing && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight">Results</h2>
              <Button id="clear-btn" variant="outline" size="sm" onClick={handleClear}>
                <RotateCcw />
                New recording
              </Button>
            </div>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <TranscriptCard transcript={result.transcript} />
              <SummaryCard
                summary={result.summary}
                providerUsed={result.provider_used}
                durationSeconds={result.duration_seconds}
              />
            </div>
          </section>
        )}
      </main>

      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        VoiceScribe AI &mdash; Built with Next.js, FastAPI &amp; shadcn/ui &middot; Powered by{" "}
        <a
          href="https://aistudio.google.com"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Google Gemini
        </a>{" "}
        &amp;{" "}
        <a
          href="https://huggingface.co"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Hugging Face
        </a>
      </footer>
    </div>
  );
}
