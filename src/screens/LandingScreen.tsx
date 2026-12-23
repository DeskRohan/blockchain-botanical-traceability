import React from 'react';
import {
  QrCode,
  ArrowRight,
  Camera,
  Sprout,
  FlaskConical,
  Factory,
  Building2,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';

interface LandingScreenProps {
  onNavigate: (screen: string) => void;
}

export const LandingScreen: React.FC<LandingScreenProps> = ({ onNavigate }) => {
  return (
    <div className="bg-[#FCFAF6] text-[#302D2B] font-sans overflow-x-hidden">
      {/* Asymmetric Editorial Hero */}
      <section className="border-b border-botani-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Left Column: Editorial Typography & Primary Actions */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-[#0053E2]">
                <span className="w-2 h-2 rounded-full bg-[#FFC220]" />
                <span>Ethereum Sepolia • Herbal Supply-Chain Traceability</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-serif font-bold text-[#302D2B] leading-[1.08] tracking-tight">
                Ancient Wisdom.
                <br />
                Verifiable Origin.
                <br />
                <span className="text-[#0053E2]">Modern Trust.</span>
              </h1>

              <p className="text-base sm:text-lg text-[#5C5954] max-w-xl leading-relaxed">
                FarmsGo connects smallholder cultivators, collection centers, testing laboratories,
                and manufacturers on a shared, tamper-evident provenance ledger backed by Ethereum
                Sepolia.
              </p>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="fg-btn-primary px-6 py-3 touch-target"
                >
                  <span>Register Stakeholder</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('verify-scan')}
                  className="fg-btn-secondary px-5 py-3 touch-target"
                >
                  <Camera className="w-4 h-4 text-[#0053E2]" />
                  <span>Scan Product QR</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('verify')}
                  className="px-4 py-3 text-sm font-medium text-[#302D2B] hover:text-[#0053E2] transition-colors flex items-center justify-center gap-2 touch-target"
                >
                  <QrCode className="w-4 h-4 text-[#66635C]" />
                  <span>Enter Batch ID</span>
                </button>
              </div>
            </div>

            {/* Right Column: Art-Directed Botanical Frame */}
            <div className="lg:col-span-5">
              <figure className="bg-white border border-botani-border rounded-lg p-2.5">
                <img
                  src="/journey_farm.jpg"
                  alt="Botanical harvest at source farm"
                  className="w-full h-[260px] sm:h-[340px] lg:h-[390px] object-cover rounded"
                />
                <figcaption className="pt-2.5 px-1 flex items-center justify-between text-[11px] text-[#66635C]">
                  <span className="font-medium text-[#302D2B]">Source-to-Shelf Provenance</span>
                  <span className="font-mono">SHA-256 • Sepolia</span>
                </figcaption>
              </figure>
            </div>
          </div>

          {/* Genuine Architecture Strip (No Fake Stats) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mt-14 pt-10 border-t border-botani-border">
            {[
              { label: 'Custody Model', value: '6-Role Chain', note: 'Farmer to QA Officer' },
              { label: 'Integrity Proof', value: 'SHA-256', note: 'Canonical record hashing' },
              { label: 'Public Ledger', value: 'Sepolia', note: 'Ethereum testnet anchoring' },
              { label: 'Consumer Access', value: 'QR Verify', note: 'No wallet required' },
            ].map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#66635C]">
                  {item.label}
                </div>
                <div className="text-xl sm:text-2xl font-serif font-bold text-[#302D2B] tabular-nums">
                  {item.value}
                </div>
                <div className="text-xs text-[#66635C]">{item.note}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Editorial Supply-Chain Journey */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-16 sm:py-20 space-y-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
          <div className="lg:col-span-5 space-y-3">
            <div className="fg-eyebrow">01 • Source Origin</div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#302D2B] leading-tight">
              Geo-tagged harvests recorded at the farm.
            </h2>
            <p className="text-sm sm:text-base text-[#5C5954] leading-relaxed">
              Verified farmers and wild collectors log botanical species, harvest dates, GPS
              coordinates, and field photographs directly into a traceable batch record.
            </p>
          </div>
          <div className="lg:col-span-7">
            <div className="bg-white border border-botani-border rounded-lg p-2">
              <img
                src="/promise_ayurveda.jpg"
                alt="Ayurvedic herbs"
                className="w-full h-[240px] sm:h-[320px] object-cover rounded"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center pt-12 border-t border-botani-border">
          <div className="lg:col-span-7 order-2 lg:order-1">
            <div className="bg-white border border-botani-border rounded-lg p-2">
              <img
                src="/journey_lab.jpg"
                alt="Laboratory testing"
                className="w-full h-[240px] sm:h-[320px] object-cover rounded"
              />
            </div>
          </div>
          <div className="lg:col-span-5 order-1 lg:order-2 space-y-3">
            <div className="fg-eyebrow">02 • Laboratory &amp; QA</div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#302D2B] leading-tight">
              Scientific assays and independent QA sign-off.
            </h2>
            <p className="text-sm sm:text-base text-[#5C5954] leading-relaxed">
              Testing laboratories record purity, active compound percentages, and heavy-metal
              screening. Each stage hash is anchored on Ethereum Sepolia so any tampering is
              immediately detectable.
            </p>
          </div>
        </div>
      </section>

      {/* Stakeholders Directory */}
      <section className="bg-white border-y border-botani-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-14 sm:py-16">
          <div className="max-w-xl mb-10 space-y-1.5">
            <div className="fg-eyebrow">Supply-Chain Roles</div>
            <h3 className="text-2xl font-serif font-bold text-[#302D2B]">
              One connected botanical network
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { name: 'Farmers', desc: 'Cultivate & register', icon: Sprout },
              { name: 'Collectors', desc: 'Intake & grading', icon: Building2 },
              { name: 'Laboratories', desc: 'Assay & CoA', icon: FlaskConical },
              { name: 'Manufacturers', desc: 'Formulation lots', icon: Factory },
              { name: 'QA Certifiers', desc: 'Compliance sign-off', icon: CheckCircle2 },
              { name: 'Consumers', desc: 'Verify via QR', icon: QrCode },
            ].map((item) => (
              <div
                key={item.name}
                className="p-4 rounded-lg border border-botani-border bg-[#FCFAF6] space-y-2.5"
              >
                <item.icon className="w-4 h-4 text-[#0053E2]" />
                <div>
                  <div className="font-semibold text-[#302D2B] text-sm">{item.name}</div>
                  <div className="text-[11px] text-[#66635C] mt-0.5">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Call to Action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-16">
        <div className="bg-[#302D2B] rounded-lg p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#FFC220]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>FarmsGo Platform</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#FCFAF6] leading-tight">
              Protect botanical authenticity from soil to shelf.
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="fg-btn-primary px-6 py-3 shrink-0 touch-target"
          >
            <span>Get Started</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
