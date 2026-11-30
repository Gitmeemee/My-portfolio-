import { z } from 'zod';

const label = z.string().trim().min(1).max(120);
const heading = z.string().trim().min(1).max(240);
const paragraph = z.string().trim().min(1).max(2000);
const service = z.object({ title: heading, description: paragraph }).strict();

export const siteContentSchema = z.object({
  home: z.object({
    artLabel: label, artWordOne: z.string().trim().min(1).max(18), artWordTwo: z.string().trim().min(1).max(18), artWordThree: z.string().trim().min(1).max(18),
    artCaption: heading, artStages: label, reachLabel: label, specialisms: heading, availabilityLabel: label,
    showreelEyebrow: label, showreelHeading: heading,
    workEyebrow: label, workHeading: heading, workEmptyHeading: heading, workEmptyDescription: paragraph,
    approachEyebrow: label, approachHeading: heading, approachDescription: paragraph,
    servicesEyebrow: label, servicesHeading: heading, services: z.array(service).length(3)
  }).strict(),
  about: z.object({
    heading, workingStatement: paragraph, identityCaption: label, specialisms: heading,
    experienceEyebrow: label, experienceHeading: heading, educationEyebrow: label, educationHeading: heading
  }).strict(),
  portfolio: z.object({
    eyebrow: label, heading, description: paragraph,
    emptyEyebrow: label, emptyHeading: heading, emptyDescription: paragraph,
    emptyCategoryHeading: heading, emptyCategoryDescription: paragraph
  }).strict(),
  expertise: z.object({
    eyebrow: label, heading, description: paragraph, services: z.array(service).length(4),
    skillsEyebrow: label, skillsHeading: heading,
    toolsEyebrow: label, toolsHeading: heading, toolsDescription: paragraph
  }).strict(),
  contact: z.object({ eyebrow: label, heading, detailsHeading: heading, detailsDescription: paragraph }).strict(),
  footer: z.object({ eyebrow: label, heading, contactLabel: label }).strict()
}).strict();

export type SiteContent = z.infer<typeof siteContentSchema>;
