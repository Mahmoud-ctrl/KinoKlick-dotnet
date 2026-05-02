// app/series/[id]/layout.tsx
import { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  try {
    const { id } = await params;
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/series/${id}`, {
      next: { revalidate: 60 },
    });

    if (!res.ok) throw new Error("Series not found");
    const series = await res.json();

    const releaseYear = series.releaseDate 
      ? new Date(series.releaseDate).getFullYear() 
      : '';
    
    const seasonCount = series.seasons?.length || 0;
    const description = series.overview || `Watch ${series.title} on KinoKlick. ${seasonCount} season${seasonCount !== 1 ? 's' : ''} available to stream now.`;

    return {
      title: `${series.title}${releaseYear ? ` (${releaseYear})` : ''} | KinoKlick`,
      description: description,
      openGraph: {
        title: series.title,
        description: description,
        images: [series.posterPath],
        type: "video.tv_show",
      },
      twitter: {
        card: "summary_large_image",
        title: series.title,
        description: description,
        images: [series.posterPath],
      },
    };
  } catch {
    return {
      title: "TV Series | KinoKlick",
      description: "Watch TV series online on KinoKlick.",
    };
  }
}

export default function SeriesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}