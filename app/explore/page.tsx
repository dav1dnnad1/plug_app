"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { 
  Search, Filter, SlidersHorizontal, MapPin, Star, 
  TrendingUp, Loader2, ChevronDown, X, Navigation
} from "lucide-react";
import Link from "next/link";

interface Business {
  id: string;
  user_id: string;
  business_name: string;
  business_category: string;
  business_city: string;
  business_logo: string;
  business_cover: string;
  average_rating: number;
  total_reviews: number;
  total_bookings: number;
  profiles: {
    username: string;
  };
  services?: {
    id: string;
    title: string;
    price: number;
    images: string[];
  }[];
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

export default function ExplorePage() {
  const supabase = createClient();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Filter states
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const [selectedCity, setSelectedCity] = useState(searchParams.get('city') || 'all');
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState<'relevance' | 'rating' | 'bookings' | 'newest'>('relevance');
  const [radius, setRadius] = useState<5 | 10 | 25 | 50>(10);

  // Nigerian major cities
  const cities = [
    'Lagos', 'Abuja', 'Ibadan', 'Port Harcourt', 'Benin City',
    'Kano', 'Kaduna', 'Enugu', 'Jos', 'Ilorin'
  ];

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    loadBusinesses();
  }, [selectedCategory, selectedCity, minRating, sortBy, searchQuery]);

  const loadCategories = async () => {
    try {
      const { data, error } = await supabase
        .from("categories")
        .select("id, name, slug")
        .order("name");

      if (error) throw error;
      setCategories(data || []);
    } catch (error) {
      console.error("Categories load error:", error);
    }
  };

  const loadBusinesses = async () => {
    try {
      setLoading(true);

      // Build query
      let query = supabase
        .from("provider_businesses")
        .select(`
          *,
          profiles:user_id (username),
          services:user_id (
            id,
            title,
            price,
            images,
            is_active
          )
        `)
        .eq("is_active", true);

      // Apply filters
      if (selectedCategory !== 'all') {
        query = query.eq('business_category', selectedCategory);
      }

      if (selectedCity !== 'all') {
        query = query.eq('business_city', selectedCity);
      }

      if (minRating > 0) {
        query = query.gte('average_rating', minRating);
      }

      if (searchQuery) {
        query = query.ilike('business_name', `%${searchQuery}%`);
      }

      // Apply sorting
      switch (sortBy) {
        case 'rating':
          query = query.order('average_rating', { ascending: false });
          break;
        case 'bookings':
          query = query.order('total_bookings', { ascending: false });
          break;
        case 'newest':
          query = query.order('created_at', { ascending: false });
          break;
        default:
          query = query.order('total_bookings', { ascending: false });
      }

      const { data, error } = await query;

      if (error) throw error;

      // Filter businesses that have active services
      const businessesWithServices = (data || [])
        .map(business => ({
          ...business,
          services: (business.services || []).filter((s: any) => s.is_active)
        }))
        .filter(business => business.services.length > 0);

      setBusinesses(businessesWithServices);
    } catch (error) {
      console.error("Businesses load error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadBusinesses();
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedCity('all');
    setMinRating(0);
    setSortBy('relevance');
    setRadius(10);
  };

  return (
    <main className="min-h-screen pt-24 px-4 pb-12 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 text-center"
        >
          <h1 className="text-4xl md:text-5xl font-bold lowercase mb-3">
            explore services<span className="text-accent">.</span>
          </h1>
          <p className="text-gray-600 text-lg lowercase">
            discover trusted professionals near you
          </p>
        </motion.div>

        {/* Search Bar */}
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          onSubmit={handleSearch}
          className="max-w-3xl mx-auto mb-8"
        >
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="search for services or businesses..."
                className="w-full pl-12 pr-4 py-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-accent transition lowercase bg-white"
              />
            </div>
            <button
              type="submit"
              className="px-8 py-4 bg-accent text-white rounded-xl hover:bg-accent/90 transition font-semibold lowercase"
            >
              search
            </button>
          </div>
        </motion.form>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Filters Sidebar */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-1"
          >
            <div className="bg-white rounded-2xl shadow-lg p-6 sticky top-24">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-lg lowercase flex items-center gap-2">
                  <SlidersHorizontal size={20} />
                  filters
                </h3>
                <button
                  onClick={clearFilters}
                  className="text-xs text-accent hover:underline lowercase"
                >
                  clear all
                </button>
              </div>

              <div className="space-y-6">
                {/* Category Filter */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3 lowercase">
                    category
                  </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-accent transition lowercase bg-white"
                  >
                    <option value="all">all categories</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.name}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                {/* City Filter */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3 lowercase">
                    <MapPin size={14} className="inline mr-1" />
                    location
                  </label>
                  <select
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-accent transition lowercase bg-white"
                  >
                    <option value="all">all cities</option>
                    {cities.map(city => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                </div>

                {/* Distance Radius */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3 lowercase">
                    <Navigation size={14} className="inline mr-1" />
                    radius: {radius}km
                  </label>
                  <input
                    type="range"
                    min="5"
                    max="50"
                    step="5"
                    value={radius}
                    onChange={(e) => setRadius(Number(e.target.value) as any)}
                    className="w-full accent-accent"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>5km</span>
                    <span>50km</span>
                  </div>
                </div>

                {/* Rating Filter */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3 lowercase">
                    minimum rating
                  </label>
                  <div className="space-y-2">
                    {[0, 3, 4, 4.5].map(rating => (
                      <button
                        key={rating}
                        onClick={() => setMinRating(rating)}
                        className={`w-full px-4 py-2.5 rounded-lg border-2 transition text-left ${
                          minRating === rating
                            ? 'border-accent bg-accent/5 text-accent'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {rating > 0 && (
                            <>
                              <Star size={14} className="fill-yellow-400 text-yellow-400" />
                              <span className="font-semibold">{rating}+</span>
                            </>
                          )}
                          {rating === 0 && <span className="lowercase">all ratings</span>}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sort By */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3 lowercase">
                    sort by
                  </label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-accent transition lowercase bg-white"
                  >
                    <option value="relevance">relevance</option>
                    <option value="rating">highest rated</option>
                    <option value="bookings">most booked</option>
                    <option value="newest">newest</option>
                  </select>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Business Grid */}
          <div className="lg:col-span-3">
            {/* Results Header */}
            <div className="flex items-center justify-between mb-6">
              <p className="text-gray-600 lowercase">
                <span className="font-semibold text-gray-900">{businesses.length}</span> businesses found
              </p>
              
              {/* Mobile Filter Toggle */}
              <button
                onClick={() => setFiltersOpen(!filtersOpen)}
                className="lg:hidden px-4 py-2 border-2 border-gray-200 rounded-lg hover:border-accent transition flex items-center gap-2 lowercase"
              >
                <Filter size={18} />
                filters
              </button>
            </div>

            {loading ? (
              <div className="flex items-center justify-center min-h-[50vh]">
                <Loader2 size={40} className="animate-spin text-accent" />
              </div>
            ) : businesses.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-2xl shadow-lg p-16 text-center"
              >
                <TrendingUp size={64} className="text-gray-300 mx-auto mb-4" />
                <h3 className="text-2xl font-bold mb-2 lowercase">no businesses found</h3>
                <p className="text-gray-600 mb-6 lowercase">
                  try adjusting your filters or search query
                </p>
                <button
                  onClick={clearFilters}
                  className="px-6 py-3 bg-accent text-white rounded-xl hover:opacity-90 transition font-semibold lowercase"
                >
                  clear filters
                </button>
              </motion.div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {businesses.map((business, index) => (
                  <motion.div
                    key={business.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Link
                      href={`/business/${business.profiles.username}`}
                      className="block bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all overflow-hidden group"
                    >
                      {/* Cover Image */}
                      <div className="relative h-40 bg-gradient-to-br from-accent/20 to-purple-100">
                        {business.business_cover ? (
                          <img
                            src={business.business_cover}
                            alt={business.business_name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-6xl opacity-30">
                            🏪
                          </div>
                        )}
                        
                        {/* Logo Overlay */}
                        <div className="absolute bottom-0 left-4 transform translate-y-1/2">
                          {business.business_logo ? (
                            <img
                              src={business.business_logo}
                              alt={business.business_name}
                              className="w-16 h-16 rounded-xl border-4 border-white shadow-lg object-cover"
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-xl border-4 border-white shadow-lg bg-gradient-to-br from-accent to-purple-500 flex items-center justify-center text-white text-2xl font-bold">
                              {business.business_name[0]}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Business Info */}
                      <div className="p-4 pt-10">
                        <h3 className="font-bold text-lg lowercase mb-1 group-hover:text-accent transition">
                          {business.business_name}
                        </h3>
                        
                        <div className="flex items-center gap-2 mb-3">
                          <span className="text-xs px-2 py-1 bg-accent/10 text-accent rounded-full lowercase">
                            {business.business_category}
                          </span>
                          <span className="text-xs text-gray-500 flex items-center gap-1">
                            <MapPin size={12} />
                            {business.business_city}
                          </span>
                        </div>

                        {/* Stats */}
                        <div className="flex items-center gap-4 mb-4 text-sm">
                          <div className="flex items-center gap-1">
                            <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                            <span className="font-semibold">
                              {business.average_rating?.toFixed(1) || 'New'}
                            </span>
                            {business.total_reviews > 0 && (
                              <span className="text-gray-500">({business.total_reviews})</span>
                            )}
                          </div>
                          
                          {business.total_bookings > 0 && (
                            <div className="text-gray-600">
                              {business.total_bookings} bookings
                            </div>
                          )}
                        </div>

                        {/* Services Preview */}
                        <div className="pt-3 border-t border-gray-100">
                          <p className="text-xs text-gray-500 mb-2 lowercase">
                            {business.services?.length || 0} active services
                          </p>
                          {business.services && business.services.length > 0 && (
                            <p className="text-sm font-medium text-gray-700 truncate">
                              from ₦{Math.min(...business.services.map(s => s.price)).toLocaleString()}
                            </p>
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
      </div>
    </main>
  );
}