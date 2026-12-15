import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/catalog";

// GET /api/catalog : catalogue public (artisans, restos, événements, pros)
export async function GET() {
  try {
    return NextResponse.json(getCatalog());
  } catch {
    return NextResponse.json({ error: "Catalogue indisponible" }, { status: 500 });
  }
}
