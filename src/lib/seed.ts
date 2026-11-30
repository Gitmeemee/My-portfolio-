import type { PortfolioData, Profile } from './types';
export const defaultProfile: Profile = {
  name: 'Utibe Paul', title: 'AI Creative Producer & Filmmaker',
  headline: 'Turning ideas into compelling visual experiences.',
  intro: 'AI video production, commercial advertising and cinematic storytelling. From the first concept to the final edit.',
  about: 'I am an AI Creative Producer and Filmmaker based in Abuja, Nigeria. I create realistic AI videos, cinematic stories and commercial content for brands and digital audiences.\n\nMy work brings together concept development, scriptwriting, visual generation and post-production. I approach each project through its story, with attention to character consistency, visual continuity and the final edit.\n\nI adapt to the brief, the production requirements and the tools a client prefers.',
  location: 'Abuja, Nigeria', email: 'meemeepaulo@gmail.com', whatsapp: '+2348106919770',
  linkedin: 'https://www.linkedin.com/in/utibe-paul-a97411307',
  availability: 'Available for freelance projects, remote opportunities, commercial productions and long-term creative collaborations.',
  available: true, photo: null, cv: null, showreelProjectId: null,
  experience: [
    { organisation: 'Sapiofilms', period: '2026', description: '' },
    { organisation: 'Wednesday Crime', period: '2024–2025', description: '' }
  ],
  education: [{ qualification: 'B.A. History and International Studies', institution: 'University of Uyo', year: '2025' }],
  skills: ['AI Video Production', 'Filmmaking', 'Creative Direction', 'Commercial Advertising', 'Cinematography Planning', 'Visual Storytelling', 'Screenwriting', 'Prompt Engineering', 'Video Editing', 'Post-production', 'Character Consistency', 'Visual Continuity', 'Client Collaboration'],
  tools: [
    { group: 'AI video generation', items: ['Seedance', 'Google Flow (Veo)', 'Higgsfield', 'Kling AI', 'Runway', 'Grok'] },
    { group: 'Editing & post-production', items: ['Adobe Premiere Pro', 'Adobe After Effects', 'DaVinci Resolve', 'CapCut'] },
    { group: 'Design & generative AI', items: ['Adobe Photoshop', 'Canva', 'Midjourney', 'ChatGPT'] },
    { group: 'Audio', items: ['ElevenLabs'] }
  ]
};
export function initialData(): PortfolioData {
  const at = new Date().toISOString();
  return {
    profile: structuredClone(defaultProfile),
    projects: ['AI Personal Introduction', 'Dog Video — AI Creative Showcase'].map((title, order) => ({
      id: ['intro', 'dog-showcase'][order], title, slug: ['ai-personal-introduction', 'dog-video-ai-creative-showcase'][order],
      description: '', category: 'AI Video Production', tools: [], date: '', client: '', credits: '',
      video: null, image: null, thumbnail: null, published: false, featured: false, order, createdAt: at, updatedAt: at
    })),
    activity: []
  };
}
