'use server';

import { fetchAudioUrl } from '@/lib/standfm';

export async function getEpisodeAudioUrl(episodeUrl: string): Promise<{ success?: boolean; url?: string; error?: string }> {
    if (!episodeUrl) return { error: "URLが不正です" };

    try {
        const url = await fetchAudioUrl(episodeUrl);
        if (url) {
            return { success: true, url };
        } else {
            return { error: "音声ファイルのURLが見つかりませんでした" };
        }
    } catch (error) {
        console.error("Failed to get audio URL:", error);
        return { error: "音声ファイルの取得に失敗しました" };
    }
}
