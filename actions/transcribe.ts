'use server';

import { auth } from '@/lib/auth';
import db from '@/lib/db';
import { fetchAudioUrl } from '@/lib/standfm';
import OpenAI from 'openai';
import { revalidatePath } from 'next/cache';

// Initialize OpenAI client
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

export async function transcribeEpisode(episodeUrl: string, audioUrl: string, title: string) {
    const session = await auth();
    if (!session?.user?.id) {
        return { error: "Unauthorized" };
    }

    // Check if already transcribed
    const existing = await db.transcription.findFirst({
        where: {
            userId: session.user.id,
            episodeUrl: episodeUrl,
        },
    });

    if (existing) {
        return { success: true, transcription: existing };
    }

    if (!process.env.OPENAI_API_KEY) {
        return { error: "OpenAI APIキーが設定されていません。" };
    }

    try {
        console.log('Fetching audio for:', title);

        let finalAudioUrl = audioUrl;

        // If audioUrl is empty (which happens with the new scraping method), fetch it from the episode page
        if (!finalAudioUrl && episodeUrl) {
            console.log('Audio URL missing, fetching from episode page:', episodeUrl);
            const fetchedUrl = await fetchAudioUrl(episodeUrl);
            if (fetchedUrl) {
                finalAudioUrl = fetchedUrl;
                console.log('Found audio URL:', finalAudioUrl);
            } else {
                return { error: "音声ファイルの取得に失敗しました (Audio URL lookup failed)" };
            }
        }

        if (!finalAudioUrl) {
            return { error: "音声URLが見つかりません。" };
        }

        console.log('Fetching audio file:', finalAudioUrl);
        const audioResponse = await fetch(finalAudioUrl);
        if (!audioResponse.ok) throw new Error('音声ファイルの取得に失敗しました');

        const audioBlob = await audioResponse.blob();
        const audioFile = new File([audioBlob], "audio.m4a", { type: "audio/mp4" });

        // Limit check? Whisper API has 25MB limit.
        // Stand.fm audio is usually m4a or mp3.
        if (audioFile.size > 25 * 1024 * 1024) {
            return { error: "音声ファイルのサイズが大きすぎます (>25MB)。" };
        }

        console.log('Sending to Whisper...');
        const transcription = await openai.audio.transcriptions.create({
            file: audioFile,
            model: "whisper-1",
            language: "ja", // Force Japanese for better results
        });

        console.log('Transcription complete.');

        // Save to DB
        const newTranscription = await db.transcription.create({
            data: {
                userId: session.user.id,
                episodeUrl,
                audioUrl,
                title,
                content: transcription.text,
            },
        });

        revalidatePath('/dashboard');
        return { success: true, transcription: newTranscription };

    } catch (error: any) {
        console.error('Transcription error:', error);

        let errorMessage = "文字起こしに失敗しました。";

        if (error.message) {
            if (error.message.includes('429') || error.message.includes('quota')) {
                errorMessage = "OpenAIのAPI利用枠を超過しました (429)。OpenAIの管理画面でプランと請求情報を確認してください。";
            } else if (error.message.includes('401')) {
                errorMessage = "OpenAI APIキーが無効です。";
            } else {
                errorMessage = error.message;
            }
        }

        return { error: errorMessage };
    }
}
