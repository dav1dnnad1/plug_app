"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import Preloader from "@/components/Preloader";
import Hero from "@/sections/Hero";
import Explore from "@/sections/Explore";
import Categories from "@/sections/Categories";
import HowItWorks from "@/sections/HowItWorks";
import Footer from "@/components/Footer";

export default function Page() {
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 1400);
    return () => clearTimeout(t);
  }, []);

  return (
    <>
      <AnimatePresence mode="wait">
        {loading ? (
          <Preloader key="preloader" />
        ) : (
          <motion.div
            key="main"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Hero />
            <Explore />
            <Categories />
            <HowItWorks />
            <Footer />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}