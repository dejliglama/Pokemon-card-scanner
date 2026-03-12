"use client";

import { useState } from "react";
import LoginScreen from "@/components/scanner/LoginScreen";
import CardScanner from "@/components/scanner/CardScanner";

const PASSCODE = process.env.NEXT_PUBLIC_PASSCODE ?? "pikachu";

export default function Home() {
  const [authed, setAuthed] = useState(false);

  if (!authed) {
    return <LoginScreen correctPasscode={PASSCODE} onLogin={() => setAuthed(true)} />;
  }

  return <CardScanner />;
}
