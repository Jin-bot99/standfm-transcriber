'use server';

import { auth } from '@/lib/auth';
import db from '@/lib/db';
import { getChannelFeed } from '@/lib/standfm';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const ChannelUrlSchema = z.object({
    url: z.string().url().refine((val) => val.includes('stand.fm/channels/'), {
        message: "有効なStand.fmのチャンネルURLを入力してください",
    }),
});

export async function updateChannelUrl(url: string) {
    const session = await auth();
    if (!session?.user?.id) {
        return { error: "Unauthorized" };
    }

    const result = ChannelUrlSchema.safeParse({ url });
    if (!result.success) {
        return { error: result.error.issues[0].message };
    }

    try {
        await db.user.update({
            where: { id: session.user.id },
            data: { channelUrl: result.data.url },
        });
        revalidatePath('/dashboard');
        return { success: "チャンネルURLを更新しました！" };
    } catch (error) {
        return { error: "チャンネルURLの更新に失敗しました" };
    }
}

export async function getMyChannel() {
    const session = await auth();
    if (!session?.user?.id) return null;

    const user = await db.user.findUnique({
        where: { id: session.user.id },
    });

    if (!user?.channelUrl) return null;

    // Fetch RSS data
    const feed = await getChannelFeed(user.channelUrl);
    return { ...feed, channelUrl: user.channelUrl };
}
