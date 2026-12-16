import Link from "next/link";
import { Camera, Download, Film, LayoutGrid, Palette } from "lucide-react";
import "./landing.css";

const FEATURES = [
  [Camera, "Capture with your camera", "Countdown, retakes and two to six shots."],
  [LayoutGrid, "Pick your grid", "A tall strip, a two-across grid or side by side."],
  [Palette, "Make it yours", "Colours, stickers, text, filters and themes."],
  [Film, "Live Photos", "Your strip, moving, in the very same layout."],
  [Download, "Save in high quality", "A crisp PNG or a short looping video."],
] as const;

const STEPS = ["Capture your moments.", "Customize your photo strip.", "Download and share your memories."];

export default function Home() {
  const start = <Link href="/booth" className="primary-button">Start Photobooth</Link>;
  return (
    <main className="page-shell landing">
      <header className="site-header">
        <Link href="/" className="brand"><span className="brand-mark"><Camera size={18} /></span> snapbooth</Link>
        <nav className="nav-links">
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <Link href="/booth" className="nav-cta">Start Photobooth</Link>
        </nav>
      </header>

      <section className="hero">
        <div>
          <h1>Your Moments, <em>Your Way.</em></h1>
          <p className="hero-copy">Capture, customize and keep your memories in a little photo booth that lives in your browser.</p>
          <div className="hero-actions">{start}<a href="#how" className="text-link">See how it works</a></div>
          <p className="hero-note">No sign-up. Your photos stay on your device.</p>
        </div>
        <div className="hero-art" aria-hidden="true">
          {["back", "front"].map((side) => (
            <div key={side} className={`float ${side}`}>
              <div className="photo-strip">
                {["/pic1.jpg", "/pic2.jpg", "/pic3.jpg"].map((src) => (
                <div key={src} className="photo-frame photo-real">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" />
                  </div>
                  ))}
                <div className="strip-label">snapbooth</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section" id="features">
        <div className="section-heading"><h2>Everything in the booth</h2></div>
        <div className="template-grid">
          {FEATURES.map(([Icon, title, text]) => (
            <article key={title} className="template-card reveal"><Icon size={24} /><h3>{title}</h3><p>{text}</p></article>
          ))}
        </div>
      </section>

      <section className="steps-band" id="how">
        <div className="steps-inner">
          <div className="section-heading"><h2>Three little steps</h2></div>
          <ol className="steps-grid">
            {STEPS.map((step, i) => <li key={step} className="step reveal"><span className="step-number">{i + 1}</span><h3>{step}</h3></li>)}
          </ol>
          {start}
        </div>
      </section>

      <footer className="site-footer"><span>snapbooth.</span><span>Little moments, beautifully framed.</span></footer>
    </main>
  );
}
