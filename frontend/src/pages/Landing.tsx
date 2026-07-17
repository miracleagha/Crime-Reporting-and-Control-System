import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

const fadeUp = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
};

const stagger = {
  animate: {
    transition: { staggerChildren: 0.1 },
  },
};

export function Landing() {
  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center overflow-hidden">
        {/* Background Glows */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 -left-32 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-emerald-500/3 rounded-full blur-3xl animate-float animation-delay-200" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center min-h-[80vh]">
            {/* Left side */}
            <motion.div
              initial="initial"
              animate="animate"
              variants={stagger}
              className="space-y-8"
            >
              <motion.div variants={fadeUp} className="flex items-center gap-2">
                <span className="pulse-dot" />
                <span className="tech-label text-white/50">Crime Reporting System</span>
              </motion.div>

              <motion.h1 variants={fadeUp} className="heading text-5xl sm:text-6xl lg:text-[100px] font-light leading-[0.9] tracking-tighter">
                Justice Through{' '}
                <em className="text-emerald-400 italic font-light">Technology</em>
              </motion.h1>

              <motion.p variants={fadeUp} className="text-lg text-white/50 max-w-md leading-relaxed">
                Report crimes safely and anonymously. Track progress in real-time. 
                Help build a safer community through technology-driven justice.
              </motion.p>

              <motion.div variants={fadeUp} className="flex items-center gap-4">
                <Link
                  to="/signup"
                  className="px-6 py-3 rounded-full bg-emerald-500 text-black font-medium btn-glow hover:bg-emerald-400 transition-all duration-300"
                >
                  Report a Crime
                </Link>
                <Link
                  to="/login"
                  className="px-6 py-3 rounded-full border border-white/20 text-white/70 hover:border-emerald-500/50 hover:text-white transition-all duration-300"
                >
                  Sign In
                </Link>
              </motion.div>
            </motion.div>

            {/* Right side - Floating glass cards */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="relative hidden lg:block"
            >
              <div className="relative h-[500px]">
                {/* Card 1 */}
                <motion.div
                  animate={{ y: [0, -15, 0] }}
                  transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute top-0 right-0 w-64 glass rounded-xl p-5"
                >
                  <div className="tech-label text-emerald-400/60 mb-2">Reports Today</div>
                  <div className="heading text-3xl font-light">12</div>
                  <div className="mt-3 h-1 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full w-3/4 bg-emerald-500/50 rounded-full" />
                  </div>
                </motion.div>

                {/* Card 2 */}
                <motion.div
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
                  className="absolute top-40 left-0 w-56 glass rounded-xl p-5"
                >
                  <div className="tech-label text-white/40 mb-2">Resolution Rate</div>
                  <div className="heading text-3xl font-light text-emerald-400">87%</div>
                  <div className="mt-2 text-xs text-white/30">+5% from last month</div>
                </motion.div>

                {/* Card 3 */}
                <motion.div
                  animate={{ y: [0, -12, 0] }}
                  transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
                  className="absolute bottom-10 right-10 w-60 glass rounded-xl p-5"
                >
                  <div className="tech-label text-white/40 mb-2">Active Cases</div>
                  <div className="flex items-center gap-3">
                    <div className="heading text-2xl font-light">24</div>
                    <span className="px-2 py-0.5 rounded-full bg-yellow-500/10 text-yellow-400 text-xs border border-yellow-500/20">
                      Under Review
                    </span>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="tech-label text-emerald-400/60">Features</span>
            <h2 className="heading text-4xl sm:text-5xl font-light mt-4">
              Built for <em className="text-emerald-400 italic">Safety</em>
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1, duration: 0.5 }}
              >
                <SpotlightCard className="h-full">
                  <div className="flex flex-col h-full">
                    <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center mb-4 group-hover:rotate-12 transition-transform">
                      {feature.icon}
                    </div>
                    <h3 className="heading text-lg font-medium mb-2">{feature.title}</h3>
                    <p className="text-sm text-white/50 leading-relaxed flex-1">{feature.description}</p>
                  </div>
                </SpotlightCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section id="cta" className="py-24 relative">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-emerald-500/5 rounded-full blur-3xl" />
        </div>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="heading text-4xl sm:text-6xl lg:text-7xl font-light gradient-text mb-6">
              Make Your Voice Heard
            </h2>
            <p className="text-lg text-white/50 max-w-lg mx-auto mb-8">
              Every report matters. Together, we can build safer communities through transparent, 
              technology-driven crime reporting.
            </p>
            <Link
              to="/signup"
              className="inline-block px-8 py-4 rounded-full bg-emerald-500 text-black font-medium text-lg btn-glow animate-pulse-glow hover:bg-emerald-400 transition-all duration-300"
            >
              Get Started Now
            </Link>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

const features = [
  {
    title: 'Secure Reporting',
    description: 'Submit crime reports with end-to-end encryption and secure file uploads for evidence.',
    icon: (
      <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
      </svg>
    ),
  },
  {
    title: 'Real-time Tracking',
    description: 'Monitor the status of your reports in real-time with detailed progress updates.',
    icon: (
      <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
  {
    title: 'Media Evidence',
    description: 'Upload images and videos as evidence. Our system supports multiple file formats securely.',
    icon: (
      <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    title: 'Admin Dashboard',
    description: 'Comprehensive admin tools for managing reports, tracking resolutions, and generating insights.',
    icon: (
      <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
      </svg>
    ),
  },
  {
    title: 'Status Notifications',
    description: 'Receive email notifications when your report status changes or gets resolved.',
    icon: (
      <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
      </svg>
    ),
  },
  {
    title: 'Crime Control',
    description: 'View implemented crime control measures and their effectiveness in your area.',
    icon: (
      <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
  },
];
