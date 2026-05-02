import { Metadata } from "next";
import SearchPageClient from './search-client';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const query = params.q;

  if (query) {
    return {
      title: `Search: ${query} | KinoKlick`,
      description: `Search results for "${query}". Find movies and TV series on KinoKlick.`,
      openGraph: {
        title: `Search: ${query} | KinoKlick`,
        description: `Search results for "${query}" on KinoKlick.`,
      },
      twitter: {
        card: "summary",
        title: `Search: ${query} | KinoKlick`,
        description: `Search results for "${query}" on KinoKlick.`,
      },
    };
  }

  return {
    title: "Search Movies & TV Series | KinoKlick",
    description: "Search thousands of movies and TV series. Find your next favorite show to watch on KinoKlick.",
    openGraph: {
      title: "Search Movies & TV Series | KinoKlick",
      description: "Search thousands of movies and TV series on KinoKlick.",
    },
    twitter: {
      card: "summary",
      title: "Search Movies & TV Series | KinoKlick",
      description: "Search thousands of movies and TV series on KinoKlick.",
    },
  };
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const query = params.q || '';

  return <SearchPageClient initialQuery={query} />;
}