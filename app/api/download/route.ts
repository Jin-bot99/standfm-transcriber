
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const url = searchParams.get('url');
    const title = searchParams.get('title');

    if (!url) {
        return new NextResponse('Missing URL parameter', { status: 400 });
    }

    try {
        const response = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Referer': 'https://stand.fm/'
            }
        });

        if (!response.ok) {
            console.error(`Upstream error: ${response.status} ${response.statusText}`);
            throw new Error(`Failed to fetch audio: ${response.status} ${response.statusText}`);
        }

        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const headers = new Headers();

        // Clean filename
        const safeTitle = title ? title.replace(/[^a-zA-Z0-9\u3000-\u303f\u3040-\u309f\u30a0-\u30ff\uff00-\uff9f\u4e00-\u9faf\-_ ]/g, '_') : 'audio';
        const filename = `${safeTitle}.m4a`;

        headers.set('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
        headers.set('Content-Type', 'audio/mp4');
        headers.set('Content-Length', buffer.length.toString());

        return new NextResponse(buffer, { headers });
    } catch (error) {
        console.error('Download proxy error:', error);
        return new NextResponse('Failed to download audio', { status: 500 });
    }
}
