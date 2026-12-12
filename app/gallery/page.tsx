import Link from "next/link";
import { ArrowLeft, Camera, Images } from "lucide-react";

export default function GalleryPage() {
  return (
    <main className="page-shell">
      <header className="site-header">
        <Link href="/" className="brand"><span className="brand-mark"><Camera size={18} /></span> snapbooth<span style={{ color: "#c18495" }}>.</span></Link>
        <Link href="/" className="text-link"><ArrowLeft size={14} style={{ display: "inline", verticalAlign: "middle" }} /> Back home</Link>
      </header>
      <section className="placeholder-page">
        <div className="placeholder-card">
          <Images size={34} color="#bd8292" />
          <h1>Your memories live here.</h1>
          <p>Your gallery will show saved photo sessions. We'll connect it to private Supabase Storage and a session database when we build photo capture and sign-in.</p>
          <Link href="/" className="primary-button" style={{ marginTop: 12 }}>Back to homepage</Link>
        </div>
      </section>
    </main>
  );
}
