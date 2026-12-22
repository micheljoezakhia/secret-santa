import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Courier_Prime, Hanken_Grotesk, Homemade_Apple } from "next/font/google";
import { Snowfall } from "@/components/festive/Snowfall";
import "./globals.css";

const bigShoulders = Big_Shoulders({
  variable: "--font-big-shoulders",
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
});

const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
  display: "swap",
});

const homemadeApple = Homemade_Apple({
  variable: "--font-homemade-apple",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

const courierPrime = Courier_Prime({
  variable: "--font-courier-prime",
  weight: ["400", "700"],
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Sealed Santa · Secret Santa draws nobody can peek at",
    template: "%s · Sealed Santa",
  },
  description:
    "Create a Secret Santa room, share one link or code, and let a cryptographic shuffle hand everyone a sealed envelope. Wishlists, anonymous Santa mail, countdowns and a big reveal.",
  applicationName: "Sealed Santa",
};

export const viewport: Viewport = {
  themeColor: "#0e2a23",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bigShoulders.variable} ${hanken.variable} ${homemadeApple.variable} ${courierPrime.variable} antialiased`}
    >
      <body className="relative min-h-[100dvh] overflow-x-hidden">
        <Snowfall />
        <div className="relative z-10 flex min-h-[100dvh] flex-col">{children}</div>
      </body>
    </html>
  );
}
