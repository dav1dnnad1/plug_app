"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ArrowLeft, Check, Upload } from "lucide-react";

export default function ProviderOnboardingPage() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  // Form data
  const [formData, setFormData] = useState({
    business_name: "",
    business_description: "",
    business_category: "",
    business_address: "",
    business_city: "",
    business_state: "",
    business_phone: "",
    business_email: "",
    business_hours: "",
    business_logo: null as File | null,
    business_cover: null as File | null,
    // Bank details
    bank_name: "",
    account_number: "",
    account_name: "",
  });

  const categories = [
    "Hair & Beauty",
    "Home Services",
    "Tech & Repairs",
    "Food & Catering",
    "Fitness & Wellness",
    "Transportation",
    "Photography",
    "Events & Entertainment",
    "Fashion & Styling",
    "Cleaning Services",
    "Other"
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
    if (e.target.files && e.target.files[0]) {
      setFormData({ ...formData, [field]: e.target.files[0] });
    }
  };

  const uploadImage = async (file: File, path: string) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const filePath = `${path}/${fileName}`;

    const { error: uploadError, data } = await supabase.storage
      .from('business-images')
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from('business-images')
      .getPublicUrl(filePath);

    return publicUrl;
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Upload images
      let logoUrl = null;
      let coverUrl = null;

      if (formData.business_logo) {
        logoUrl = await uploadImage(formData.business_logo, 'logos');
      }

      if (formData.business_cover) {
        coverUrl = await uploadImage(formData.business_cover, 'covers');
      }

      // Create provider business profile
      const { error: profileError } = await supabase
        .from('provider_businesses')
        .insert({
          user_id: user.id,
          business_name: formData.business_name,
          business_description: formData.business_description,
          business_category: formData.business_category,
          business_address: formData.business_address,
          business_city: formData.business_city,
          business_state: formData.business_state,
          business_phone: formData.business_phone,
          business_email: formData.business_email,
          business_hours: formData.business_hours,
          business_logo: logoUrl,
          business_cover: coverUrl,
          bank_name: formData.bank_name,
          account_number: formData.account_number,
          account_name: formData.account_name,
          is_active: true,
          created_at: new Date().toISOString(),
        });

      if (profileError) throw profileError;

      // Update user profile
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          provider_title: formData.business_name,
          is_verified: false, // Pending verification
        })
        .eq('id', user.id);

      if (updateError) throw updateError;

      // Redirect to dashboard
      router.push('/dashboard');
    } catch (error) {
      console.error("Error setting up business:", error);
      alert("Failed to set up business. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const nextStep = () => {
    if (step < 4) setStep(step + 1);
  };

  const prevStep = () => {
    if (step > 1) setStep(step - 1);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pt-24 pb-12">
      <div className="max-w-3xl mx-auto px-4">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`w-1/4 h-2 rounded-full mx-1 transition ${
                  s <= step ? "bg-accent" : "bg-gray-200"
                }`}
              />
            ))}
          </div>
          <p className="text-center text-sm text-gray-600 lowercase">
            step {step} of 4
          </p>
        </div>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl font-bold lowercase mb-2">
            become a <span className="text-accent">plug</span>
          </h1>
          <p className="text-gray-600 lowercase">
            register your business and start earning
          </p>
        </motion.div>

        {/* Form Steps */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-2xl shadow-lg p-8"
          >
            {/* Step 1: Business Info */}
            {step === 1 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold lowercase mb-6">business information</h2>

                <div>
                  <label className="block text-sm font-medium mb-2 lowercase">business name *</label>
                  <input
                    type="text"
                    name="business_name"
                    value={formData.business_name}
                    onChange={handleInputChange}
                    placeholder="e.g., King's Barber Shop"
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 lowercase">business category *</label>
                  <select
                    name="business_category"
                    value={formData.business_category}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
                    required
                  >
                    <option value="">Select category</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 lowercase">business description *</label>
                  <textarea
                    name="business_description"
                    value={formData.business_description}
                    onChange={handleInputChange}
                    placeholder="Tell customers about your business..."
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 lowercase">business hours</label>
                  <input
                    type="text"
                    name="business_hours"
                    value={formData.business_hours}
                    onChange={handleInputChange}
                    placeholder="e.g., Mon-Fri 9AM-6PM, Sat 10AM-4PM"
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
                  />
                </div>
              </div>
            )}

            {/* Step 2: Location & Contact */}
            {step === 2 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold lowercase mb-6">location & contact</h2>

                <div>
                  <label className="block text-sm font-medium mb-2 lowercase">business address *</label>
                  <input
                    type="text"
                    name="business_address"
                    value={formData.business_address}
                    onChange={handleInputChange}
                    placeholder="Street address"
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2 lowercase">city *</label>
                    <input
                      type="text"
                      name="business_city"
                      value={formData.business_city}
                      onChange={handleInputChange}
                      placeholder="City"
                      className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2 lowercase">state *</label>
                    <input
                      type="text"
                      name="business_state"
                      value={formData.business_state}
                      onChange={handleInputChange}
                      placeholder="State"
                      className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 lowercase">business phone *</label>
                  <input
                    type="tel"
                    name="business_phone"
                    value={formData.business_phone}
                    onChange={handleInputChange}
                    placeholder="+234 xxx xxx xxxx"
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 lowercase">business email *</label>
                  <input
                    type="email"
                    name="business_email"
                    value={formData.business_email}
                    onChange={handleInputChange}
                    placeholder="business@example.com"
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
                    required
                  />
                </div>
              </div>
            )}

            {/* Step 3: Branding */}
            {step === 3 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold lowercase mb-6">business branding</h2>

                <div>
                  <label className="block text-sm font-medium mb-2 lowercase">business logo</label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-accent transition">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileChange(e, 'business_logo')}
                      className="hidden"
                      id="logo-upload"
                    />
                    <label htmlFor="logo-upload" className="cursor-pointer">
                      <Upload className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                      <p className="text-gray-600 lowercase">click to upload logo</p>
                      {formData.business_logo && (
                        <p className="text-accent text-sm mt-2">{formData.business_logo.name}</p>
                      )}
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 lowercase">cover image</label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-accent transition">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileChange(e, 'business_cover')}
                      className="hidden"
                      id="cover-upload"
                    />
                    <label htmlFor="cover-upload" className="cursor-pointer">
                      <Upload className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                      <p className="text-gray-600 lowercase">click to upload cover image</p>
                      {formData.business_cover && (
                        <p className="text-accent text-sm mt-2">{formData.business_cover.name}</p>
                      )}
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Bank Details */}
            {step === 4 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold lowercase mb-6">payment information</h2>
                <p className="text-gray-600 text-sm mb-6 lowercase">
                  add your bank details to receive payments
                </p>

                <div>
                  <label className="block text-sm font-medium mb-2 lowercase">bank name *</label>
                  <input
                    type="text"
                    name="bank_name"
                    value={formData.bank_name}
                    onChange={handleInputChange}
                    placeholder="e.g., First Bank, GTBank, Access Bank"
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 lowercase">account number *</label>
                  <input
                    type="text"
                    name="account_number"
                    value={formData.account_number}
                    onChange={handleInputChange}
                    placeholder="10-digit account number"
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 lowercase">account name *</label>
                  <input
                    type="text"
                    name="account_name"
                    value={formData.account_name}
                    onChange={handleInputChange}
                    placeholder="Name on account"
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
                    required
                  />
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <p className="text-sm text-yellow-800 lowercase">
                    💡 your payment details are secure and will only be used for transferring your earnings
                  </p>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between mt-8 pt-6 border-t">
              {step > 1 ? (
                <button
                  onClick={prevStep}
                  className="px-6 py-3 border border-gray-200 rounded-lg hover:border-accent transition flex items-center gap-2 lowercase"
                >
                  <ArrowLeft size={20} />
                  back
                </button>
              ) : (
                <div />
              )}

              {step < 4 ? (
                <button
                  onClick={nextStep}
                  className="px-6 py-3 bg-accent text-white rounded-lg hover:bg-accent/90 transition flex items-center gap-2 lowercase"
                >
                  next
                  <ArrowRight size={20} />
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="px-6 py-3 bg-accent text-white rounded-lg hover:bg-accent/90 transition flex items-center gap-2 disabled:opacity-50 lowercase"
                >
                  {loading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      setting up...
                    </>
                  ) : (
                    <>
                      <Check size={20} />
                      complete setup
                    </>
                  )}
                </button>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}