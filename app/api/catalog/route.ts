import { NextResponse } from "next/server";
import { getCatalogLive } from "@/lib/catalog";

// GET /api/catalog : catalogue public (artisans, restos, événements, pros)
// Les notes intègrent les avis publiés par les membres.
export async function GET() {
  try {
    return NextResponse.json(getCatalogLive());
  } catch {
    return NextResponse.json({ error: "Catalogue indisponible" }, { status: 500 });
  }
}
