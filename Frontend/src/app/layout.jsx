import { DM_Sans } from "next/font/google";
import { FyvoraProvider } from "@/context/FyvoraContext";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata = {
  title: "Fyvora — University Student Freelancing & Campus Store",
  description:
    "Student-led freelancing platform and digital essentials marketplace built for students across any university.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={dmSans.variable}>
      <body className="font-sans bg-white text-slate-800 antialiased">
        <FyvoraProvider>{children}</FyvoraProvider>
      </body>
    </html>
  );
}
