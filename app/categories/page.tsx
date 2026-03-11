'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Search } from 'lucide-react';

interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon_url?: string;
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const supabase = createClient();

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name');

      if (error) throw error;
      setCategories(data || []);
    } catch (error) {
      console.error('Error loading categories:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-20">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 lowercase">loading categories...</p>
        </div>
      </div>
    );
  }

  const filteredCategories = searchQuery
    ? categories.filter(cat =>
        cat.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : categories;

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-16">
      <div className="max-w-6xl mx-auto px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12"
        >
          <h1 className="hero-title text-5xl md:text-7xl mb-4 lowercase">
            all categories<span className="text-accent">.</span>
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl lowercase">
            browse services by category and find the perfect plug for your needs
          </p>
        </motion.div>

        {/* Search */}
        <div className="mb-12">
          <div className="glass-card p-2 flex items-center gap-2 max-w-2xl">
            <Search className="w-5 h-5 ml-3 text-gray-400" />
            <input
              type="text"
              placeholder="search categories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 bg-transparent border-none outline-none text-gray-900 placeholder-gray-400 px-3 py-3 lowercase"
            />
          </div>
        </div>

        {/* Categories Grid */}
        {filteredCategories.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-600 text-lg lowercase">no categories found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCategories.map((category, index) => (
              <motion.div
                key={category.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Link
                  href={`/categories/${category.slug || category.name.toLowerCase().replace(/\s+/g, '-')}`}
                  className="block group"
                >
                  <div className="glass-card p-6 h-full">
                    {/* Icon */}
                    <div className="w-16 h-16 bg-accent/10 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-accent group-hover:scale-110 transition-all duration-300">
                      {category.icon_url ? (
                        <img
                          src={category.icon_url}
                          alt={category.name}
                          className="w-8 h-8"
                        />
                      ) : (
                        <span className="text-2xl font-bold group-hover:text-white transition-colors">
                          {category.name[0]}
                        </span>
                      )}
                    </div>

                    {/* Content */}
                    <h3 className="text-2xl font-semibold text-gray-900 mb-2 group-hover:text-accent transition lowercase">
                      {category.name}
                    </h3>
                    {category.description && (
                      <p className="text-gray-600 text-sm mb-4 lowercase line-clamp-2">
                        {category.description}
                      </p>
                    )}

                    {/* Arrow */}
                    <div className="flex items-center text-sm text-gray-500 group-hover:text-accent transition lowercase">
                      view providers
                      <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}