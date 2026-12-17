import "./globals.css";

export const metadata = { title: "ScienceNet", description: "Portal naukowy oparty o dane NASA" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="pl"><body>{children}</body></html>;
}
