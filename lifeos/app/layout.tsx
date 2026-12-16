import "./globals.css";
export const metadata = { title: "LifeOS" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="nl"><body>{children}</body></html>;
}
