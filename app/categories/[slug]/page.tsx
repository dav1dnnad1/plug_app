'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { MapPin, Star, ArrowLeft, DollarSign, Clock } from 'lucide-react';
import Image from 'next/image';

interface Provider {
  id: string;
  title: string;
  description?: string;
  location?: string;
  rate?: number;
  gallery?: string[];
  created_at: string;
  profiles: {
    id: string;
    username: string;
    avatar_url?: string;
    average_plugz_rating?: number;
    total_bookings?: number;
    response_time?: number;
  };
}

interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

export default function CategoryPage() {
  const params = useParams() as { slug: string };
  const slug = params.slug;
  const [category, setCategory] = useState<Category | null>(null);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    loadCategoryAndProviders();
  }, [slug]);

  const loadCategoryAndProviders = async () => {
    try {
      // Load category
      const { data: categoryData, error: categoryError } = await supabase
        .from('categories')
        .select('*')
        .eq('slug', slug)
        .single();

      if (categoryError) {
        // Try to find by name if slug doesn't work
        const formattedName = slug.replace(/-/g, ' ');
        const { data: categoryByName } = await supabase
          .from('categories')
          .select('*')
          .ilike('name', formattedName)
          .single();
        
        if (categoryByName) {
          setCategory(categoryByName);
        } else {
          throw categoryError;
        }
      } else {
        setCategory(categoryData);
      }

      // Load providers in this category
      const categoryId = categoryData?.id;
      if (categoryId) {
        const { data: providersData, error: providersError } = await supabase
          .from('providers')
          .select(`
            *,
            profiles!inner (
              id,
              username,
              avatar_url,
              average_plugz_rating,
              total_bookings,
              response_time
            )
          `)
          .eq('category_id', categoryId)
          .order('created_at', { ascending: false });

        if (!providersError && providersData) {
          setProviders(providersData);
        }
      }
    } catch (error) {
      console.error('Error loading category:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-20">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 lowercase">loading providers...</p>
        </div>
      </div>
    );
  }

  if (!category) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-20">
        <div className="text-center max-w-md glass-card p-10">
          <h2 className="text-2xl font-bold text-gray-900 mb-4 hero-title lowercase">
            category not found
          </h2>
          <p className="text-gray-600 mb-6 lowercase">
            this category doesn't exist or has been removed
          </p>
          <Link href="/categories" className="btn-accent">
            view all categories
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-16">
      <div className="max-w-6xl mx-auto px-6">
        {/* Back Button */}
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="mb-6"
        >
          <Link
            href="/categories"
            className="inline-flex items-center text-gray-600 hover:text-accent transition lowercase text-sm"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            back to categories
          </Link>
        </motion.div>

        {/* Category Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12"
        >
          <h1 className="hero-title text-5xl md:text-7xl mb-4 lowercase">
            {category.name}<span className="text-accent">.</span>
          </h1>
          {category.description && (
            <p className="text-lg text-gray-600 max-w-2xl lowercase">
              {category.description}
            </p>
          )}
          <p className="text-sm text-gray-500 mt-2 lowercase">
            {providers.length} provider{providers.length !== 1 ? 's' : ''} available
          </p>
        </motion.div>

        {/* Providers Grid */}
        {providers.length === 0 ? (
          <div className="text-center py-16">
            <div className="glass-card p-10 max-w-md mx-auto">
              <p className="text-gray-600 text-lg mb-4 lowercase">
                no providers in this category yet
              </p>
              <Link href="/explore" className="btn-accent">
                explore other categories
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {providers.map((provider, index) => (
              <motion.div
                key={provider.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Link href={`/plug/${provider.id}`} className="block group">
                  <div className="glass-card overflow-hidden h-full">
                    {/* Image */}
                    <div className="relative aspect-video bg-gray-100">
                      {provider.gallery && provider.gallery.length > 0 ? (
                        <Image
                          src={provider.gallery[0]}
                          alt={provider.title}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-accent/10">
                          <span className="text-4xl text-accent font-bold">
                            {provider.title[0]}
                          </span>
                        </div>
                      )}
                      
                      {/* Rating Badge */}
                      {provider.profiles.average_plugz_rating && (
                        <div className="absolute top-3 right-3 flex items-center gap-1 bg-yellow-400 text-black px-2 py-1 rounded-full">
                          <Star className="w-3 h-3 fill-current" />
                          <span className="text-xs font-bold">
                            {provider.profiles.average_plugz_rating.toFixed(1)}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="p-5">
                      {/* Provider Info */}
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center text-white text-xs font-bold">
                          {provider.profiles.username[0].toUpperCase()}
                        </div>
                        <span className="text-sm text-gray-600 lowercase">
                          @{provider.profiles.username}
                        </span>
                      </div>

                      {/* Title */}
                      <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-accent transition lowercase">
                        {provider.title}
                      </h3>

                      {/* Description */}
                      {provider.description && (
                        <p className="text-sm text-gray-600 mb-3 line-clamp-2 lowercase">
                          {provider.description}
                        </p>
                      )}

                      {/* Meta Info */}
                      <div className="space-y-2 mb-4">
                        {provider.location && (
                          <div className="flex items-center gap-1 text-xs text-gray-500">
                            <MapPin className="w-3 h-3" />
                            <span className="lowercase">{provider.location}</span>
                          </div>
                        )}
                        {provider.profiles.total_bookings && (
                          <div className="flex items-center gap-1 text-xs text-gray-500">
                            <Clock className="w-3 h-3" />
                            <span>{provider.profiles.total_bookings} bookings completed</span>
                          </div>
                        )}
                      </div>

                      {/* Price */}
                      {provider.rate && (
                        <div className="pt-3 border-t border-gray-100">
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-gray-500 lowercase">starting from</span>
                            <span className="text-lg font-bold text-accent">
                              ₦{provider.rate.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      )}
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