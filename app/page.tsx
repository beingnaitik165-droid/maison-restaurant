import { Hero } from "@/components/site/Hero";
import { Story } from "@/components/sections/Story";
import { Menu } from "@/components/sections/Menu";
import { Experiences } from "@/components/sections/Experiences";
import { Chef } from "@/components/sections/Chef";
import { Atmosphere } from "@/components/sections/Atmosphere";
import { Reservation } from "@/components/sections/Reservation";
import { SiteFooter } from "@/components/site/SiteFooter";

export default function Home() {
  return (
    <main id="main">
      <Hero />
      <Story />
      <Menu />
      <Experiences />
      <Chef />
      <Atmosphere />
      <Reservation />
      <SiteFooter />
    </main>
  );
}
