import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ClerkProvider } from "@clerk/react";
import { svSE } from "@clerk/localizations";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "@fontsource-variable/outfit";
import App from "./App.jsx";
import "./index.css";

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

const appearance = {
  variables: {
    colorPrimary: "#234237",
    colorBackground: "#fffdf8",
    colorText: "#1c1915",
    colorInputBackground: "#fffdf8",
    colorInputText: "#1c1915",
    borderRadius: "0.9rem",
    fontFamily: '"Outfit Variable", sans-serif',
  },
};

const root = createRoot(document.getElementById("root"));

if (!publishableKey) {
  root.render(
    <p className="page-error">
      Saknar VITE_CLERK_PUBLISHABLE_KEY i .env.
    </p>,
  );
} else {
  root.render(
    <StrictMode>
      <ClerkProvider publishableKey={publishableKey} localization={svSE} appearance={appearance}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ClerkProvider>
    </StrictMode>,
  );
}
