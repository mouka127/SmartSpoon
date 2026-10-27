import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@clerk/react";

export function ProtectedRoute() {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) {
    return (
      <div className="pending">
        <p>Hämtar kontot…</p>
      </div>
    );
  }

  if (!isSignedIn) return <Navigate to="/sign-in" replace />;

  return <Outlet />;
}
