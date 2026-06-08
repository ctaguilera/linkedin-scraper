import { z } from "zod";

export const ExperienceSchema = z.object({
  title: z.string().min(1),
  company: z.string().min(1),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  description: z.string().optional(),
});

export const LinkedInProfileSchema = z.object({
  fullName: z.string().min(1),
  currentTitle: z.string().min(1),
  company: z.string().min(1),
  profileImage: z.string().url().optional(),
  location: z.string().min(1),
  experiences: z.array(ExperienceSchema).min(0),
});

export type Experience = z.infer<typeof ExperienceSchema>;
export type LinkedInProfile = z.infer<typeof LinkedInProfileSchema>;
