"use client";
import { motion } from "framer-motion";

const steps = [
  { title: "find a service", desc: "Browse verified providers near you." },
  { title: "connect & chat", desc: "Message, negotiate and confirm." },
  { title: "book & pay", desc: "Secure payments with confirmations." },
];

export default function HowItWorks() {
  return (
    <section id="how" className="section">
      <div className="max-w-6xl mx-auto px-6 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <h2 className="text-3xl font-semibold mb-6 lowercase">how <span className="text-accent">plug</span> works</h2>
          <div className="space-y-6">
            {steps.map((s, i) => (
              <motion.div key={i} initial={{ opacity:0, y:10 }} whileInView={{ opacity:1, y:0 }} transition={{ delay: i * 0.08 }} className="p-4 rounded-lg border border-gray-100">
                <h3 className="font-semibold mb-1">{s.title}</h3>
                <p className="text-gray-600 text-sm">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden border border-gray-100">
          <img src="/images/howitworks.jpg" alt="How it works" className="w-full h-full object-cover" />
        </div>
      </div>
    </section>
  );
}
