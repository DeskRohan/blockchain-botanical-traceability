import React, { useRef, useEffect } from 'react';
import { ShieldCheck, Heart, QrCode, Sprout, Sun, ArrowRight, CheckCircle2, Factory, Leaf, UserCheck, Users, Users2, Globe } from 'lucide-react';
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
    <div className="min-h-screen bg-transparent text-[#2C3F2B] font-sans selection:bg-[#4A6741]/20 overflow-x-hidden relative">
      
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
        <div className="absolute inset-0 bg-gradient-to-b from-[#F9F7F1]/30 via-[#F9F7F1]/50 to-[#F9F7F1]"></div>
      </div>

      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-6 md:px-12 pt-12 pb-24 relative z-10">
        <div className="flex items-center">
          {/* Left Text */}
          <div className="w-full max-w-2xl space-y-8 z-10">
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="text-5xl md:text-7xl font-serif font-bold text-[#2C3F2B] leading-[1.1] tracking-tight"
            >
              Ancient Wisdom.<br />
              Modern Trust.<br />
              Stronger Together.
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="text-lg text-[#4A5D4E] max-w-lg leading-relaxed font-medium"
            >
              Empowering Ayurveda. Enriching Farmers.<br />
              A transparent ecosystem that connects nature, people and purpose on a foundation of trust.
            </motion.p>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="flex flex-wrap items-center gap-4 pt-4"
            >
              <button 
                onClick={() => onNavigate('register')}
                className="px-8 py-4 rounded-full bg-[#3B5336] hover:bg-[#2C3F2B] text-white font-medium transition-all flex items-center gap-2 shadow-lg hover:shadow-xl"
              >
                Explore the Ecosystem <Sprout className="w-4 h-4" />
              </button>
              
              <button 
                onClick={() => onNavigate('verify')}
                className="px-8 py-4 rounded-full border border-[#C5BBA4] hover:bg-[#EAE4D3] text-[#2C3F2B] font-medium transition-all flex items-center gap-2"
              >
                Public Verifier <QrCode className="w-4 h-4" />
              </button>
            </motion.div>
          </div>
        </div>

        {/* Feature Pills */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="flex flex-wrap items-center justify-center lg:justify-start gap-4 mt-16 relative z-20"
        >
          {[
            { icon: Leaf, title: 'Ayurveda', sub: 'Pure & Authentic' },
            { icon: Users, title: 'Farmers', sub: 'Empowered' },
            { icon: Sun, title: 'Nature', sub: 'Protected' },
            { icon: ShieldCheck, title: 'Trust', sub: 'On Blockchain' }
          ].map((pill, i) => (
            <div key={i} className="flex items-center gap-3 bg-white/80 backdrop-blur-md px-5 py-3 rounded-2xl shadow-sm border border-[#EAE4D3]">
              <pill.icon className="w-6 h-6 text-[#4A6741]" />
              <div>
                <div className="font-bold text-[#2C3F2B] text-sm leading-none">{pill.title}</div>
                <div className="text-[10px] text-[#4A5D4E]">{pill.sub}</div>
              </div>
            </div>
          ))}
        </motion.div>
      </div>

      <div className="bg-[#F9F7F1] relative z-20 pt-20">
        {/* Block 1 */}
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-16 lg:py-24">
          <div className="flex flex-col lg:flex-row items-center gap-16">
            <div className="lg:w-1/2 space-y-6">
              <h3 className="text-sm font-bold tracking-widest uppercase text-[#4A6741]">Empowering the Roots</h3>
              <h2 className="text-4xl md:text-5xl font-serif font-bold text-[#2C3F2B] leading-tight">
                Nurturing the earth, uplifting the farmer.
              </h2>
              <div className="h-px w-24 bg-[#4A6741]/30"></div>
              <p className="text-lg text-[#4A5D4E] leading-relaxed">
                Our journey begins at the source. We work directly with smallholder farmers and wild collectors, ensuring fair prices, sustainable practices, and recognition for those who nurture nature's healing herbs.
              </p>
            </div>
            <div className="lg:w-1/2">
              <img src="/journey_farm.jpg" alt="Farming herbs" className="w-full h-[400px] object-cover rounded-3xl shadow-xl" />
            </div>
          </div>
        </div>

        {/* Block 2 */}
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-16 lg:py-24">
          <div className="flex flex-col lg:flex-row-reverse items-center gap-16">
            <div className="lg:w-1/2 space-y-6">
              <h3 className="text-sm font-bold tracking-widest uppercase text-[#4A6741]">Honoring Tradition</h3>
              <h2 className="text-4xl md:text-5xl font-serif font-bold text-[#2C3F2B] leading-tight">
                Pure Ayurveda, secured by blockchain.
              </h2>
              <div className="h-px w-24 bg-[#4A6741]/30"></div>
              <p className="text-lg text-[#4A5D4E] leading-relaxed">
                By blending timeless Ayurvedic wisdom with modern blockchain technology, we guarantee the origin, authenticity, and purity of every single batch. Every transaction is immutable, completely transparent, and verifiable by anyone.
              </p>
            </div>
            <div className="lg:w-1/2">
              <img src="/promise_ayurveda.jpg" alt="Ayurvedic herbs" className="w-full h-[400px] object-cover rounded-3xl shadow-xl" />
            </div>
          </div>
        </div>

        {/* Block 3 */}
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-16 lg:py-24">
          <div className="flex flex-col lg:flex-row items-center gap-16">
            <div className="lg:w-1/2 space-y-6">
              <h3 className="text-sm font-bold tracking-widest uppercase text-[#4A6741]">Validated by Science</h3>
              <h2 className="text-4xl md:text-5xl font-serif font-bold text-[#2C3F2B] leading-tight">
                Testing you can trust, quality you can feel.
              </h2>
              <div className="h-px w-24 bg-[#4A6741]/30"></div>
              <p className="text-lg text-[#4A5D4E] leading-relaxed">
                Each batch undergoes rigorous scientific validation in certified laboratories. From active botanical compounds to heavy metal safety checks, the test results are uploaded directly to the blockchain, ensuring the formulations you consume are exactly as nature intended.
              </p>
            </div>
            <div className="lg:w-1/2">
              <img src="/journey_lab.jpg" alt="Laboratory testing" className="w-full h-[400px] object-cover rounded-3xl shadow-xl" />
            </div>
          </div>
        </div>

      {/* Stats Section */}
      <div className="max-w-5xl mx-auto px-6 py-20 border-b border-[#D8D2BC]">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { num: '500+', label: 'Farmers Empowered', icon: Users2 },
            { num: '2000+', label: 'Acres of Organic Farms', icon: Leaf },
            { num: '150+', label: 'Herbs Tracked', icon: Heart },
            { num: '100%', label: 'Transparency', icon: ShieldCheck }
          ].map((stat, i) => (
            <div key={i} className="text-center flex flex-col items-center">
              <stat.icon className="w-8 h-8 text-[#4A6741] mb-4" strokeWidth={1.5} />
              <div className="text-3xl font-serif font-bold text-[#2C3F2B]">{stat.num}</div>
              <div className="text-sm font-medium text-[#4A5D4E] uppercase tracking-wide mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Stakeholders Icons */}
      <div className="max-w-6xl mx-auto px-6 py-24 text-center">
        <h3 className="text-2xl font-serif font-bold text-[#2C3F2B] mb-12 flex items-center justify-center gap-3">
          Together, We Create Impact <Leaf className="w-5 h-5 text-[#4A6741]" />
        </h3>
        
        <div className="flex flex-wrap justify-center gap-10 md:gap-16">
          {[
            { name: 'Farmers', desc: 'Grow with care' },
            { name: 'Collectors', desc: 'Preserve quality' },
            { name: 'Manufacturers', desc: 'Create with purity' },
            { name: 'Researchers', desc: 'Validate with science' },
            { name: 'Practitioners', desc: 'Heal with trust' },
            { name: 'Consumers', desc: 'Live with wellness' }
          ].map((item, i) => (
            <div key={i} className="flex flex-col items-center gap-3 group">
              <div className="w-20 h-20 rounded-full bg-white border border-[#EAE4D3] shadow-sm flex items-center justify-center group-hover:bg-[#F4F1E1] transition-colors group-hover:scale-105 duration-300">
                <div className="w-10 h-10 bg-[#4A6741]/10 rounded-full flex items-center justify-center">
                  <Sun className="w-5 h-5 text-[#4A6741]" />
                </div>
              </div>
              <div>
                <div className="font-bold text-[#2C3F2B] text-sm">{item.name}</div>
                <div className="text-xs text-[#4A5D4E]">{item.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Banner */}
      <div className="max-w-7xl mx-auto px-6 pb-24">
        <div className="bg-[#2D432D] rounded-3xl p-8 md:p-12 flex flex-col md:flex-row items-center justify-between gap-8 text-center md:text-left overflow-hidden relative">
          <div className="absolute inset-0 opacity-20 bg-[url('/footer_landscape.jpg')] bg-cover bg-center mix-blend-overlay"></div>
          
          <h2 className="text-3xl md:text-4xl font-serif font-bold text-[#EAE4D3] leading-tight max-w-xl relative z-10">
            Be a part of a movement that heals lives and protects our planet.
          </h2>
          
          <div className="relative z-10 flex flex-col items-center md:items-end gap-2">
            <button 
              onClick={() => onNavigate('register')}
              className="px-8 py-4 rounded-full bg-[#F4F1E1] hover:bg-white text-[#2C3F2B] font-bold transition-all flex items-center gap-2 shadow-lg"
            >
              Join the Ecosystem <Sprout className="w-5 h-5" />
            </button>
            <span className="text-xs text-[#EAE4D3]/70 font-medium">Together, let's build a healthier world.</span>
          </div>
        </div>
      </div>

      </div>
    </div>
  );
};
