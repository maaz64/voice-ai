import { Boxes, Sparkles, type LucideIcon } from "lucide-react";

export type Provider = "gemini" | "huggingface";

export interface ProviderOption {
  value: Provider;
  label: string;
  icon: LucideIcon;
  /** Models used, shown under the label in the dropdown. */
  description: string;
  /** Short model name shown on the result card. */
  badge: string;
}

export const PROVIDERS: ProviderOption[] = [
  {
    value: "gemini",
    label: "Gemini",
    icon: Sparkles,
    description: "gemini-2.5-flash-lite · one model for transcript and summary",
    badge: "Gemini 2.5 Flash Lite",
  },
  {
    value: "huggingface",
    label: "Hugging Face",
    icon: Boxes,
    description: "Whisper large-v3-turbo (speech to text) + BART large CNN (summary)",
    badge: "Whisper + BART",
  },
];

export function getProvider(value: string | undefined): ProviderOption | undefined {
  return PROVIDERS.find((p) => p.value === value);
}
