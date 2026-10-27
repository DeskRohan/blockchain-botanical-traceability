import React, { useRef, useEffect } from 'react';
import { ShieldCheck, Heart, QrCode, Sprout, Sun, ArrowRight, CheckCircle2, Factory, Leaf, UserCheck, Users, Users2, Globe, Camera } from 'lucide-react';
import { motion } from 'framer-motion';

interface LandingScreenProps {
  onNavigate: (screen: string) => void;
}

export const LandingScreen: React.FC<LandingScreenProps> = ({ onNavigate }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      // Slow down a 10s video to run for 15s (10 / 15 = 0.66)
      videoRef.current.playbackRate = 0.66;
    }
  }, []);

  return (
    <div className="min-h-screen bg-transparent text-charcoal font-sans selection:bg-botani-green/20 overflow-x-hidden relative">
      
      {/* Background Video */}
      <div className="absolute top-0 left-0 w-full h-[90vh] md:h-[1000px] z-[-1] pointer-events-none">
        <video 
          ref={videoRef}
          autoPlay 
          loop 
          muted 
          playsInline 
          className="w-full h-full object-cover"
          style={{ maskImage: 'linear-gradient(to bottom, black 50%, transparent 100%)', WebkitMaskImage: 'linear-gradient(to bottom, black 50%, transparent 100%)' }}
        >
          <source src="/bg.mp4" type="video/mp4" />
        </video>
        {/* Soft overlay to ensure text remains readable */}
        <div className="absolute inset-0 bg-gradient-to-b from-ivory/40 via-ivory/70 to-ivory"></div>
      </div>

      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 pt-8 sm:pt-12 pb-16 sm:pb-24 relative z-10">
        <div className="flex items-center">
          {/* Left Text */}
          <div className="w-full max-w-2xl space-y-6 sm:space-y-8 z-10">
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="text-3xl sm:text-5xl md:text-7xl font-serif font-bold text-forest leading-[1.15] tracking-tight"
            >
              Ancient Wisdom.<br />
              Modern Trust.<br />
              Stronger Together.
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="text-base sm:text-lg text-stone max-w-lg leading-relaxed font-normal"
            >
              Empowering Ayurveda. Enriching Farmers.<br />
              A transparent ecosystem that connects nature, people and purpose on a foundation of cryptographic botanical provenance.
            </motion.p>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="flex flex-col xs:flex-row flex-wrap items-stretch xs:items-center gap-3 md:gap-4 pt-2 sm:pt-4"
            >
              <button 
                onClick={() => onNavigate('register')}
                className="px-6 sm:px-7 py-3.5 rounded-full bg-forest hover:bg-forest-light text-soft-white font-medium transition-all flex items-center justify-center gap-2 shadow-elevated text-xs sm:text-sm touch-target"
              >
                <span>Explore Ecosystem</span> <Sprout className="w-4 h-4 shrink-0 text-sage" />
              </button>
              
              <button 
                onClick={() => onNavigate('verify-scan')}
                className="px-5 sm:px-6 py-3.5 rounded-full bg-soft-white hover:bg-parchment/60 text-forest border border-parchment font-semibold transition-all flex items-center justify-center gap-2 shadow-card text-xs sm:text-sm touch-target"
              >
                <Camera className="w-4 h-4 text-botani-green shrink-0" />
                <span>Scan Product QR</span>
              </button>

              <button 
                onClick={() => onNavigate('verify')}
                className="px-5 sm:px-6 py-3.5 rounded-full border border-parchment-dark hover:bg-parchment text-forest font-medium transition-all flex items-center justify-center gap-2 text-xs sm:text-sm touch-target"
              >
                <QrCode className="w-4 h-4 shrink-0 text-stone" />
                <span>Enter Batch ID</span>
              </button>
            </motion.div>
          </div>
        </div>

        {/* Feature Pills */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-center lg:justify-start gap-2.5 sm:gap-4 mt-12 sm:mt-16 relative z-20"
        >
          {[
            { icon: Leaf, title: 'Ayurveda', sub: 'Pure & Authentic' },
            { icon: Users, title: 'Farmers', sub: 'Fair Provenance' },
            { icon: Sun, title: 'Nature', sub: 'Certified Origin' },
            { icon: ShieldCheck, title: 'Trust', sub: 'Ethereum Sepolia' }
          ].map((pill, i) => (
            <div key={i} className="flex items-center gap-2 sm:gap-3 bg-soft-white/90 backdrop-blur-md px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-2xl shadow-card border border-parchment">
              <pill.icon className="w-5 h-5 sm:w-6 sm:h-6 text-botani-green shrink-0" />
              <div>
                <div className="font-bold text-forest text-xs sm:text-sm leading-none">{pill.title}</div>
                <div className="text-[9px] sm:text-[10px] text-stone mt-0.5">{pill.sub}</div>
              </div>
            </div>
          ))}
        </motion.div>
      </div>

      <div className="bg-ivory relative z-20 pt-12 sm:pt-20">
        {/* Block 1 */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 py-10 sm:py-16 lg:py-24">
          <div className="flex flex-col lg:flex-row items-center gap-8 sm:gap-16">
            <div className="w-full lg:w-1/2 space-y-4 sm:space-y-6">
              <h3 className="text-xs sm:text-sm font-semibold tracking-widest uppercase text-terracotta">Empowering the Roots</h3>
              <h2 className="text-2xl sm:text-4xl md:text-5xl font-serif font-bold text-forest leading-tight">
                Nurturing the earth, uplifting the farmer.
              </h2>
              <div className="h-px w-24 bg-parchment-dark"></div>
              <p className="text-sm sm:text-base lg:text-lg text-stone leading-relaxed">
                Our journey begins at the source. We work directly with smallholder farmers and wild collectors, ensuring fair prices, sustainable practices, and recognition for those who nurture nature's healing herbs.
              </p>
            </div>
            <div className="w-full lg:w-1/2">
              <img src="/journey_farm.jpg" alt="Farming herbs" className="w-full h-[240px] sm:h-[340px] lg:h-[400px] object-cover rounded-3xl shadow-elevated border border-parchment" />
            </div>
          </div>
        </div>

        {/* Block 2 */}
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-16 lg:py-24">
          <div className="flex flex-col lg:flex-row-reverse items-center gap-16">
            <div className="lg:w-1/2 space-y-6">
              <h3 className="text-sm font-semibold tracking-widest uppercase text-terracotta">Honoring Tradition</h3>
              <h2 className="text-4xl md:text-5xl font-serif font-bold text-forest leading-tight">
                Pure Ayurveda, secured by blockchain.
              </h2>
              <div className="h-px w-24 bg-parchment-dark"></div>
              <p className="text-lg text-stone leading-relaxed">
                By blending timeless Ayurvedic botanical wisdom with modern cryptographic verification, we trace the origin, authenticity, and purity of every single batch. Every transfer is cryptographically signed, immutable, and verifiable by anyone.
              </p>
            </div>
            <div className="lg:w-1/2">
              <img src="/promise_ayurveda.jpg" alt="Ayurvedic herbs" className="w-full h-[400px] object-cover rounded-3xl shadow-elevated border border-parchment" />
            </div>
          </div>
        </div>

        {/* Block 3 */}
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-16 lg:py-24">
          <div className="flex flex-col lg:flex-row items-center gap-16">
            <div className="lg:w-1/2 space-y-6">
              <h3 className="text-sm font-semibold tracking-widest uppercase text-terracotta">Validated by Science</h3>
              <h2 className="text-4xl md:text-5xl font-serif font-bold text-forest leading-tight">
                Testing you can trust, quality you can feel.
              </h2>
              <div className="h-px w-24 bg-parchment-dark"></div>
              <p className="text-lg text-stone leading-relaxed">
                Each batch undergoes rigorous scientific validation in certified laboratories. From active botanical compounds to heavy metal safety checks, test reports are anchored directly to the batch, ensuring the formulations you consume are pure and compliant.
              </p>
            </div>
            <div className="lg:w-1/2">
              <img src="/journey_lab.jpg" alt="Laboratory testing" className="w-full h-[400px] object-cover rounded-3xl shadow-elevated border border-parchment" />
            </div>
          </div>
        </div>

      {/* Stats Section */}
      <div className="max-w-5xl mx-auto px-6 py-20 border-b border-parchment">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { num: '500+', label: 'Farmers Empowered', icon: Users2 },
            { num: '2000+', label: 'Acres of Certified Farms', icon: Leaf },
            { num: '150+', label: 'Herbs Tracked', icon: Heart },
            { num: '100%', label: 'Traceability', icon: ShieldCheck }
          ].map((stat, i) => (
            <div key={i} className="text-center flex flex-col items-center">
              <stat.icon className="w-8 h-8 text-botani-green mb-4" strokeWidth={1.5} />
              <div className="text-3xl font-serif font-bold text-forest">{stat.num}</div>
              <div className="text-xs font-semibold text-stone uppercase tracking-wider mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Stakeholders Icons */}
      <div className="max-w-6xl mx-auto px-6 py-24 text-center">
        <h3 className="text-2xl font-serif font-bold text-forest mb-12 flex items-center justify-center gap-3">
          Together, We Create Impact <Leaf className="w-5 h-5 text-botani-green" />
        </h3>
        
        <div className="flex flex-wrap justify-center gap-10 md:gap-16">
          {[
            { name: 'Farmers', desc: 'Cultivate with care' },
            { name: 'Collectors', desc: 'Preserve botanical quality' },
            { name: 'Laboratories', desc: 'Validate assay & purity' },
            { name: 'Manufacturers', desc: 'Craft formulation batches' },
            { name: 'QA Certifiers', desc: 'Approve compliance' },
            { name: 'Consumers', desc: 'Verify transparent origins' }
          ].map((item, i) => (
            <div key={i} className="flex flex-col items-center gap-3 group">
              <div className="w-20 h-20 rounded-full bg-soft-white border border-parchment shadow-card flex items-center justify-center group-hover:bg-parchment-light transition-colors group-hover:scale-105 duration-300">
                <div className="w-10 h-10 bg-sage-subtle rounded-full flex items-center justify-center">
                  <Sun className="w-5 h-5 text-botani-green" />
                </div>
              </div>
              <div>
                <div className="font-bold text-forest text-sm">{item.name}</div>
                <div className="text-xs text-stone">{item.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Banner */}
      <div className="max-w-7xl mx-auto px-6 pb-24">
        <div className="bg-forest rounded-3xl p-8 md:p-12 flex flex-col md:flex-row items-center justify-between gap-8 text-center md:text-left overflow-hidden relative shadow-elevated">
          <div className="absolute inset-0 opacity-20 bg-[url('/footer_landscape.jpg')] bg-cover bg-center mix-blend-overlay"></div>
          
          <h2 className="text-3xl md:text-4xl font-serif font-bold text-ivory leading-tight max-w-xl relative z-10">
            Be a part of a movement that honors tradition and protects botanical authenticity.
          </h2>
          
          <div className="relative z-10 flex flex-col items-center md:items-end gap-2">
            <button 
              onClick={() => onNavigate('register')}
              className="px-8 py-4 rounded-full bg-ivory hover:bg-soft-white text-forest font-bold transition-all flex items-center gap-2 shadow-elevated touch-target"
            >
              <span>Join the Ecosystem</span> <Sprout className="w-5 h-5 text-botani-green" />
            </button>
            <span className="text-xs text-ivory/70 font-medium">Cultivating trust from seed to remedy.</span>
          </div>
        </div>
      </div>

      </div>
    </div>
  );
};
