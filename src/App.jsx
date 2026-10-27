import { Route, Routes } from "react-router-dom";
import { SiteHeader } from "./components/SiteHeader.jsx";
import { ProtectedRoute } from "./components/ProtectedRoute.jsx";
import { Kitchen } from "./components/Kitchen.jsx";
import { Home } from "./pages/Home.jsx";
import { Inkop } from "./pages/Inkop.jsx";
import { SignInPage } from "./pages/SignIn.jsx";
import { SignUpPage } from "./pages/SignUp.jsx";

export default function App() {
  return (
    <>
      <SiteHeader />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/sign-in/*" element={<SignInPage />} />
        <Route path="/sign-up/*" element={<SignUpPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/kok" element={<Kitchen />} />
          <Route path="/inkop" element={<Inkop />} />
        </Route>
      </Routes>
    </>
  );
}
