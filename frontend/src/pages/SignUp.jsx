import { Navigate } from "react-router-dom";
import { SignUp, useAuth } from "@clerk/react";

export function SignUpPage() {
  const { isLoaded, isSignedIn } = useAuth();
  if (isLoaded && isSignedIn) return <Navigate to="/kok" replace />;

  return (
    <main className="auth-page">
      <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" forceRedirectUrl="/kok" />
    </main>
  );
}
