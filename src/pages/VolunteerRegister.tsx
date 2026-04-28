import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { doc, setDoc, serverTimestamp, getDoc } from "firebase/firestore";
import { db, auth, getUserProfile, UserProfile, signInWithGoogle } from "@/src/lib/firebase";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { toast } from "react-hot-toast";
import { motion } from "motion/react";
import { UserPlus, MapPin, Briefcase, Calendar, Info, LogIn, HeartPulse, Sparkles, Globe, Zap } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { handleFirestoreError, OperationType } from "@/src/lib/firestoreUtils";

const SKILLS_OPTIONS = [
  "First Aid", "Teaching", "Logistics", "Tech Support",
  "Cooking", "Driving", "Medical", "Construction", "Counseling", "Search & Rescue", "Water Purification"
];

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const LANGUAGES = ["English", "Spanish", "French", "Hindi", "Mandarin", "Arabic"];
const EXPERIENCE_LEVELS = ["Beginner", "Intermediate", "Experienced"];
const STATUS_OPTIONS = ["Available Now", "Available Later", "Unavailable"];

export default function VolunteerRegister() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    bio: "",
    transportAvailable: false,
    currentStatus: "Available Now",
    experienceLevel: "Beginner",
    emergencyContact: "",
  });
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [availability, setAvailability] = useState<string[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const userProfile = await getUserProfile(u.uid);
        if (userProfile?.role !== "volunteer") {
          toast.error("Access Restricted. Responder credentials required.");
          navigate("/login");
          return;
        }
        setProfile(userProfile);

        // Check if volunteer profile already exists
        const volDoc = await getDoc(doc(db, "volunteers", u.uid));
        if (volDoc.exists()) {
          const data = volDoc.data();
          setFormData({
            name: data.name || u.displayName || "",
            email: data.email || u.email || "",
            phone: data.phone || "",
            location: data.location || "",
            bio: data.bio || "",
            transportAvailable: data.transportAvailable || false,
            currentStatus: data.currentStatus || "Available Now",
            experienceLevel: data.experienceLevel || "Beginner",
            emergencyContact: data.emergencyContact || "",
          });
          setSelectedSkills(data.skills || []);
          setSelectedLanguages(data.languages || []);
          setAvailability(data.availability || []);
        } else {
          setFormData(prev => ({
            ...prev,
            name: u.displayName || "",
            email: u.email || "",
          }));
        }
      }
      setInitialLoading(false);
    });
    return () => unsubscribe();
  }, [navigate]);

  const toggleItem = (item: string, list: string[], setter: (v: string[]) => void) => {
    setter(list.includes(item) ? list.filter(i => i !== item) : [...list, item]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) {
      toast.error("Please sign in first.");
      return;
    }
    if (!formData.name || !formData.email || selectedSkills.length === 0 || availability.length === 0) {
      toast.error("Please fill in all required fields.");
      return;
    }

    setLoading(true);
    const path = `volunteers/${user.uid}`;
    try {
      const volunteerData = {
        ...formData,
        uid: user.uid,
        userId: user.uid, // Ensure both uid and userId are present
        skills: selectedSkills,
        languages: selectedLanguages,
        availability: availability,
        status: "Available",
        currentStatus: "Available Now",
        isActive: true,
        responderActive: true,
        availabilityStatus: "available",
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp(), // setDoc will overwrite if it exists, use merge: true to preserve initial createdAt if desired, but user asked for these specifically
      };

      console.log("Activating responder profile for UID:", user.uid);
      console.log("Volunteer Data:", volunteerData);

      await setDoc(doc(db, "volunteers", user.uid), volunteerData, { merge: true });
      toast.success("Responder profile activated successfully");
      navigate("/volunteer/dashboard");
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-brand-blue/30 border-t-brand-blue rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bento-card text-center max-w-sm">
           <div className="w-16 h-16 rounded-2xl bg-brand-blue/10 flex items-center justify-center mx-auto mb-6 text-brand-blue">
              <UserPlus size={32} />
           </div>
           <h2 className="text-2xl font-bold mb-4 font-display">Sign In Required</h2>
           <p className="text-slate-400 mb-8">Please sign in with Google to create your responder profile and enable AI matching.</p>
           <button
             onClick={() => signInWithGoogle()}
             className="w-full py-4 bg-brand-blue text-white rounded-2xl font-bold flex items-center justify-center gap-3 hover:shadow-lg transition-all"
           >
              <LogIn size={20} /> Sign In with Google
           </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <motion.div
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           className="bento-card p-0 overflow-hidden"
        >
          <div className="bento-gradient p-8 relative">
            <div className="absolute top-0 right-0 p-8 opacity-10">
               <UserPlus size={84} />
            </div>
            <h1 className="text-4xl font-display font-extrabold mb-2">Become a Crisis Responder</h1>
            <p className="text-slate-400">Join the node network and help disaster relief teams find your skills instantly.</p>
          </div>

          <form onSubmit={handleSubmit} className="p-8 space-y-10">
            {/* Persona and Status */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 p-6 rounded-3xl bg-slate-800/20 border border-white/5">
               <div className="space-y-4">
                <label className="text-sm font-bold flex items-center gap-2">
                  <HeartPulse size={16} className="text-brand-red" /> Current Status
                </label>
                <div className="flex gap-2">
                  {STATUS_OPTIONS.map(status => (
                    <button
                      key={status} type="button"
                      onClick={() => setFormData({ ...formData, currentStatus: status })}
                      className={cn(
                        "flex-1 py-3 rounded-xl text-xs font-bold border transition-all",
                        formData.currentStatus === status
                          ? "bg-brand-safety border-brand-safety text-slate-900"
                          : "bg-white/5 border-white/10 text-slate-400 hover:border-white/20"
                      )}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-4">
                <label className="text-sm font-bold flex items-center gap-2">
                  <Briefcase size={16} className="text-brand-blue" /> Exp. Level
                </label>
                <div className="flex gap-2">
                  {EXPERIENCE_LEVELS.map(level => (
                    <button
                      key={level} type="button"
                      onClick={() => setFormData({ ...formData, experienceLevel: level })}
                      className={cn(
                        "flex-1 py-3 rounded-xl text-xs font-bold border transition-all",
                        formData.experienceLevel === level
                          ? "bg-brand-blue border-brand-blue text-white"
                          : "bg-white/5 border-white/10 text-slate-400 hover:border-white/20"
                      )}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <label className="text-sm font-bold">Full Identity Name</label>
                <input
                  type="text"
                  placeholder="John Doe"
                  className="w-full px-4 py-3 rounded-xl border border-white/10 bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/50 transition-all text-sm"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-4">
                <label className="text-sm font-bold">Secure Email</label>
                <input
                  type="email"
                  placeholder="john@example.com"
                  className="w-full px-4 py-3 rounded-xl border border-white/10 bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/50 transition-all text-sm"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-4">
                <label className="text-sm font-bold">Emergency Phone</label>
                <input
                  type="text"
                  placeholder="+1 234 567 890"
                  className="w-full px-4 py-3 rounded-xl border border-white/10 bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/50 transition-all text-sm"
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-4">
                <label className="text-sm font-bold">Operation Location</label>
                <input
                  type="text"
                  placeholder="City, Province"
                  className="w-full px-4 py-3 rounded-xl border border-white/10 bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/50 transition-all text-sm"
                  value={formData.location}
                  onChange={e => setFormData({ ...formData, location: e.target.value })}
                  required
                />
              </div>
            </div>

            {/* Skills & Skills */}
            <div className="space-y-6">
              <div className="space-y-4">
                <label className="text-sm font-bold flex items-center gap-2">
                  <Sparkles size={16} className="text-brand-blue" /> Core Response Skills
                </label>
                <div className="flex flex-wrap gap-2">
                  {SKILLS_OPTIONS.map(skill => (
                    <button
                      key={skill} type="button"
                      onClick={() => toggleItem(skill, selectedSkills, setSelectedSkills)}
                      className={cn(
                        "px-4 py-2 rounded-xl text-xs font-bold border transition-all",
                        selectedSkills.includes(skill)
                          ? "bg-brand-blue border-brand-blue text-white shadow-lg shadow-brand-blue/20"
                          : "bg-white/5 border-white/10 text-slate-400 hover:border-white/20"
                      )}
                    >
                      {skill}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <label className="text-sm font-bold flex items-center gap-2">
                  <Globe size={16} className="text-brand-green" /> Languages Spoken
                </label>
                <div className="flex flex-wrap gap-2">
                  {LANGUAGES.map(lang => (
                    <button
                      key={lang} type="button"
                      onClick={() => toggleItem(lang, selectedLanguages, setSelectedLanguages)}
                      className={cn(
                        "px-4 py-2 rounded-xl text-xs font-bold border transition-all",
                        selectedLanguages.includes(lang)
                          ? "bg-brand-green border-brand-green text-white shadow-lg shadow-brand-green/20"
                          : "bg-white/5 border-white/10 text-slate-400 hover:border-white/20"
                      )}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Availability */}
            <div className="space-y-4">
              <label className="text-sm font-bold flex items-center gap-2">
                <Calendar size={16} className="text-brand-blue" /> Weekly Availability
              </label>
              <div className="flex flex-wrap gap-2">
                {DAYS.map(day => (
                  <button
                    key={day} type="button"
                    onClick={() => toggleItem(day, availability, setAvailability)}
                    className={cn(
                      "w-12 h-12 rounded-2xl flex items-center justify-center text-xs font-black border transition-all",
                      availability.includes(day)
                        ? "bg-brand-blue border-brand-blue text-white shadow-lg shadow-brand-blue/20"
                        : "bg-white/5 border-white/10 text-slate-500 hover:border-white/20"
                    )}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

             {/* Resources & Transport */}
             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
               <div className="space-y-4">
                  <label className="text-sm font-bold flex items-center gap-2">
                    <Zap size={16} className="text-brand-safety" /> Tactical Equipment
                  </label>
                  <label className="flex items-center gap-3 p-4 rounded-2xl bg-white/5 border border-white/10 cursor-pointer hover:border-white/20 transition-all">
                    <input
                      type="checkbox"
                      className="w-5 h-5 rounded border-white/20 bg-slate-800 text-brand-blue focus:ring-brand-blue"
                      checked={formData.transportAvailable}
                      onChange={e => setFormData({ ...formData, transportAvailable: e.target.checked })}
                    />
                    <span className="text-sm text-slate-300">Vehicle / Transport Available</span>
                  </label>
               </div>
               <div className="space-y-4">
                  <label className="text-sm font-bold">Emergency Contact / ICE</label>
                  <input
                    type="text"
                    placeholder="Name & Relationship"
                    className="w-full px-4 py-3 rounded-xl border border-white/10 bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/50 transition-all text-sm"
                    value={formData.emergencyContact}
                    onChange={e => setFormData({ ...formData, emergencyContact: e.target.value })}
                  />
               </div>
             </div>

            <button
              disabled={loading}
              type="submit"
              className={cn(
                "w-full py-5 rounded-2xl text-white font-black text-xl tracking-wide transition-all shadow-2xl flex items-center justify-center gap-3",
                loading ? "bg-slate-700 cursor-not-allowed" : "bg-brand-blue hover:translate-y-[-2px] active:translate-y-0"
              )}
            >
              {loading ? (
                <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin" />
              ) : <UserPlus size={24} />}
              {loading ? "PROCESSING BIOSCAN..." : "ACTIVATE RESPONDER PROFILE"}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
