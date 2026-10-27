import { NavLink } from "react-router-dom";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/react";

export function Logo() {
  return (
    <span className="logo-mark" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="28" height="28">
        <circle cx="16" cy="16" r="15" fill="#234237" />
        <path
          d="M8 14.5h16c-.4 5.2-3.4 8.5-8 8.5s-7.6-3.3-8-8.5Z"
          fill="#f4efe4"
        />
        <path d="M11 13.2c1.2-2.4 2.6-3.6 5-3.6 2.2 0 3.5 1.1 4.8 3.6" fill="none" stroke="#e7c9a2" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <NavLink to="/" className="brand">
        <Logo />
        <span>Cooksphere</span>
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
