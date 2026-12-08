import { NavLink } from "react-router-dom";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/react";

export function Logo() {
  return (
    <span className="logo-mark" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="28" height="28">
        <circle cx="16" cy="16" r="15" fill="#234237" />
      </svg>
    </span>
  );
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <NavLink to="/" className="brand">
        <Logo />
        <span>SmartSpoon</span>
      </NavLink>
      <nav className="site-nav">
        <NavLink to="/kok" className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
          Kök
        </NavLink>
        <NavLink to="/inkop" className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
          Inköp
        </NavLink>
      </nav>
      <div className="auth-controls">
        <Show when="signed-out">
          <SignInButton mode="modal" forceRedirectUrl="/kok">
            <button type="button" className="button ghost">
              Logga in
            </button>
          </SignInButton>
          <SignUpButton mode="modal" forceRedirectUrl="/kok">
            <button type="button" className="button solid">
              Skapa konto
            </button>
          </SignUpButton>
        </Show>
        <Show when="signed-in">
          <UserButton />
        </Show>
      </div>
    </header>
  );
}
