'use client';

import { useState, useTransition } from 'react';
import { updateChannelUrl } from '@/actions/channel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export function ChannelConfig({ initialUrl }: { initialUrl?: string | null }) {
    const [url, setUrl] = useState(initialUrl || '');
    const [isPending, startTransition] = useTransition();
    const [msg, setMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setMsg(null);
        startTransition(async () => {
            const res = await updateChannelUrl(url);
            if (res.error) {
                setMsg({ type: 'error', text: res.error });
            } else {
                setMsg({ type: 'success', text: res.success || 'Updated' });
            }
        });
    };

    return (
        <Card className="mb-8">
            <CardHeader>
                <CardTitle>チャンネル設定</CardTitle>
                <CardDescription>エピソードを取得するためにStand.fmのチャンネルURLを設定してください。</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="flex gap-4 items-start">
                    <div className="flex-1 space-y-2">
                        <Input
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            placeholder="https://stand.fm/channels/..."
                            disabled={isPending}
                        />
                        {msg && (
                            <p className={`text-sm ${msg.type === 'error' ? 'text-red-500' : 'text-green-500'}`}>
                                {msg.text}
                            </p>
                        )}
                    </div>
                    <Button type="submit" disabled={isPending}>
                        {isPending ? '保存中...' : '保存'}
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}
