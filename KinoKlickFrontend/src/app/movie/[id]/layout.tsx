// app/movies/[id]/layout.tsx
import { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  try {
    const { id } = await params;
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/movies/${id}`, {
      next: { revalidate: 60 },
    });

    if (!res.ok) throw new Error("Movie not found");
    const movie = await res.json();

    return {
      title: `${movie.title} | KinoKlick`,
      description: movie.overview || "Watch this movie on KinoKlick.",
      openGraph: {
        title: movie.title,
        description: movie.overview,
        images: [movie.posterPath],
      },
      twitter: {
        card: "summary_large_image",
        title: movie.title,
        description: movie.overview,
        images: [movie.posterPath],
      },
    };
  } catch {
    return {
      title: "Movie | KinoKlick",
      description: "Watch movies online on KinoKlick.",
    };
  }
}

export default function MovieLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}