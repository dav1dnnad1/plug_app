"use client";
import { motion } from "framer-motion";
import { Scissors, Wrench, Home, Truck, Smartphone, Zap } from "lucide-react";

const categories = [
  { icon: <Scissors size={20} />, name: "hair & beauty" },
  { icon: <Wrench size={20} />, name: "repairs" },
  { icon: <Home size={20} />, name: "home services" },
  { icon: <Truck size={20} />, name: "deliveries" },
  { icon: <Smartphone size={20} />, name: "tech" },
  { icon: <Zap size={20} />, name: "wellness" },
];

export default function CategoriesPage() {
  return (
    <main className="min-h-screen bg-white pt-24">
      <div className="max-w-6xl mx-auto px-6 section text-center">
        <h1 className="hero-title text-4xl mb-8 lowercase">categories</h1>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-10 justify-items-center">
          {categories.map((c, i) => (
            <motion.div key={i} initial={{ opacity:0, x: i % 2 === 0 ? -40 : 40 }} whileInView={{ opacity:1, x:0 }} transition={{ delay: i * 0.06 }} className="flex flex-col items-center gap-4">
              <div className="bubble bg-white border border-gray-100 p-4">
                <div className="text-accent">{c.icon}</div>
              </div>
              <div className="text-sm font-medium capitalize">{c.name}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </main>
  );
}
