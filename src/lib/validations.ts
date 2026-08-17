import { z } from "zod";

export const optionalText = (max: number, message?: string) =>
  z
    .string()
    .trim()
    .max(max, message ?? `Must be at most ${max} characters`)
    .optional();

export const optionalUrl = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine(
      (v) => v === "" || /^https?:\/\/[^\s]+$/.test(v),
      "Must be a valid http(s) link"
    )
    .optional();

export const signUpSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80, "Name is too long"),
  email: z.email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100, "Password is too long"),
});

export const signInSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  bio: optionalText(300),
  location: optionalText(120),
});

export const teachingSkillSchema = z
  .object({
    skillId: z.string().min(1, "Choose a skill"),
    description: optionalText(500),
    pricingType: z.enum(["FREE", "PAID"]),
    price: z.coerce.number().min(0).optional(),
    mode: z.enum(["ONLINE", "PHYSICAL", "BOTH"]),
    availability: optionalText(300),
  })
  .superRefine((data, ctx) => {
    if (data.pricingType === "PAID" && (data.price == null || data.price <= 0)) {
      ctx.addIssue({
        code: "custom",
        path: ["price"],
        message: "Enter a price for paid mentorship",
      });
    }
  });

export const skillCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Skill name is too short")
    .max(60, "Skill name is too long"),
});

export const mentorshipRequestSchema = z.object({
  teachingSkillId: z.string().min(1, "Select a skill"),
  goal: z
    .string()
    .trim()
    .min(10, "Describe your learning goal (at least 10 characters)")
    .max(500),
  whatToLearn: z
    .string()
    .trim()
    .min(10, "Explain what you want to learn (at least 10 characters)")
    .max(500),
  preferredSchedule: z
    .string()
    .trim()
    .min(3, "Tell the mentor your preferred schedule")
    .max(300),
  deliveryPreference: z.enum(["ONLINE", "PHYSICAL", "BOTH"]),
  message: optionalText(1000),
});

export const agreementSchema = z
  .object({
    goal: z
      .string()
      .trim()
      .min(10, "Describe the learning goal (at least 10 characters)")
      .max(500),
    startDate: z.string().min(1, "Pick a start date"),
    schedule: z.string().trim().min(3, "Describe the agreed schedule").max(300),
    duration: optionalText(120),
    pricingType: z.enum(["FREE", "PAID"]),
    price: z.coerce.number().min(0).optional(),
    mode: z.enum(["ONLINE", "PHYSICAL", "BOTH"]),
    note: optionalText(1000),
  })
  .superRefine((data, ctx) => {
    if (data.pricingType === "PAID" && (data.price == null || data.price <= 0)) {
      ctx.addIssue({
        code: "custom",
        path: ["price"],
        message: "Enter a price for paid mentorship",
      });
    }
  });

export const planItemSchema = z.object({
  title: z.string().trim().min(2, "Title is too short").max(200),
});

export const taskSchema = z.object({
  title: z.string().trim().min(2, "Title is too short").max(200),
  description: optionalText(2000),
  dueDate: z.string().optional(),
  resourceLink: optionalUrl(500),
});

export const taskSubmissionSchema = z.object({
  text: optionalText(3000),
  link: optionalUrl(500),
});

export const taskFeedbackSchema = z.object({
  feedback: z.string().trim().min(1, "Write some feedback").max(2000),
});

export const messageSchema = z.object({
  content: z.string().trim().min(1, "Message cannot be empty").max(5000),
});

export const sessionSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a time (HH:MM)")
    .optional(),
  mode: z.enum(["ONLINE", "PHYSICAL", "BOTH"]),
  meetingLink: optionalUrl(500),
  location: optionalText(200),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1, "Pick a rating").max(5),
  text: optionalText(1000),
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type TeachingSkillInput = z.infer<typeof teachingSkillSchema>;
export type MentorshipRequestInput = z.infer<typeof mentorshipRequestSchema>;
export type AgreementInput = z.infer<typeof agreementSchema>;
export type TaskInput = z.infer<typeof taskSchema>;
export type TaskSubmissionInput = z.infer<typeof taskSubmissionSchema>;
export type TaskFeedbackInput = z.infer<typeof taskFeedbackSchema>;
export type SessionInput = z.infer<typeof sessionSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;