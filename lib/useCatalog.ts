"use client";

import { useEffect, useState } from "react";
import { ARTISANS, RESTAURANTS, EVENTS, PROS } from "./data";

// Hydrate les tableaux catalogue (artisans, restos, événements, pros) depuis
// /api/catalog — le contenu est géré par l'admin en base. Les tableaux de
// lib/data.ts servent de fallback tant que la réponse n'est pas arrivée.
// Le state tick force un re-render après la mutation en place.
export function useCatalog() {
  const [, setTick] = useState(0);
  useEffect(() => {
    fetch("/api/catalog")
      .then((r) => r.json())
      .then((d) => {
        const apply = (arr: { id: string }[], items: unknown) => {
          if (Array.isArray(items)) arr.splice(0, arr.length, ...(items as { id: string }[]));
        };
        apply(ARTISANS, d?.artisans);
        apply(RESTAURANTS, d?.restaurants);
        apply(EVENTS, d?.events);
        apply(PROS, d?.pros);
        setTick((v) => v + 1);
      })
      .catch(() => {});
  }, []);
}
