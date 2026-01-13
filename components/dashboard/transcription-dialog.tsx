'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { transcribeEpisode } from '@/actions/transcribe';
import { toast } from 'sonner';
import { StandFmEpisode } from '@/lib/standfm';
import { Copy } from 'lucide-react';

interface TranscriptionDialogProps {
    episode: StandFmEpisode | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function TranscriptionDialog({ episode, open, onOpenChange }: TranscriptionDialogProps) {
    const [transcription, setTranscription] = useState('');
    const [isPending, startTransition] = useTransition();

    const handleTranscribe = () => {
        if (!episode) return;

        startTransition(async () => {
            console.log('Starting transcription for:', episode.title);
            toast.info('文字起こしを開始します... 数分かかる場合があります。');

            try {
                const result = await transcribeEpisode(episode.link, episode.audioUrl, episode.title);
                console.log('Transcription result:', result);

                if (result.error) {
                    console.error('Transcription error:', result.error);
                    toast.error(result.error);
                } else if (result.transcription) {
                    console.log('Transcription content length:', result.transcription.content.length);
                    setTranscription(result.transcription.content);
                    toast.success('文字起こしが完了しました！');
                } else {
                    console.warn('No transcription and no error returned');
                }
            } catch (e) {
                console.error('Transcription exception:', e);
                toast.error('予期せぬエラーが発生しました');
            }
        });
    };

    const handleCopy = () => {
        const textToCopy = `# ${episode?.title}\n\n${transcription}`;
        navigator.clipboard.writeText(textToCopy);
        toast.success('クリップボードにコピーしました（Markdown形式）');
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl h-[80vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>{episode?.title}</DialogTitle>
                    <DialogDescription>
                        {isPending ? '音声データを確認・文字起こし中...' : '文字起こし結果を確認・コピー'}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 min-h-0 py-4">
                    {transcription || isPending ? (
                        <Textarea
                            value={transcription}
                            onChange={(e) => setTranscription(e.target.value)}
                            className="h-full resize-none font-mono text-sm leading-relaxed"
                            placeholder="ここに文字起こし結果が表示されます..."
                            disabled={isPending}
                        />
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                            <p className="text-gray-500">
                                下のボタンをクリックして、AIによる文字起こしを開始してください。<br />
                                (再生時間: {episode?.duration})
                            </p>
                            <Button onClick={handleTranscribe}>
                                文字起こしを開始
                            </Button>
                        </div>
                    )}
                </div>

                <DialogFooter className="sm:justify-between gap-2">
                    <div className="text-xs text-gray-500 self-center">
                        {isPending && "処理中です。このウィンドウを閉じないでください。"}
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={() => onOpenChange(false)}>
                            閉じる
                        </Button>
                        {transcription && (
                            <Button onClick={handleCopy}>
                                <Copy className="mr-2 h-4 w-4" />
                                Note用にコピー
                            </Button>
                        )}
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
