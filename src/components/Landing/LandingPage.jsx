import { useState } from "react";
import { Header } from "../Navbar/Header";
import { BlockPrint } from "./BlockPrint";
import { Overview } from "./Overview";
import { Capabilities } from "./Capabilities";
import { Footer } from "./Footer";

export function LandingPage() {
  const [motionPaused, setMotionPaused] = useState(false);

  return (
    <div className="field-site">
      <BlockPrint paused={motionPaused} />
      <Header />
      <main>
        <Overview
          motionPaused={motionPaused}
          onToggleMotion={() => setMotionPaused((paused) => !paused)}
        />
        <Capabilities />
      </main>
      <Footer />
    </div>
  );
}
