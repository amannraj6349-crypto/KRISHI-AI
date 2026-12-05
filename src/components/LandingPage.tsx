import React, { useState } from 'react';
import {
  ArrowRight,
  Camera,
  Droplets,
  Menu,
  MessageSquare,
  Store,
  TrendingUp,
  WifiOff,
  X,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

export type WorkspaceTab =
  | 'dashboard'
  | 'diagnosis'
  | 'assistant'
  | 'irrigation'
  | 'market'
  | 'buyers'
  | 'profile';

interface LandingPageProps {
  onEnterWorkspace: (tab?: WorkspaceTab) => void;
}

const HERO_IMG = '/src/assets/images/hero_bihar_farmer_1796449268826.jpg';
const SOURCING_IMG = '/src/assets/images/crop_cycle_sourcing_1796449269901.jpg';
const GROWING_IMG = '/src/assets/images/crop_cycle_growing_1796449270080.jpg';
const SELLING_IMG = '/src/assets/images/crop_cycle_selling_1796449271336.jpg';

export const LandingPage: React.FC<LandingPageProps> = ({ onEnterWorkspace }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const markImageFailed = (key: string) => {
    setFailedImages((prev) => ({ ...prev, [key]: true }));
  };

  return (
    <div className="min-h-screen bg-[#F8F6EF] text-[#17231C]">
      {/* Top Bar Contract: 3 zones — Wordmark | 4 single-line nav links | 1 primary CTA */}
      <header className="sticky top-0 z-40 bg-[#F8F6EF]/95 backdrop-blur-sm border-b border-[#E4DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-xl font-bold tracking-tight text-[#123D2A] whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            KisanMitra AI
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#394A40]"
          >
            <a
              href="#how-it-works"
              className="hover:text-[#123D2A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#crop-cycle"
              className="hover:text-[#123D2A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Crop Cycle
            </a>
            <a
              href="#capabilities"
              className="hover:text-[#123D2A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#why-bihar"
              className="hover:text-[#123D2A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Why Bihar
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onEnterWorkspace('dashboard')}
              className="hidden sm:inline-flex items-center justify-center min-h-[40px] rounded-xl bg-[#123D2A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0E2F20] transition-colors whitespace-nowrap shrink-0"
            >
              Open Dashboard
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E4DFD3] bg-white text-[#123D2A]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E4DFD3] bg-white px-4 py-4 space-y-2">
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-3 rounded-lg text-sm font-medium text-[#17231C] hover:bg-[#F8F6EF]"
            >
              How It Works
            </a>
            <a
              href="#crop-cycle"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-3 rounded-lg text-sm font-medium text-[#17231C] hover:bg-[#F8F6EF]"
            >
              Crop Cycle
            </a>
            <a
              href="#capabilities"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-3 rounded-lg text-sm font-medium text-[#17231C] hover:bg-[#F8F6EF]"
            >
              Features
            </a>
            <a
              href="#why-bihar"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-3 rounded-lg text-sm font-medium text-[#17231C] hover:bg-[#F8F6EF]"
            >
              Why Bihar
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onEnterWorkspace('dashboard');
              }}
              className="w-full min-h-[44px] mt-2 rounded-xl bg-[#123D2A] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Start Farming Smarter
            </button>
          </div>
        )}
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-sm font-medium text-[#2E8B57]">
                PromptWars x Quad Patna · AgriTech Bihar Initiative
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight leading-[1.08] text-[#123D2A]">
                Smart Farming. Better Harvests.
              </h1>

              <p className="text-base sm:text-lg text-[#42544A] leading-relaxed max-w-xl">
                Your AI farming companion for every step from seed to sale. Built specifically for
                farmers across Bihar’s 38 districts to protect crop health, save irrigation costs,
                compare mandi prices, and work reliably even on weak mobile networks.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('dashboard')}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] rounded-xl bg-[#123D2A] px-6 py-3 text-sm sm:text-base font-semibold text-white hover:bg-[#0E2F20] transition-colors whitespace-nowrap"
                >
                  <span>Start Farming Smarter</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <a
                  href="#capabilities"
                  className="inline-flex items-center justify-center min-h-[48px] rounded-xl border border-[#123D2A]/25 bg-white px-6 py-3 text-sm sm:text-base font-semibold text-[#123D2A] hover:bg-[#F1EEE4] transition-colors whitespace-nowrap"
                >
                  Explore Features
                </a>
              </div>

              <div className="pt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-[#55665C]">
                <span>English &amp; Hindi voice support</span>
                <span aria-hidden="true">·</span>
                <span>Offline-ready PWA</span>
                <span aria-hidden="true">·</span>
                <PWAInstallButton variant="compact" />
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-2xl overflow-hidden border border-[#E4DFD3] bg-[#123D2A]/5">
                {!failedImages.hero ? (
                  <img
                    src={HERO_IMG}
                    alt="A smiling farmer in a lush green paddy and wheat field in Bihar using KisanMitra AI on a smartphone"
                    referrerPolicy="no-referrer"
                    onError={() => markImageFailed('hero')}
                    className="w-full h-full min-h-[280px] lg:min-h-[420px] object-cover"
                  />
                ) : (
                  <div className="w-full h-full min-h-[320px] bg-[#123D2A] text-white flex flex-col items-center justify-center p-8 text-center">
                    <p className="text-xl font-bold">Bihar Smart Agriculture Companion</p>
                    <p className="text-sm text-white/80 mt-2">Seed to Sale Digital Support</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Grounded 4-column summary strip below hero split */}
          <div className="mt-12 pt-8 border-t border-[#E4DFD3] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-mono text-2xl font-semibold text-[#123D2A] tabular-nums">3 Stages</p>
              <p className="text-sm text-[#4F6056] mt-1">
                Unified support across Sourcing, Growing, and Selling.
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-[#123D2A] tabular-nums">15+ Districts</p>
              <p className="text-sm text-[#4F6056] mt-1">
                Pre-mapped Bihar mandi hubs and live Open-Meteo weather coordinates.
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-[#123D2A] tabular-nums">2 Languages</p>
              <p className="text-sm text-[#4F6056] mt-1">
                Simple English and conversational Hindi with voice input &amp; read-aloud.
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-[#123D2A] tabular-nums">Offline First</p>
              <p className="text-sm text-[#4F6056] mt-1">
                Save crop logs and farm notes without signal; sync automatically later.
              </p>
            </div>
          </div>
        </section>

        {/* How KisanMitra AI Works */}
        <section id="how-it-works" className="bg-white border-y border-[#E4DFD3] py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#2E8B57]">Simple Daily Workflow</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-[#123D2A]">
                How KisanMitra AI Works on Any Smartphone
              </h2>
              <p className="mt-3 text-base text-[#42544A] leading-relaxed">
                Designed for fast thumb navigation, clear readability in outdoor sunlight, and
                low mobile data consumption.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="pt-6 border-t border-[#E4DFD3]">
                <p className="font-mono text-sm font-medium text-[#2E8B57]">01. Set Your Farm Context</p>
                <h3 className="mt-2 text-xl font-bold text-[#123D2A]">
                  Choose District, Soil &amp; Crop
                </h3>
                <p className="mt-2 text-sm text-[#42544A] leading-relaxed">
                  Select your Bihar district, soil type, and active crop stage once. Every weather
                  check, irrigation plan, and AI answer adapts automatically to your field.
                </p>
              </div>

              <div className="pt-6 border-t border-[#E4DFD3]">
                <p className="font-mono text-sm font-medium text-[#2E8B57]">02. Inspect &amp; Ask Anytime</p>
                <h3 className="mt-2 text-xl font-bold text-[#123D2A]">
                  Snap a Leaf or Speak in Hindi
                </h3>
                <p className="mt-2 text-sm text-[#42544A] leading-relaxed">
                  Photograph yellow or spotted leaves for cautious AI diagnosis, or ask farming
                  questions by voice and listen to short, practical steps read aloud.
                </p>
              </div>

              <div className="pt-6 border-t border-[#E4DFD3]">
                <p className="font-mono text-sm font-medium text-[#2E8B57]">03. Plan Harvest &amp; Sale</p>
                <h3 className="mt-2 text-xl font-bold text-[#123D2A]">
                  Compare Mandis &amp; Connect Buyers
                </h3>
                <p className="mt-2 text-sm text-[#42544A] leading-relaxed">
                  Compare nearby market rates, post your harvest lot, and contact FPOs or regional
                  buyers via direct call or WhatsApp before transporting produce.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Features Across the Crop Cycle */}
        <section id="crop-cycle" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#2E8B57]">Seed to Sale Architecture</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-[#123D2A]">
                Practical Support Across the Entire Crop Cycle
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onEnterWorkspace('profile')}
              className="self-start md:self-auto text-sm font-semibold text-[#123D2A] underline underline-offset-4 hover:text-[#2E8B57]"
            >
              Open Crop Record Tracker
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
            {[
              {
                key: 'sourcing',
                step: 'Stage 01 · Sourcing',
                title: 'Seeds, Soil & Input Planning',
                desc: 'Ask KisanMitra AI about suitable seed varieties for Gangetic alluvial or tal soils, soil testing reminders, and balanced basal fertilizer schedules.',
                img: SOURCING_IMG,
                alt: 'High-yield wheat and maize seeds with soil sample jar and organic fertilizer in Bihar',
                cta: 'Ask About Seeds',
                tab: 'assistant' as WorkspaceTab,
              },
              {
                key: 'growing',
                step: 'Stage 02 · Growing',
                title: 'Crop Health & Smart Irrigation',
                desc: 'Detect leaf spots early with AI vision, schedule pump hours around local rainfall, and log irrigation and fertilizer milestones offline.',
                img: GROWING_IMG,
                alt: 'Green paddy and maize fields with neat irrigation canals in Bihar',
                cta: 'Plan Irrigation',
                tab: 'irrigation' as WorkspaceTab,
              },
              {
                key: 'selling',
                step: 'Stage 03 · Selling',
                title: 'Mandi Prices & Direct Buyers',
                desc: 'Compare district mandi benchmarks across Patna, Sasaram, Purnia, and Bihar Sharif, list your harvest lot, and reach FPOs directly.',
                img: SELLING_IMG,
                alt: 'Freshly harvested golden maize, Bihar wheat sacks, and vegetables at a local mandi',
                cta: 'Check Mandi Prices',
                tab: 'market' as WorkspaceTab,
              },
            ].map((item) => (
              <article
                key={item.key}
                className="bg-white border border-[#E4DFD3] rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#123D2A]/5 overflow-hidden">
                  {!failedImages[item.key] ? (
                    <img
                      src={item.img}
                      alt={item.alt}
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed(item.key)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-[#123D2A]/10 flex items-center justify-center text-sm font-semibold text-[#123D2A]">
                      {item.title}
                    </div>
                  )}
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <p className="text-xs font-medium text-[#2E8B57]">{item.step}</p>
                    <h3 className="mt-1.5 text-xl font-bold text-[#123D2A]">{item.title}</h3>
                    <p className="mt-2 text-sm text-[#42544A] leading-relaxed">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace(item.tab)}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#123D2A] hover:text-[#2E8B57] transition-colors pt-2"
                  >
                    <span>{item.cta}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Deep Capability Highlights (Asymmetric Bento Layout) */}
        <section id="capabilities" className="bg-white border-y border-[#E4DFD3] py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#2E8B57]">Built for Real Field Decisions</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-[#123D2A]">
                Every Tool Focused on Lower Cost and Better Yield
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* AI Crop Health Assistant — wider anchor */}
              <div className="md:col-span-7 bg-[#F8F6EF] border border-[#E4DFD3] rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#123D2A] text-[#F4C542] flex items-center justify-center">
                    <Camera className="w-5 h-5" />
                  </div>
                  <h3 className="text-2xl font-bold text-[#123D2A]">AI Crop Health Assistant</h3>
                  <p className="text-sm sm:text-base text-[#42544A] leading-relaxed">
                    Capture or upload a crop leaf photo for server-side Gemini vision analysis.
                    Get plain-language visible symptom explanations, practical preventive measures,
                    cautious agrochemical safety advice, and clear alerts when to consult your
                    nearest Krishi Vigyan Kendra (KVK).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('diagnosis')}
                    className="inline-flex items-center gap-2 min-h-[44px] rounded-xl bg-[#123D2A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0E2F20] transition-colors"
                  >
                    <span>Diagnose Crop Leaf</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('assistant')}
                    className="inline-flex items-center gap-2 min-h-[44px] rounded-xl border border-[#123D2A]/20 bg-white px-5 py-2.5 text-sm font-semibold text-[#123D2A] hover:bg-[#F1EEE4] transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Ask in Hindi / English</span>
                  </button>
                </div>
              </div>

              {/* Smart Irrigation Guidance */}
              <div className="md:col-span-5 bg-white border border-[#E4DFD3] rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#2E8B57]/12 text-[#2E8B57] flex items-center justify-center">
                    <Droplets className="w-5 h-5" />
                  </div>
                  <h3 className="text-2xl font-bold text-[#123D2A]">Smart Irrigation Guidance</h3>
                  <p className="text-sm sm:text-base text-[#42544A] leading-relaxed">
                    Combine your crop stage, soil type, last watering date, and live 3-day Bihar
                    rainfall outlook to decide whether to run the tubewell today or save diesel and
                    water.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('irrigation')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#123D2A] hover:text-[#2E8B57]"
                >
                  <span>Open Irrigation Planner</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Local Market Price Intelligence */}
              <div className="md:col-span-6 bg-white border border-[#E4DFD3] rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F4C542]/25 text-[#123D2A] flex items-center justify-center">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <h3 className="text-2xl font-bold text-[#123D2A]">Local Market Price Intelligence</h3>
                  <p className="text-sm sm:text-base text-[#42544A] leading-relaxed">
                    Compare Bihar mandi prices side-by-side with 7-day trend charts, clear source
                    attribution, and transparent demo vs. live data labeling—so farmers never guess
                    before loading a tractor.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('market')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#123D2A] hover:text-[#2E8B57]"
                >
                  <span>Compare Mandi Prices</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Direct Buyer Discovery + Offline PWA */}
              <div className="md:col-span-6 bg-[#123D2A] text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-white/12 text-[#F4C542] flex items-center justify-center">
                    <Store className="w-5 h-5" />
                  </div>
                  <h3 className="text-2xl font-bold">Direct Buyers &amp; Offline Sync</h3>
                  <p className="text-sm sm:text-base text-white/85 leading-relaxed">
                    Browse regional FPOs and grain buyers by crop, publish your harvest lot, and
                    keep working when rural data drops. All crop records and field notes queue
                    safely on your phone and sync when internet returns.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('buyers')}
                    className="inline-flex items-center gap-2 min-h-[44px] rounded-xl bg-[#F4C542] px-5 py-2.5 text-sm font-semibold text-[#123D2A] hover:bg-[#eab932] transition-colors"
                  >
                    <span>Find Buyers</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('profile')}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-white/90 hover:text-white"
                  >
                    <WifiOff className="w-4 h-4" />
                    <span>View Offline Capabilities</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Why Bihar's Farmers Need KisanMitra AI */}
        <section id="why-bihar" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-sm font-medium text-[#2E8B57]">Why It Matters in Bihar</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#123D2A]">
                Built Around Smallholder Realities, Not Generic Demos
              </h2>
              <p className="text-base text-[#42544A] leading-relaxed">
                Over 90% of Bihar’s farming families cultivate small and marginal landholdings.
                Losing even 15% of a wheat, paddy, or maize harvest to late pest detection,
                mistimed irrigation, or low farm-gate prices directly impacts household income.
              </p>
            </div>

            <div className="lg:col-span-7 divide-y divide-[#E4DFD3] bg-white border border-[#E4DFD3] rounded-2xl">
              {[
                {
                  title: 'Faster Pest & Disease Identification',
                  body: 'Instead of waiting days or buying expensive unverified sprays from middlemen, farmers can check leaf symptoms early and know when KVK verification is needed.',
                },
                {
                  title: 'Lower Diesel & Tubewell Costs',
                  body: 'Matching crop growth stage and soil moisture with 3-day district rainfall forecasts avoids unnecessary pumping and prevents waterlogging.',
                },
                {
                  title: 'Transparent Selling Decisions',
                  body: 'Seeing price spreads across nearby Bihar mandis and reaching FPO buyers directly reduces distress sales right after harvest.',
                },
                {
                  title: 'Reliable in Low-Connectivity Villages',
                  body: 'Installable as a lightweight PWA that keeps crop histories, irrigation calculators, and field notes accessible offline, syncing automatically once connected.',
                },
              ].map((reason) => (
                <div key={reason.title} className="p-6">
                  <h3 className="text-lg font-bold text-[#123D2A]">{reason.title}</h3>
                  <p className="mt-1.5 text-sm text-[#42544A] leading-relaxed">{reason.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#123D2A] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col md:flex-row justify-between gap-8">
          <div className="max-w-md space-y-2">
            <p className="text-lg font-bold" style={{ fontFamily: 'var(--font-display)' }}>
              KisanMitra AI
            </p>
            <p className="text-sm text-white/80 leading-relaxed">
              Developed for PromptWars x Quad Patna — AgriTech Bihar Challenge: Empowering Farmers
              Through Technology. Supporting smarter decisions from seed to sale.
            </p>
            <p className="text-xs text-white/60 pt-2">
              Agricultural guidance is advisory. For severe crop outbreaks or chemical dosing,
              always consult your nearest Krishi Vigyan Kendra (KVK) or Kisan Call Centre
              (1800-180-1551).
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 text-sm">
            <div className="space-y-2">
              <p className="font-semibold text-[#F4C542]">Workspace</p>
              <ul className="space-y-1.5 text-white/80">
                <li>
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('dashboard')}
                    className="hover:text-white transition-colors"
                  >
                    Farmer Dashboard
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('diagnosis')}
                    className="hover:text-white transition-colors"
                  >
                    AI Crop Diagnosis
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('assistant')}
                    className="hover:text-white transition-colors"
                  >
                    AI Farming Assistant
                  </button>
                </li>
              </ul>
            </div>
            <div className="space-y-2">
              <p className="font-semibold text-[#F4C542]">Planning &amp; Sales</p>
              <ul className="space-y-1.5 text-white/80">
                <li>
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('irrigation')}
                    className="hover:text-white transition-colors"
                  >
                    Smart Irrigation
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('market')}
                    className="hover:text-white transition-colors"
                  >
                    Mandi Prices
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('buyers')}
                    className="hover:text-white transition-colors"
                  >
                    Find Buyers
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
