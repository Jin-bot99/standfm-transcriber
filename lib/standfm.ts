

export interface StandFmEpisode {
  title: string;
  description: string;
  pubDate: string;
  audioUrl: string;
  duration: string;
  guid: string;
  link: string;
  imageUrl?: string;
}

export interface StandFmChannel {
  title: string;
  description: string;
  link: string;
  imageUrl?: string;
  episodes: StandFmEpisode[];
}

export async function getChannelFeed(channelUrl: string): Promise<StandFmChannel | null> {
  try {
    const channelIdMatch = channelUrl.match(/stand\.fm\/channels\/([a-zA-Z0-9]+)/);
    if (!channelIdMatch) {
      console.error('Invalid Stand.fm channel URL');
      return null;
    }
    const channelId = channelIdMatch[1];

    const response = await fetch(channelUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    if (!response.ok) {
      console.error('Failed to fetch channel page:', response.status);
      return null;
    }

    const html = await response.text();

    // Extract JSON state
    const match = html.match(/window\.__SERVER_RELAY_STATE__\s*=\s*({.+?})<\/script>/);
    if (!match) {
      console.error('Could not find server state in HTML');
      return null;
    }

    const state = JSON.parse(match[1]);

    // Find channel data
    // The key in root might be "channel(channelId:\"ID\")" or similar
    const root = state['client:root'];
    if (!root) return null;

    // Find the reference key for the channel
    const channelRefKey = Object.keys(root).find(key => key.includes(`channel(channelId:"${channelId}")`));
    if (!channelRefKey) return null;

    const channelRef = root[channelRefKey];
    if (!channelRef || !channelRef.__ref) return null;

    const channelData = state[channelRef.__ref];
    if (!channelData) return null;

    // Extract episodes
    // channelData should have episodes(first:10) or similar
    // We need to find the episodes key
    const episodesKey = Object.keys(channelData).find(key => key.startsWith('episodes('));

    let episodes: StandFmEpisode[] = [];

    if (episodesKey && channelData[episodesKey]?.__ref) {
      const connection = state[channelData[episodesKey].__ref];
      if (connection && connection.edges && connection.edges.__refs) {
        episodes = connection.edges.__refs.map((edgeRefKey: string) => {
          const edge = state[edgeRefKey];
          if (!edge || !edge.node || !edge.node.__ref) return null;
          const episode = state[edge.node.__ref];
          if (!episode) return null;

          const episodeId = episode.episodeId;
          // Duration is in ms? 
          const durationSec = Math.floor(episode.totalDuration / 1000);
          const durationStr = new Date(durationSec * 1000).toISOString().substr(11, 8); // HH:mm:ss

          const publishedDate = new Date(episode.publishedAt).toLocaleDateString('ja-JP');

          // Image
          let imageUrl = '';
          if (episode.image && episode.image.__ref) {
            imageUrl = state[episode.image.__ref]?.url || '';
          }

          return {
            title: episode.title,
            description: episode.description || '', // might be missing in summary
            pubDate: publishedDate,
            audioUrl: '', // To be fetched later
            duration: durationStr,
            guid: episodeId,
            link: `https://stand.fm/episodes/${episodeId}`,
            imageUrl: imageUrl,
          };
        }).filter((ep: any) => ep !== null);
      }
    }

    // Channel Image
    let channelImage = '';
    if (channelData.image && channelData.image.__ref) {
      channelImage = state[channelData.image.__ref]?.url || '';
    }

    return {
      title: channelData.title || 'Unknown Channel',
      description: channelData.description || '',
      link: channelUrl,
      imageUrl: channelImage,
      episodes,
    };

  } catch (error) {
    console.error('Error fetching/parsing Stand.fm page:', error);
    return null;
  }
}

export async function fetchAudioUrl(episodeUrl: string): Promise<string | null> {
  try {
    const response = await fetch(episodeUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    if (!response.ok) return null;
    const html = await response.text();

    // 1. Try regex for direct .m4a
    const m4aMatch = html.match(/(https:\/\/[^"']+\.m4a)/);
    if (m4aMatch) return m4aMatch[1];

    // 2. Try parsing server state
    const match = html.match(/window\.__SERVER_RELAY_STATE__\s*=\s*({.+?})<\/script>/);
    if (!match) return null;

    const state = JSON.parse(match[1]);
    // Find any key that looks like an Episode object with audioUrl
    // or just search for .m4a values in the state?
    // Let's refine: The Episode object usually has an `audio` field or similar?
    // In the grep output earlier, we saw direct URLs.

    // Let's search recursively or finding the Episode node.
    const root = state['client:root'];
    if (!root) return null;

    // Try to find the episode ID from URL
    const episodeIdMatch = episodeUrl.match(/stand\.fm\/episodes\/([a-zA-Z0-9]+)/);
    const episodeId = episodeIdMatch ? episodeIdMatch[1] : null;

    if (episodeId) {
      // Look for Episode key
      // It might be "Episode:ID"
      // Decode base64? No, IDs seem to be 24 chars mostly.
      // Let's iterate keys to find "Episode" type
      for (const key in state) {
        if (state[key].__typename === 'Episode' && state[key].episodeId === episodeId) {
          // Check fields
          // Often it's not directly on the node but on a related object?
          // Verify if `audio` field exists
          // Based on logs, we didn't see audio in the simple grep of server state keys.
          // But grep matched https...m4a.
          // Maybe it is simply in the JSON string as a value.
        }
      }
    }

    // Fallback: Check if there is any string value ending in .m4a in the state object?
    // This is a bit loose but might work if structure changes.
    const jsonStr = JSON.stringify(state);
    const jsonM4a = jsonStr.match(/(https:\/\/[^"]+\.m4a)/);
    if (jsonM4a) return jsonM4a[1];

    return null;
  } catch (e) {
    console.error('Error fetching audio URL:', e);
    return null;
  }
}
