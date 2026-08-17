import { PrismaClient } from "@/generated/prisma/client";
import { auth } from "@/lib/auth";

const prisma = new PrismaClient();

const SKILLS = [
  "JavaScript",
  "TypeScript",
  "React",
  "Next.js",
  "Node.js",
  "Python",
  "Django",
  "Flask",
  "Data Science",
  "Machine Learning",
  "SQL",
  "PostgreSQL",
  "MongoDB",
  "Tailwind CSS",
  "UI/UX Design",
  "Figma",
  "Product Management",
  "Public Speaking",
  "Technical Writing",
  "Git & GitHub",
];

const USERS = [
  {
    name: "Ada Obi",
    email: "ada@skillsbridge.test",
    password: "password123",
    bio: "Frontend engineer with 6 years of experience. I love helping beginners build their first real projects.",
    location: "Lagos, Nigeria",
    offerings: [
      { skill: "React", description: "From hooks to full apps — build modern interfaces with confidence.", pricingType: "PAID", price: 30000, mode: "ONLINE", availability: "Weekday evenings and Saturdays" },
      { skill: "TypeScript", description: "Type-safe JavaScript for cleaner, safer codebases.", pricingType: "PAID", price: 25000, mode: "BOTH", availability: "Weekend mornings" },
      { skill: "Next.js", description: "Full-stack React with server components, routing, and deployment.", pricingType: "FREE", price: 0, mode: "ONLINE", availability: "Once a month — first come, first served" },
    ],
  },
  {
    name: "Grace Bello",
    email: "grace@skillsbridge.test",
    password: "password123",
    bio: "Product designer turned design teacher. Portfolio reviews, design fundamentals, and tools like Figma.",
    location: "Abuja, Nigeria",
    offerings: [
      { skill: "UI/UX Design", description: "Design thinking, wireframes, and beautiful interfaces.", pricingType: "PAID", price: 20000, mode: "ONLINE", availability: "Tue & Thu evenings" },
      { skill: "Figma", description: "Master Figma from auto-layout to prototypes.", pricingType: "PAID", price: 15000, mode: "PHYSICAL", availability: "Saturdays in Abuja" },
    ],
  },
  {
    name: "Alan Okafor",
    email: "alan@skillsbridge.test",
    password: "password123",
    bio: "Backend engineer working with Node.js and Python. I focus on data, APIs, and scalable systems.",
    location: "Port Harcourt, Nigeria",
    offerings: [
      { skill: "Node.js", description: "Servers, REST APIs, and everything in between.", pricingType: "PAID", price: 25000, mode: "ONLINE", availability: "Flexible" },
      { skill: "SQL", description: "Querying, indexing, and designing databases that scale.", pricingType: "FREE", price: 0, mode: "ONLINE", availability: "Biweekly group sessions" },
      { skill: "Python", description: "From the basics to scripting and automation.", pricingType: "PAID", price: 18000, mode: "BOTH", availability: "Weekday evenings" },
    ],
  },
  {
    name: "Chinedu Adeyemi",
    email: "chinedu@skillsbridge.test",
    password: "password123",
    bio: "Data scientist and ML practitioner. I make statistics approachable and practical.",
    location: "Ibadan, Nigeria",
    offerings: [
      { skill: "Data Science", description: "Analysis, visualization, and storytelling with data.", pricingType: "PAID", price: 35000, mode: "ONLINE", availability: "Sundays" },
      { skill: "Machine Learning", description: "Build and evaluate your first ML models.", pricingType: "PAID", price: 40000, mode: "ONLINE", availability: "Weekend sessions" },
    ],
  },
];

