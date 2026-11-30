import { siteContentSchema, type SiteContent } from './site-content-schema';
export type { SiteContent } from './site-content-schema';

export const defaultSiteContent: SiteContent = {
  home: {
    artLabel: 'Creative production', artWordOne: 'STORY.', artWordTwo: 'IMAGE.', artWordThree: 'SOUND.',
    artCaption: 'From the first idea\nto the final frame.', artStages: 'Concept · Production · Post', reachLabel: 'Remote & worldwide',
    specialisms: 'AI video production · Advertising · Filmmaking', availabilityLabel: 'Open to creative opportunities',
    showreelEyebrow: 'A closer look', showreelHeading: 'Featured showreel.',
    workEyebrow: 'The portfolio', workHeading: 'Selected work.', workEmptyHeading: 'Every project starts with a story worth telling.',
    workEmptyDescription: 'My portfolio brings together AI video production, commercial work and cinematic storytelling. Projects will be added here as they are published.',
    approachEyebrow: 'The creative approach', approachHeading: 'Story first.\nEvery detail considered.',
    approachDescription: 'I bring concept development, scriptwriting, visual production and editing into one creative process. The goal is clear: work that communicates an idea and holds an audience’s attention.',
    servicesEyebrow: 'What I do', servicesHeading: 'From concept to delivery.',
    services: [
      { title: 'AI video production', description: 'Realistic visual generation, character consistency and carefully planned sequences.' },
      { title: 'Commercial storytelling', description: 'Concepts and scripts that translate a brand’s message into engaging visual content.' },
      { title: 'Filmmaking & post-production', description: 'Narrative development, visual continuity and editing that brings the story together.' }
    ]
  },
  about: {
    heading: 'A clear idea.\nA considered execution.', workingStatement: 'Working wherever the story takes us.',
    identityCaption: 'Concept. Story. Production.', specialisms: 'AI video production · Filmmaking · Post-production',
    experienceEyebrow: 'Professional background', experienceHeading: 'Experience.', educationEyebrow: 'Education', educationHeading: 'Qualifications.'
  },
  portfolio: {
    eyebrow: 'The portfolio', heading: 'Stories made visual.',
    description: 'AI video, commercial storytelling and visual work.\nExplore the projects, the process and the final picture.',
    emptyEyebrow: 'Selected work', emptyHeading: 'Good work deserves a proper introduction.',
    emptyDescription: 'Projects are being prepared for this portfolio. For work samples or a conversation about your next production, please get in touch.',
    emptyCategoryHeading: 'More work to come.', emptyCategoryDescription: 'There are no published projects in this category yet. Browse all projects or get in touch to discuss your brief.'
  },
  expertise: {
    eyebrow: 'Creative expertise', heading: 'A complete creative process.',
    description: 'From the brief and the script to visual production and the final edit. A practical, adaptable approach to bringing ideas to screen.',
    services: [
      { title: 'Concept & story development', description: 'Creative concepts, scripts and visual plans built around the message, audience and production brief.' },
      { title: 'AI video & cinematic production', description: 'Realistic AI video generation with attention to character consistency, framing and visual continuity.' },
      { title: 'Commercial & brand content', description: 'Visual storytelling for advertisements, brand films and digital campaigns.' },
      { title: 'Editing & post-production', description: 'Shaping the footage, pace, sound and final sequence into a coherent finished piece.' }
    ],
    skillsEyebrow: 'Capabilities', skillsHeading: 'The craft behind the work.',
    toolsEyebrow: 'Technical toolkit', toolsHeading: 'The right tools for the brief.', toolsDescription: 'Adaptable to client-preferred tools and production requirements.'
  },
  contact: {
    eyebrow: 'Get in touch', heading: 'Let’s talk about\nyour next project.', detailsHeading: 'A direct conversation.',
    detailsDescription: 'For a creative brief, production enquiry or an opportunity to collaborate, reach me here.'
  },
  footer: { eyebrow: 'Have a project in mind?', heading: 'Let’s make it happen.', contactLabel: 'Start a conversation' }
};

export function getSiteContent(profile: { siteContent?: unknown }): SiteContent {
  const parsed = siteContentSchema.safeParse(profile.siteContent);
  return parsed.success ? parsed.data : structuredClone(defaultSiteContent);
}
