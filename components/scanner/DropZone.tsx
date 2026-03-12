"use client";

import { useRef, useState } from "react";

interface Props {
  onFiles: (files: File[]) => void;
}

export default function DropZone({ onFiles }: Props) {
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handle = (files: FileList | null) => {
    if (!files) return;
    const images = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (images.length) onFiles(images);
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files); }}
      onClick={() => inputRef.current?.click()}
      className={`
        relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer
        transition-all duration-200 select-none
        ${drag
          ? "border-accent bg-accent/5 scale-[1.01]"
          : "border-white/10 bg-white/[0.015] hover:border-white/20 hover:bg-white/[0.025]"
        }
      `}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={(e) => handle(e.target.files)}
      />

      <div className="text-4xl mb-3 pointer-events-none">🃏</div>
      <p className="font-display text-white text-lg mb-1 pointer-events-none">
        Drop card photos here
      </p>
      <p className="text-white/40 text-sm pointer-events-none">
        or click to select · multiple cards supported · any quality phone photo works
      </p>

      {drag && (
        <div className="absolute inset-0 rounded-2xl bg-accent/10 flex items-center justify-center animate-fade-in">
          <span className="font-display text-accent-light text-xl">Drop to scan</span>
        </div>
      )}
    </div>
  );
}
