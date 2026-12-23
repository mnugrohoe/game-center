"use client";

import { text } from "./i18n";
import { useSaveFailed } from "./store";

export function SaveWarning() {
  if (!useSaveFailed()) return null;
  return (
    <p role="alert" className="mx-auto max-w-md bg-dawn px-4 py-2 text-center font-semibold text-night">
      {text.notSaved}
    </p>
  );
}
