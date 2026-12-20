import { SignIn } from "@clerk/nextjs";
import AuthHero from "@/features/auth/components/AuthHero";
import { titansAppearance } from "@/features/auth/components/titansAppearance";

export default function SignInPage() {
  return (
    <main className="min-h-screen grid lg:grid-cols-2 bg-ice">
      <AuthHero />
      <div className="flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md">
          <SignIn appearance={titansAppearance} />
        </div>
      </div>
    </main>
  );
}
