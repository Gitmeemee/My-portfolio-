import { ImageResponse } from 'next/og';
import { getPublicData } from '@/lib/repository';
import { getSiteContent } from '@/lib/site-content';
export const dynamic = 'force-dynamic';
export const alt = 'Creative portfolio — professional profile and creative work';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

function concise(value: string, limit: number) {
  const text = value.replace(/\s+/g, ' ').trim();
  return text.length > limit ? `${text.slice(0, limit - 1).trimEnd()}…` : text;
}

export default async function OpenGraphImage() {
  const { profile } = await getPublicData();
  const { home } = getSiteContent(profile);
  const name = concise(profile.name, 100) || 'Creative portfolio';
  const role = concise(profile.title, 130);
  const headline = concise(profile.headline, 160);
  const intro = concise(profile.intro, 165);
  const words = [home.artWordOne, home.artWordTwo, home.artWordThree];
  const artworkSize = Math.round(57 * Math.min(1, 7 / Math.max(...words.map(word => word.length))));
  return new ImageResponse(<div style={{ width: '100%', height: '100%', display: 'flex', background: '#ffffff', color: '#111319', fontFamily: 'sans-serif', padding: 65 }}>
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 710, overflow: 'hidden' }}>
      <div style={{ display: 'flex', fontSize: name.length > 45 ? 21 : 26, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase' }}>{name}</div>
      <div style={{ display: 'flex', fontSize: headline.length > 85 ? 44 : 64, fontWeight: 600, letterSpacing: -2, lineHeight: 1.08, marginTop: 25, marginBottom: 25 }}>{headline}</div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', color: '#194ad6', fontSize: 22, lineHeight: 1.35 }}>{role}</div>
        <div style={{ display: 'flex', color: '#666a74', fontSize: 18, lineHeight: 1.5, marginTop: 13 }}>{intro}</div>
      </div>
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', width: 320, marginLeft: 40, background: '#111319', padding: 30, color: '#fff', fontSize: artworkSize, fontWeight: 800, letterSpacing: -1.5, lineHeight: 1.05 }}>
      {words.map((word, index) => <div key={index} style={{ display: 'flex', color: index === 1 ? '#4a75f1' : '#fff' }}>{word}</div>)}
    </div>
  </div>, size);
}
