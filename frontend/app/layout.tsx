import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Identity Atlas — Map Your Cultural Universe in 3D",
  description:
    "Identity Atlas is a ML-powered application that maps your music, anime, and cinema tastes into an interactive 3D WebGL constellation using sentence embeddings, UMAP, and HDBSCAN clustering.",
  keywords: ["identity", "atlas", "music", "anime", "movies", "3D visualization", "ML", "UMAP", "WebGL"],
  authors: [{ name: "Sara" }],
  openGraph: {
    title: "Identity Atlas — Map Your Cultural Universe in 3D",
    description: "Discover your cultural identity across music, anime, and movies in an interactive 3D star map.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#030303] text-zinc-100">
        {children}
      </body>
    </html>
  );
}