async function main() {
  console.log("Seeding skills…");
  for (const name of SKILLS) {
    await prisma.skill.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  console.log("Seeding users…");
  for (const userData of USERS) {
    let user = await prisma.user.findUnique({
      where: { email: userData.email },
    });
    if (!user) {
      const created = await auth.api.signUpEmail({
        body: {
          name: userData.name,
          email: userData.email,
          password: userData.password,
        },
      });
      if (!created.user) {
        throw new Error(`Failed to create user ${userData.email}`);
      }
      user = await prisma.user.findUnique({
        where: { email: userData.email },
      });
      if (!user) throw new Error(`Failed to load user ${userData.email}`);
      await prisma.user.update({
        where: { id: user.id },
        data: {
          bio: userData.bio,
          location: userData.location,
          emailVerified: true,
        },
      });
      console.log(`  created ${userData.email}`);
    }

    for (const offering of userData.offerings) {
      const skill = await prisma.skill.findUnique({
        where: { name: offering.skill },
      });
      if (!skill) throw new Error(`Skill ${offering.skill} not found`);
      await prisma.teachingSkill.upsert({
        where: { userId_skillId: { userId: user.id, skillId: skill.id } },
        update: {
          description: offering.description,
          pricingType: offering.pricingType as "FREE" | "PAID",
          price: offering.price,
          mode: offering.mode as "ONLINE" | "PHYSICAL" | "BOTH",
          availability: offering.availability,
        },
        create: {
          userId: user.id,
          skillId: skill.id,
          description: offering.description,
          pricingType: offering.pricingType as "FREE" | "PAID",
          price: offering.price,
          mode: offering.mode as "ONLINE" | "PHYSICAL" | "BOTH",
          availability: offering.availability,
        },
      });
    }
  }

  await seedDemoMentorship();
  console.log("Seed complete.");
}

async function seedDemoMentorship() {
  const ada = await prisma.user.findUnique({ where: { email: "ada@skillsbridge.test" } });
  const grace = await prisma.user.findUnique({ where: { email: "grace@skillsbridge.test" } });
  if (!ada || !grace) return;

  const existing = await prisma.mentorship.findFirst({
    where: { mentorId: ada.id, learnerId: grace.id },
  });
  if (existing) return;

  const react = await prisma.teachingSkill.findFirst({
    where: { userId: ada.id, skill: { name: "React" } },
  });
  if (!react) return;

  const request = await prisma.mentorshipRequest.create({
    data: {
      learnerId: grace.id,
      mentorId: ada.id,
      teachingSkillId: react.id,
      goal: "Go from React basics to shipping a full project with confidence.",
      whatToLearn: "Hooks, state management, components, and project structure.",
      preferredSchedule: "Weekday evenings",
      deliveryPreference: "ONLINE",
      message: "I completed a JavaScript course and would love a guided path into React.",
      status: "AGREED",
    },
  });

  const mentorship = await prisma.mentorship.create({
    data: {
      requestId: request.id,
      mentorId: ada.id,
      learnerId: grace.id,
      teachingSkillId: react.id,
      goal: "Go from React basics to shipping a full project with confidence.",
      startDate: new Date("2026-07-01"),
      schedule: "Weekday evenings",
      duration: "8 weeks",
      pricingType: "PAID",
      price: 30000,
      mode: "ONLINE",
      note: "Two sessions per week; final project is a small dashboard app.",
      status: "COMPLETED",
      completedAt: new Date("2026-08-10"),
    },
  });

  await prisma.learningPlanItem.createMany({
    data: [
      { mentorshipId: mentorship.id, title: "Component basics and JSX", position: 1, status: "COMPLETED" },
      { mentorshipId: mentorship.id, title: "State, props, and events", position: 2, status: "COMPLETED" },
      { mentorshipId: mentorship.id, title: "Hooks deep dive", position: 3, status: "COMPLETED" },
      { mentorshipId: mentorship.id, title: "Routing and data fetching", position: 4, status: "COMPLETED" },
      { mentorshipId: mentorship.id, title: "Final project — dashboard app", position: 5, status: "COMPLETED" },
    ],
  });

  const task = await prisma.task.create({
    data: {
      mentorshipId: mentorship.id,
      title: "Build a todo app with hooks",
      description: "A small app using useState, useEffect, and local storage.",
      status: "COMPLETED",
      feedback: "Clean state management and nice touch persisting to local storage. Well done!",
    },
  });

  await prisma.taskSubmission.create({
    data: {
      taskId: task.id,
      submittedById: grace.id,
      text: "Built the app with add, toggle, and delete. Persisted todos to localStorage.",
      link: "https://github.com/example/todo-app",
    },
  });

  await prisma.mentorshipSession.createMany({
    data: [
      { mentorshipId: mentorship.id, date: new Date("2026-07-04"), time: "18:00", mode: "ONLINE", status: "COMPLETED", createdById: ada.id },
      { mentorshipId: mentorship.id, date: new Date("2026-07-11"), time: "18:00", mode: "ONLINE", status: "COMPLETED", createdById: ada.id },
      { mentorshipId: mentorship.id, date: new Date("2026-08-08"), time: "18:00", mode: "ONLINE", status: "COMPLETED", createdById: ada.id },
    ],
  });

  await prisma.review.create({
    data: {
      mentorshipId: mentorship.id,
      mentorId: ada.id,
      learnerId: grace.id,
      skillId: react.skillId,
      rating: 5,
      text: "Ada is patient, thorough, and great at explaining complex ideas simply. My React confidence grew massively.",
    },
  });

  await prisma.message.createMany({
    data: [
      { mentorshipId: mentorship.id, senderId: grace.id, content: "Hi Ada! Thanks for taking me on. Excited to start." },
      { mentorshipId: mentorship.id, senderId: ada.id, content: "Welcome, Grace! We'll start with component basics on Thursday." },
    ],
  });

  console.log("  seeded demo mentorship (Ada mentors Grace in React)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });