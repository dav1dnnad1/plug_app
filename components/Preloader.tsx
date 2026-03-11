"use client";
import { motion } from "framer-motion";

export default function Preloader() {
  return (
    <motion.div initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 1.2, duration: 0.6 }} className="fixed inset-0 z-[9999] flex items-center justify-center bg-white">
      <div className="flex flex-col items-center gap-4">
        <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} transition={{ duration: 0.6 }} className="w-20 h-20 grid place-items-center rounded-full bg-white border border-gray-100 shadow">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#007bff">
            <path d="M7 7v6a5 5 0 0 0 10 0V7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M12 2v4" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </motion.div>
        <div className="text-sm text-gray-600">powering up…</div>
      </div>
    </motion.div>
  );
}
