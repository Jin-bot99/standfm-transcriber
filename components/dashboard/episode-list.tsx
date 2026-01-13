'use client';
import { useState, useTransition } from 'react';
import { StandFmEpisode } from '@/lib/standfm';
import { Card, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { TranscriptionDialog } from './transcription-dialog';
import { transcribeEpisode } from '@/actions/transcribe';
import { getEpisodeAudioUrl } from '@/actions/episode';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

export function EpisodeList({ episodes }: { episodes: StandFmEpisode[] }) {
    const [selectedEpisode, setSelectedEpisode] = useState<StandFmEpisode | null>(null);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [isBulkTranscribing, startBulkTransaction] = useTransition();
    const [downloadingIds, setDownloadingIds] = useState<Set<string>>(new Set());

    if (!episodes || episodes.length === 0) return <div>エピソードが見つかりません。</div>;

    const toggleSelection = (guid: string) => {
        const newSet = new Set(selectedIds);
        if (newSet.has(guid)) {
            newSet.delete(guid);
        } else {
            newSet.add(guid);
        }
        setSelectedIds(newSet);
    };

    const toggleAll = () => {
        if (selectedIds.size === episodes.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(episodes.map(e => e.guid)));
        }
    };

    const handleDownload = async (ep: StandFmEpisode) => {
        setDownloadingIds(prev => new Set(prev).add(ep.guid));
        try {
            let url = ep.audioUrl;
            if (!url) {
                const res = await getEpisodeAudioUrl(ep.link);
                if (res.error || !res.url) {
                    toast.error(`ダウンロード失敗: ${res.error}`);
                    return;
                }
                url = res.url;
            }

            const link = document.createElement('a');
            // Use proxy API to force download
            const proxyUrl = `/api/download?url=${encodeURIComponent(url)}&title=${encodeURIComponent(ep.title)}`;
            link.href = proxyUrl;
            link.download = `${ep.title}.m4a`; // Fallback attribute, though header takes precedence
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (e) {
            toast.error('ダウンロード中にエラーが発生しました');
        } finally {
            setDownloadingIds(prev => {
                const next = new Set(prev);
                next.delete(ep.guid);
                return next;
            });
        }
    };

    const handleBulkDownload = () => {
        const selected = episodes.filter(e => selectedIds.has(e.guid));
        if (selected.length === 0) return;

        let delay = 0;
        selected.forEach((ep) => {
            setTimeout(() => handleDownload(ep), delay);
            delay += 1500; // Increased delay to be safe
        });
        toast.info(`${selected.length}件のダウンロードジョブを開始しまし`);
    };

    const handleBulkTranscribe = () => {
        const selected = episodes.filter(e => selectedIds.has(e.guid));
        if (selected.length === 0) return;

        startBulkTransaction(async () => {
            let successCount = 0;
            let failCount = 0;

            toast.info(`${selected.length}件の文字起こしを開始します...`);

            // Run efficiently? Maybe sequential to avoid rate limits?
            for (const ep of selected) {
                // Audio URL helps if available, but action will fetch if missing
                const res = await transcribeEpisode(ep.link, ep.audioUrl, ep.title);
                if (res.error) {
                    console.error(`Failed to transcribe ${ep.title}:`, res.error);
                    failCount++;
                } else {
                    successCount++;
                }
            }

            if (failCount > 0) {
                toast.warning(`完了: ${successCount}件, 失敗: ${failCount}件`);
            } else {
                toast.success(`すべての文字起こしが完了しました (${successCount}件)`);
            }
            setSelectedIds(new Set()); // Clear selection
        });
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between bg-gray-100 p-4 rounded-lg dark:bg-gray-800">
                <div className="flex items-center gap-2">
                    <Checkbox
                        checked={selectedIds.size === episodes.length && episodes.length > 0}
                        onCheckedChange={toggleAll}
                        id="select-all"
                    />
                    <label htmlFor="select-all" className="text-sm font-medium cursor-pointer">
                        すべて選択 ({selectedIds.size}/{episodes.length})
                    </label>
                </div>
                <div className="flex gap-2">
                    <Button
                        size="sm"
                        variant="outline"
                        disabled={selectedIds.size === 0}
                        onClick={handleBulkDownload}
                    >
                        一括ダウンロード
                    </Button>
                    <Button
                        size="sm"
                        disabled={selectedIds.size === 0 || isBulkTranscribing}
                        onClick={handleBulkTranscribe}
                    >
                        {isBulkTranscribing ? '処理中...' : '一括文字起こし'}
                    </Button>
                </div>
            </div>

            <div className="grid gap-4">
                {episodes.map((ep) => (
                    <Card key={ep.guid} className="p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div className="flex items-center gap-4 flex-1">
                            <Checkbox
                                checked={selectedIds.has(ep.guid)}
                                onCheckedChange={() => toggleSelection(ep.guid)}
                            />
                            <div className="flex-1">
                                <CardTitle className="text-lg font-bold">{ep.title}</CardTitle>
                                <CardDescription className="line-clamp-2 mt-1">{ep.description}</CardDescription>
                                <div className="text-xs text-gray-500 mt-2 flex gap-2">
                                    <span>{new Date(ep.pubDate).toLocaleDateString()}</span>
                                    <span>•</span>
                                    <span>{ep.duration}</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-2 shrink-0 ml-8 md:ml-0">
                            <Button variant="outline" size="sm" onClick={() => handleDownload(ep)} disabled={downloadingIds.has(ep.guid)}>
                                {downloadingIds.has(ep.guid) ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        準備中
                                    </>
                                ) : 'ダウンロード'}
                            </Button>
                            <Button size="sm" onClick={() => setSelectedEpisode(ep)}>文字起こし</Button>
                        </div>
                    </Card>
                ))}
            </div>

            <TranscriptionDialog
                episode={selectedEpisode}
                open={!!selectedEpisode}
                onOpenChange={(open) => !open && setSelectedEpisode(null)}
            />
        </div>
    );
}
