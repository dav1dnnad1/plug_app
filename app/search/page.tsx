"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  Search,
  MapPin,
  Star,
  DollarSign,
  SlidersHorizontal,
  TrendingUp,
  Clock,
  Award,
  X,
} from "lucide-react";
import Link from "next/link";

interface Service {
  id: string;
  title: string;
  description: string;
  price: number;
  location: string;
  category: string;
  images: string[];
  duration: number;
  provider: {
    id: string;
    full_name: string;
    username: string;
    avatar_url: string;
    provider_title: string;
    average_plugz_rating: number;
    total_ratings: number;
    total_bookings: number;
    response_time: number;
    is_verified: boolean;
  };
}

export default function SearchPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [filteredServices, setFilteredServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState("relevance");
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const supabase = createClient();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    loadData();
    
    const query = searchParams?.get("q");
    const category = searchParams?.get("category");
    
    if (query) setSearchQuery(query);
    if (category) setSelectedCategory(category);
  }, []);

  useEffect(() => {
    applyFilters();
  }, [
    searchQuery,
    selectedCategory,
    locationFilter,
    minPrice,
    maxPrice,
    minRating,
    sortBy,
    verifiedOnly,
    services,
  ]);

  const loadData = async () => {
    try {
      // Load services with provider info
      const { data, error } = await supabase
        .from("services")
        .select(`
          id,
          title,
          description,
          price,
          location,
          category,
          images,
          duration,
          provider:profiles!user_id (
            id,
            full_name,
            username,
            avatar_url,
            provider_title,
            average_plugz_rating,
            total_ratings,
            total_bookings,
            response_time,
            is_verified
          )
        `)
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Transform data
      const transformedServices = (data || []).map((service: any) => ({
        ...service,
        provider: Array.isArray(service.provider) ? service.provider[0] : service.provider
      }));

      setServices(transformedServices);
      setFilteredServices(transformedServices);
    } catch (error) {
      console.error("Error loading services:", error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...services];

    // Search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        s =>
          s.title.toLowerCase().includes(query) ||
          s.description.toLowerCase().includes(query) ||
          s.category.toLowerCase().includes(query) ||
          s.provider?.full_name.toLowerCase().includes(query) ||
          s.provider?.provider_title?.toLowerCase().includes(query)
      );
    }

    // Category filter
    if (selectedCategory) {
      filtered = filtered.filter(s => s.category === selectedCategory);
    }

    // Location filter
    if (locationFilter) {
      filtered = filtered.filter(s =>
        s.location?.toLowerCase().includes(locationFilter.toLowerCase())
      );
    }

    // Price range
    if (minPrice || maxPrice) {
      const min = minPrice ? parseFloat(minPrice) : 0;
      const max = maxPrice ? parseFloat(maxPrice) : Infinity;
      filtered = filtered.filter(s => s.price >= min && s.price <= max);
    }

    // Rating filter
    if (minRating > 0) {
      filtered = filtered.filter(s => 
        (s.provider?.average_plugz_rating || 0) >= minRating
      );
    }

    // Verified filter
    if (verifiedOnly) {
      filtered = filtered.filter(s => s.provider?.is_verified);
    }

    // Sort
    switch (sortBy) {
      case "rating":
        filtered.sort((a, b) => 
          (b.provider?.average_plugz_rating || 0) - (a.provider?.average_plugz_rating || 0)
        );
        break;
      case "price_low":
        filtered.sort((a, b) => a.price - b.price);
        break;
      case "price_high":
        filtered.sort((a, b) => b.price - a.price);
        break;
      case "popular":
        filtered.sort((a, b) => 
          (b.provider?.total_bookings || 0) - (a.provider?.total_bookings || 0)
        );
        break;
      case "response":
        filtered.sort((a, b) => 
          (a.provider?.response_time || 999) - (b.provider?.response_time || 999)
        );
        break;
      default: // relevance
        break;
    }

    setFilteredServices(filtered);
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("");
    setLocationFilter("");
    setMinPrice("");
    setMaxPrice("");
    setMinRating(0);
    setSortBy("relevance");
    setVerifiedOnly(false);
  };

  const activeFiltersCount =
    (selectedCategory ? 1 : 0) +
    (locationFilter ? 1 : 0) +
    (minPrice || maxPrice ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (verifiedOnly ? 1 : 0);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-24">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 lowercase">searching...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold lowercase mb-2">search services</h1>
          <p className="text-gray-600">
            {filteredServices.length} service{filteredServices.length !== 1 ? "s" : ""} found
          </p>
        </div>

        {/* Search Bar */}
        <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex gap-4 flex-wrap">
            <div className="flex-1 min-w-[300px] relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="search services, providers, or skills..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-4 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent lowercase"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-6 py-4 border border-gray-200 rounded-xl hover:border-accent transition relative"
            >
              <SlidersHorizontal className="w-5 h-5" />
              <span className="font-medium">filters</span>
              {activeFiltersCount > 0 && (
                <span className="absolute -top-2 -right-2 w-6 h-6 bg-accent text-white rounded-full text-xs flex items-center justify-center font-bold">
                  {activeFiltersCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-lg p-6 mb-6"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold lowercase">filters</h3>
              <button
                onClick={clearFilters}
                className="text-sm text-accent hover:underline flex items-center gap-1"
              >
                <X className="w-4 h-4" />
                clear all
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Category */}
              <div>
                <label className="block text-sm font-medium mb-2 lowercase">category</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full p-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  <option value="">all categories</option>
                  <option value="photography">photography</option>
                  <option value="barber">barber</option>
                  <option value="braiding">braiding</option>
                  <option value="makeup">makeup</option>
                  <option value="tutoring">tutoring</option>
                  <option value="plumbing">plumbing</option>
                  <option value="electrical">electrical</option>
                  <option value="cleaning">cleaning</option>
                  <option value="fitness">fitness</option>
                  <option value="catering">catering</option>
                </select>
              </div>

              {/* Location */}
              <div>
                <label className="block text-sm font-medium mb-2 lowercase">location</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="e.g., Lagos, Yaba"
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
              </div>

              {/* Price Range */}
              <div>
                <label className="block text-sm font-medium mb-2 lowercase">price range</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="min"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="w-full p-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                  <input
                    type="number"
                    placeholder="max"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="w-full p-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
              </div>

              {/* Rating */}
              <div>
                <label className="block text-sm font-medium mb-2 lowercase">minimum rating</label>
                <div className="flex gap-2">
                  {[0, 7, 8, 9].map((rating) => (
                    <button
                      key={rating}
                      onClick={() => setMinRating(rating)}
                      className={`flex-1 py-3 rounded-lg border transition ${
                        minRating === rating
                          ? "bg-accent text-white border-accent"
                          : "border-gray-200 hover:border-accent"
                      }`}
                    >
                      {rating === 0 ? "any" : `${rating}+`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sort By */}
              <div>
                <label className="block text-sm font-medium mb-2 lowercase">sort by</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full p-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  <option value="relevance">relevance</option>
                  <option value="rating">highest rated</option>
                  <option value="popular">most popular</option>
                  <option value="price_low">price: low to high</option>
                  <option value="price_high">price: high to low</option>
                  <option value="response">fastest response</option>
                </select>
              </div>

              {/* Verified Only */}
              <div className="flex flex-col gap-3 justify-end">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={verifiedOnly}
                    onChange={(e) => setVerifiedOnly(e.target.checked)}
                    className="w-5 h-5 rounded border-gray-300 text-accent focus:ring-accent"
                  />
                  <span className="text-sm font-medium">verified providers only</span>
                </label>
              </div>
            </div>
          </motion.div>
        )}

        {/* Results */}
        {filteredServices.length === 0 ? (
          <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-lg p-12 text-center">
            <Search className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <h3 className="text-xl font-bold mb-2 lowercase">no results found</h3>
            <p className="text-gray-600 mb-4">try adjusting your filters or search terms</p>
            <button
              onClick={clearFilters}
              className="px-6 py-3 bg-accent text-white rounded-lg hover:opacity-90 transition"
            >
              clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServices.map((service, index) => (
              <motion.div
                key={service.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Link
                  href={`/services/${service.id}`}
                  className="block bg-white/70 backdrop-blur-lg rounded-2xl shadow hover:shadow-xl transition overflow-hidden"
                >
                  {/* Service Image */}
                  <div className="aspect-video bg-gradient-to-br from-accent/10 to-purple-100 relative">
                    {service.images && service.images.length > 0 ? (
                      <img
                        src={service.images[0]}
                        alt={service.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl">
                        📸
                      </div>
                    )}
                  </div>

                  <div className="p-5">
                    {/* Category Badge */}
                    <div className="inline-block px-3 py-1 bg-accent/10 text-accent text-xs font-medium rounded-full mb-3 lowercase">
                      {service.category}
                    </div>

                    {/* Title */}
                    <h3 className="text-lg font-bold mb-2 lowercase truncate">
                      {service.title}
                    </h3>

                    {/* Description */}
                    <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                      {service.description}
                    </p>

                    {/* Provider Info */}
                    <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-200">
                      <img
                        src={service.provider?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${service.provider?.username}`}
                        alt={service.provider?.full_name}
                        className="w-8 h-8 rounded-full"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate lowercase">
                          {service.provider?.full_name}
                        </p>
                        <div className="flex items-center gap-1 text-xs text-gray-600">
                          <Star className="w-3 h-3 text-yellow-500 fill-current" />
                          <span>{service.provider?.average_plugz_rating?.toFixed(1) || "New"}</span>
                          {service.provider?.total_ratings > 0 && (
                            <span className="text-gray-400">({service.provider.total_ratings})</span>
                          )}
                        </div>
                      </div>
                      {service.provider?.is_verified && (
                        <Award className="w-4 h-4 text-accent flex-shrink-0" />
                      )}
                    </div>

                    {/* Price & Location */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-sm text-gray-600">
                        <MapPin className="w-4 h-4" />
                        <span className="lowercase truncate">{service.location || "Lagos"}</span>
                      </div>
                      <div className="text-xl font-bold text-accent">
                        ₦{service.price.toLocaleString()}
                      </div>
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