import "./globals.css";

export const metadata = {
  title: "SnowProof",
  description: "Brøyting/strøing dokumentasjon",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="no">
      <body>{children}</body>
    </html>
  );
}
