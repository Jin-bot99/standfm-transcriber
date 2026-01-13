import { auth, signOut } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getMyChannel } from "@/actions/channel";
import { ChannelConfig } from "@/components/dashboard/channel-config";
import { EpisodeList } from "@/components/dashboard/episode-list";

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
    const session = await auth();
    if (!session) redirect("/login");

    const channelData = await getMyChannel();

    return (
        <div className="flex min-h-screen flex-col bg-gray-50/50 dark:bg-gray-950">
            <header className="px-4 lg:px-6 h-14 flex items-center border-b justify-between bg-white dark:bg-gray-950 sticky top-0 z-10">
                <div className="font-bold text-lg">Stand.fm 文字起こし</div>
                <div className="flex items-center gap-4">
                    <span className="text-sm text-gray-500 hidden sm:inline">{session.user?.email}</span>
                    <form action={async () => {
                        "use server"
                        await signOut({ redirectTo: "/" });
                    }}>
                        <Button variant="ghost" size="sm">ログアウト</Button>
                    </form>
                </div>
            </header>
            <main className="flex-1 p-4 md:p-8 max-w-5xl mx-auto w-full">
                <h1 className="text-3xl font-bold mb-6">ダッシュボード</h1>

                <ChannelConfig initialUrl={channelData?.channelUrl} />

                {channelData ? (
                    <div className="mt-8 space-y-6">
                        <div className="flex items-center gap-4 p-4 bg-white dark:bg-gray-900 rounded-lg shadow-sm border">
                            {channelData.imageUrl && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={channelData.imageUrl} alt="Channel" className="w-16 h-16 rounded-full border border-gray-200" />
                            )}
                            <div>
                                <h2 className="text-xl font-bold">{channelData.title}</h2>
                                <div className="flex items-center gap-2">
                                    <p className="text-gray-500 text-sm line-clamp-1">{channelData.description}</p>
                                    <a href={channelData.link} target="_blank" rel="noreferrer" className="text-xs text-blue-500 hover:underline">Stand.fmで開く</a>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-semibold">最新エピソード</h3>
                            {/* Placeholder for bulk actions */}
                        </div>

                        <EpisodeList episodes={channelData.episodes || []} />
                    </div>
                ) : (
                    <div className="text-center py-12 text-gray-500 bg-white dark:bg-gray-900 rounded-lg border border-dashed">
                        <p>上にStand.fmのチャンネルURL (例: https://stand.fm/channels/...) を貼り付けて、エピソードを読み込んでください。</p>
                    </div>
                )}
            </main>
        </div>
    );
}
