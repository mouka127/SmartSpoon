import { Navigate } from "react-router-dom";
import { SignIn, useAuth } from "@clerk/react";

export function SignInPage() {
  const { isLoaded, isSignedIn } = useAuth();
  if (isLoaded && isSignedIn) return <Navigate to="/kok" replace />;

  return (
    <main className="auth-page">
      <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" forceRedirectUrl="/kok" />
    </main>
  );
}
