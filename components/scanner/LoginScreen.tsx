"use client";

import { useState } from "react";

interface Props {
  correctPasscode: string;
  onLogin: () => void;
}

export default function LoginScreen({ correctPasscode, onLogin }: Props) {
  const [code, setCode]   = useState("");
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);

  const attempt = () => {
    if (code === correctPasscode) {
      onLogin();
    } else {
      setError(true);
      setShake(true);
      setTimeout(() => setShake(false), 500);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6" style={{ background: "#0b0f18" }}>
      {/* Logo / header */}
      <div className="mb-10 text-center">
        <div className="text-5xl mb-5">⚡</div>
        <p className="text-[11px] tracking-[0.2em] text-accent font-mono mb-3">POKÉMON · CARD PRICE SCANNER</p>
        <h1 className="font-display font-bold text-white text-3xl">Enter passcode</h1>
      </div>

      {/* Form */}
      <div className={`w-full max-w-xs ${shake ? "animate-shake" : ""}`}>
        <input
          type="password"
          value={code}
          onChange={(e) => { setCode(e.target.value); setError(false); }}
          onKeyDown={(e) => e.key === "Enter" && attempt()}
          placeholder="Passcode"
          autoFocus
          className={`
            w-full bg-white/5 border rounded-xl px-4 py-4 text-white text-center text-lg
            outline-none transition-colors mb-3 font-sans
            ${error ? "border-red-400/60" : "border-white/10 focus:border-accent/50"}
          `}
        />
        {error && (
          <p className="text-red-400 text-sm text-center mb-3 animate-fade-in">
            Wrong passcode
          </p>
        )}
        <button
          onClick={attempt}
          className="w-full bg-accent hover:bg-accent-light active:scale-95 transition-all rounded-xl py-4 text-white text-base font-semibold"
        >
          Enter
        </button>
      </div>
    </div>
  );
}
