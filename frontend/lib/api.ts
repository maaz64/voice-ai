import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Long recordings can take several minutes to process
const TIMEOUT_MINUTES = 10;

export interface TranscribeResult {
    transcript: string;
    summary: string;
    duration_seconds: number;
    provider_used: string;
}

export async function transcribeAudio(
    file: File,
    provider: "gemini" | "huggingface" = "gemini"
): Promise<TranscribeResult> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("provider", provider);

    try {
        const response = await axios.post<TranscribeResult>(
            `${API_URL}/api/transcribe`,
            formData,
            {
                headers: { "Content-Type": "multipart/form-data" },
                timeout: TIMEOUT_MINUTES * 60 * 1000,
            }
        );
        return response.data;
    } catch (err) {
        if (axios.isAxiosError(err) && err.code === "ECONNABORTED") {
            throw new Error(
                `Processing took longer than ${TIMEOUT_MINUTES} minutes. Try a shorter audio file.`
            );
        }
        throw err;
    }
}
