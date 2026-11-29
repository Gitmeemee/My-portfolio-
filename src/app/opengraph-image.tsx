import { ImageResponse } from 'next/og';
export const alt = 'Utibe Paul — AI Creative Producer & Filmmaker';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(<div style={{ width: '100%', height: '100%', display: 'flex', background: '#ffffff', color: '#111319', fontFamily: 'sans-serif', padding: 65 }}>
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '66%' }}>
      <div style={{ display: 'flex', fontSize: 24, fontWeight: 700, letterSpacing: 2 }}>UTIBE PAUL</div>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 28 }}>
        <div style={{ display: 'flex', fontSize: 67, fontWeight: 600, letterSpacing: -3, lineHeight: 1.05 }}>Turning ideas into</div>
        <div style={{ display: 'flex', fontSize: 67, fontWeight: 600, letterSpacing: -3, lineHeight: 1.05 }}>compelling visual</div>
        <div style={{ display: 'flex', fontSize: 67, fontWeight: 600, letterSpacing: -3, lineHeight: 1.05 }}>experiences.</div>
      </div>
      <div style={{ display: 'flex', color: '#194ad6', fontSize: 22 }}>AI Creative Producer & Filmmaker</div>
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', width: '34%', marginLeft: 40, background: '#111319', padding: 30, color: '#fff', fontSize: 57, fontWeight: 800, letterSpacing: -2, lineHeight: 1.05 }}>
      <div style={{ display: 'flex' }}>STORY.</div><div style={{ display: 'flex', color: '#4a75f1' }}>IMAGE.</div><div style={{ display: 'flex' }}>SOUND.</div>
    </div>
  </div>, size);
}
