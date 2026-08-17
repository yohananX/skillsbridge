import Link from "next/link";
import { Compass, Handshake, GraduationCap, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/guards";

export default async function HomePage() {
  const session = await getSession();
  const primaryHref = session?.user ? "/dashboard" : "/register";
  const primaryLabel = session?.user
    ? "Go to your dashboard"
    : "Create your account";

  return (
    <main className="flex min-h-screen flex-col">
      <header className="mx-auto flex h-14 w-full max-w-5xl items-center px-4">
        <span className="text-base font-bold tracking-tight">Skill Bridge</span>
        <div className="ml-auto flex items-center gap-2">
          {session?.user ? (
            <Button render={<Link href="/dashboard" />} size="sm">
              Dashboard
            </Button>
          ) : (
            <>
              <Button render={<Link href="/login" />} variant="ghost" size="sm">
                Sign in
              </Button>
              <Button render={<Link href="/register" />} size="sm">
                Get started
              </Button>
            </>
          )}
        </div>
      </header>

      <section className="mx-auto w-full max-w-5xl flex-1 px-4 py-16 md:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
            Learn any skill from a real person. Teach what you know.
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Skill Bridge connects learners with mentors — with a single account
            you can learn from one person while mentoring another.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button render={<Link href={primaryHref} />} size="lg">
              {primaryLabel}
            </Button>
            <Button render={<Link href="/discover" />} variant="outline" size="lg">
              Discover mentors
            </Button>
          </div>
        </div>

        <div className="mt-16 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: Compass,
              title: "Discover",
              text: "Search by skill, location, online or physical, free or paid.",
            },
            {
              icon: Handshake,
              title: "Agree",
              text: "Request mentorship, agree on terms, and start a private workspace.",
            },
            {
              icon: GraduationCap,
              title: "Learn & teach",
              text: "Learning plan, tasks, messages and sessions — then complete and review.",
            },
          ].map((step) => (
            <div
              key={step.title}
              className="rounded-lg border bg-card p-6 text-card-foreground"
            >
              <step.icon className="size-6 text-primary" />
              <h2 className="mt-3 text-lg font-semibold">{step.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{step.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 rounded-lg border bg-muted/50 p-8 md:p-10">
          <div className="mx-auto max-w-2xl text-center">
            <Users className="mx-auto size-8 text-primary" />
            <h2 className="mt-3 text-2xl font-bold tracking-tight">
              One account. Both roles.
            </h2>
            <p className="mt-3 text-muted-foreground">
              There are no mentor accounts and no learner accounts. You learn
              UI/UX Design from one mentor while mentoring another user in
              React — from the same Skill Bridge account.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t py-6">
        <p className="text-center text-sm text-muted-foreground">
          Skill Bridge — learn a skill, teach a skill.
        </p>
      </footer>
    </main>
  );
}