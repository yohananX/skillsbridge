import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ProfileForm } from "@/components/profile-form";

export const metadata = { title: "Account" };

export default async function AccountPage() {
  const sessionUser = await requireUser();
  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: { name: true, email: true, bio: true, location: true },
  });
  if (!user) {
    return null;
  }
  return (
    <div className="mx-auto max-w-2xl grid gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Account</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your public profile. This is what mentors and learners see when they
          visit your profile.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile details</CardTitle>
          <CardDescription>
            No photos needed — just your name and what you want to share.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            initial={{
              name: user.name,
              bio: user.bio,
              location: user.location,
            }}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Email</CardTitle>
          <CardDescription>
            {user.email} — used to sign in.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}