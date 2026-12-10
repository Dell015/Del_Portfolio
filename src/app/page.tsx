import { Hero } from "@/components/hero/Hero";
import { About } from "@/components/about/About";
import { AmbientGradient } from "@/components/AmbientGradient";
import { Background } from "@/components/background/Background";
import { ProjectsSection } from "@/components/projects/ProjectsSection";
import { SkillsField } from "@/components/skills/SkillsField";
import { HandRevealSection } from "@/components/resume/HandRevealSection";
import { Footer } from "@/components/footer/Footer";
import { HomeView } from "@/components/home/HomeView";
import { ChapterScroll } from "@/components/ChapterScroll";
import { MobileHome } from "@/components/mobile/MobileHome";
import { isEmailConfigured } from "@/lib/email/sendContactEmail";
import { discoverMomentPhotos } from "@/lib/content/discoverMomentPhotos";
import { workJsonLd } from "@/lib/structuredData";

export default async function Home() {
  // Resolved on the server so the contact form never renders as live when
  // submitting would fail. Only the boolean crosses to the client, never the key.
  const contactEnabled = isEmailConfigured();
  const photosBySlug = await discoverMomentPhotos();

  return (
    <>
      {/* Every project and website as structured data, readable without running the page. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(workJsonLd()).replace(/</g, "\\u003c") }}
      />
      <HomeView
        quick={<MobileHome contactEnabled={contactEnabled} photosBySlug={photosBySlug} />}
        full={
          <>
            {/* Desktop: one scroll gesture = one section. */}
            <ChapterScroll />
            <AmbientGradient />
            <main id="main" tabIndex={-1} className="outline-none">
              <Hero />
              <About />
              <ProjectsSection />
              <SkillsField />
              <Background />
              <HandRevealSection />
            </main>
            <Footer contactEnabled={contactEnabled} />
          </>
        }
      />
    </>
  );
}
