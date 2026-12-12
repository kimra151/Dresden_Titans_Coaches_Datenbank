import { SignUp } from "@clerk/nextjs";
import AuthHero from "@/components/auth/AuthHero";

// Gleiche Styles wie beim SignIn
const titansAppearance = {
  variables: {
    colorPrimary: "#3075a5",
    colorText: "#122657",
    colorBackground: "#ffffff",
    colorInputBackground: "#f8fafc",
    colorInputText: "#122657",
    borderRadius: "0.75rem",
  },
  elements: {
    formButtonPrimary: "bg-navy hover:bg-slate text-sm normal-case font-bold tracking-wide shadow-lg shadow-navy/20",
    card: "shadow-none border border-neutral/60 rounded-2xl bg-white",
    headerTitle: "text-navy font-bold text-2xl",
    headerSubtitle: "text-muted text-[14px]",
    formFieldLabel: "text-navy font-semibold text-[12px] uppercase tracking-wider",
    formFieldInput: "bg-ice border-neutral/60 focus:border-primary focus:ring-2 focus:ring-primary/10 text-navy",
    socialButtonsBlockButton: "border-neutral/60 text-navy hover:bg-ice",
    socialButtonsBlockButtonText: "text-navy font-semibold",
    footerActionLink: "text-primary font-bold hover:text-navy",
    dividerLine: "bg-neutral/60",
    dividerText: "text-muted",
  },
};

export default function SignUpPage() {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-ice">
      <AuthHero />
      
      <div className="flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <SignUp appearance={titansAppearance} />
        </div>
      </div>
    </div>
  );
}