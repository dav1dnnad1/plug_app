"use client";
import { motion } from "framer-motion";

export default function Hero() {
  return (
    <section className="min-h-[72vh] flex items-center justify-center text-center px-6 pt-24">
      <div className="max-w-3xl">
        <motion.h1 initial={{ y: 20, opacity: 0 }} animate={{ y:0, opacity:1 }} transition={{ duration:0.7 }} className="hero-title text-5xl md:text-7xl lowercase">
          find · connect · <span className="text-accent">plug</span>
        </motion.h1>

        <motion.p initial={{ y:12, opacity:0 }} animate={{ y:0, opacity:1 }} transition={{ delay:0.12 }} className="mt-6 text-lg text-gray-600 max-w-xl mx-auto">
          Discover trusted local professionals; message, book and pay with confidence. Services at your fingertips
        </motion.p>

        <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.28 }} className="mt-8 flex gap-4 justify-center">
          <a href="#explore" className="btn-accent">get started</a>
          <a href="#how" className="px-5 py-3 rounded-full border border-gray-200 text-sm hover:border-accent transition">how it works</a>
        </motion.div>
      </div>
    </section>
  );
}
