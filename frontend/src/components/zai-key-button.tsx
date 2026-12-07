"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";

export function ZaiKeyButton() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [key, setKey] = useState("");

  return (
    <div className="ml-auto">
      <Button variant="outline" size="sm" onClick={() => {
        setKey(window.sessionStorage.getItem("likeable:zai-api-key") ?? "");
        dialog.current?.showModal();
      }}>
        Z.ai API key
      </Button>
      <dialog ref={dialog} aria-labelledby="zai-key-title" onClose={() => setKey("")}
        className="m-auto w-[min(24rem,calc(100%-2rem))] rounded-xl border bg-background p-5 text-foreground shadow-lg backdrop:bg-black/50">
        <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault();
          if (key.trim()) window.sessionStorage.setItem("likeable:zai-api-key", key.trim());
          else window.sessionStorage.removeItem("likeable:zai-api-key");
          dialog.current?.close();
        }}>
          <div>
            <label id="zai-key-title" htmlFor="zai-key" className="font-medium">Z.ai API key</label>
            <p className="mt-1 text-sm text-muted-foreground">Used for generation in this tab. Clear the field and save to remove it.</p>
          </div>
          <input id="zai-key" type="password" autoComplete="off" spellCheck={false}
            value={key} onChange={(event) => setKey(event.target.value)}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm" />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => dialog.current?.close()}>Cancel</Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
