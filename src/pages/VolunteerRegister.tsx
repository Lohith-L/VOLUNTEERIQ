import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db, auth, signInWithGoogle } from "@/src/lib/firebase";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { toast } from "react-hot-toast";
import { motion } from "motion/react";
import { UserPlus, MapPin, Briefcase, Calendar, Info, LogIn } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { handleFirestoreError, OperationType } from "@/src/lib/firestoreUtils";

const SKILLS_OPTIONS = [
  "First Aid", "Teaching", "Logistics", "Tech Support",
  "Cooking", "Driving", "Medical", "Construction", "Counseling"
];

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function VolunteerRegister() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    location: "",
    bio: "",
  });
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [availability, setAvailability] = useState<string[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) {
        setFormData(prev => ({
          ...prev,
          name: u.displayName || "",
          email: u.email || "",
        }));
      }
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithGoogle();
      toast.success("Signed in!");
    } catch (error) {
      toast.error("Sign in failed.");
    }
  };

  const toggleSkill = (skill: string) => {
    setSelectedSkills(prev =>
      prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill]
    );
  };

  const toggleAvailability = (day: string) => {
    setAvailability(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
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
      await setDoc(doc(db, "volunteers", user.uid), {
        name: formData.name,
        email: formData.email,
        location: formData.location,
        bio: formData.bio,
        skills: selectedSkills,
        availability: availability,
        createdAt: serverTimestamp(),
      });
      toast.success("Successfully registered as a volunteer!");
      navigate("/dashboard");
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-[2rem] shadow-xl border border-slate-100 text-center max-w-sm">
           <div className="w-16 h-16 rounded-2xl bg-brand-blue/10 flex items-center justify-center mx-auto mb-6 text-brand-blue">
              <UserPlus size={32} />
           </div>
           <h2 className="text-2xl font-bold text-brand-navy mb-4 font-display">Sign In Required</h2>
           <p className="text-slate-500 mb-8">Please sign in with Google to create your volunteer profile and enable AI matching.</p>
           <button
             onClick={handleLogin}
             className="w-full py-4 bg-brand-blue text-white rounded-2xl font-bold flex items-center justify-center gap-3 hover:shadow-lg transition-all"
           >
              <LogIn size={20} /> Sign In with Google
           </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <motion.div
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100"
        >
          <div className="bg-brand-blue p-8 text-white relative">
            <div className="absolute top-0 right-0 p-8 opacity-20">
               <UserPlus size={64} />
            </div>
            <h1 className="text-3xl font-display font-bold mb-2">Join VolunteerIQ</h1>
            <p className="text-blue-100">Help organizations find your unique skills through AI matching.</p>
          </div>

          <form onSubmit={handleSubmit} className="p-8 space-y-8">
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold flex items-center gap-2">
                  <UserPlus size={16} className="text-brand-blue" />
                  Full Name
                </label>
                <input
                  type="text"
                  placeholder="John Doe"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue transition-all"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold flex items-center gap-2">
                  <Info size={16} className="text-brand-blue" />
                  Email
                </label>
                <input
                  type="email"
                  placeholder="john@example.com"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue transition-all"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
            </div>

            {/* Skills */}
            <div className="space-y-4">
              <label className="text-sm font-semibold flex items-center gap-2">
                <Briefcase size={16} className="text-brand-blue" />
                Your Skills (Multi-select)
              </label>
              <div className="flex flex-wrap gap-2">
                {SKILLS_OPTIONS.map(skill => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className={cn(
                      "px-4 py-2 rounded-full text-sm font-medium border transition-all",
                      selectedSkills.includes(skill)
                        ? "bg-brand-blue border-brand-blue text-white shadow-md shadow-brand-blue/20"
                        : "bg-white border-slate-200 text-slate-600 hover:border-brand-blue/50"
                    )}
                  >
                    {skill}
                  </button>
                ))}
              </div>
            </div>

            {/* Availability & Location */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <label className="text-sm font-semibold flex items-center gap-2">
                  <MapPin size={16} className="text-brand-blue" />
                  Location / City
                </label>
                <input
                  type="text"
                  placeholder="e.g. San Francisco"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue transition-all"
                  value={formData.location}
                  onChange={e => setFormData({ ...formData, location: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-4">
                <label className="text-sm font-semibold flex items-center gap-2">
                  <Calendar size={16} className="text-brand-blue" />
                  Availability
                </label>
                <div className="flex flex-wrap gap-2">
                  {DAYS.map(day => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleAvailability(day)}
                      className={cn(
                        "w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold border transition-all",
                        availability.includes(day)
                          ? "bg-brand-green border-brand-green text-white shadow-md shadow-brand-green/20"
                          : "bg-white border-slate-200 text-slate-500 hover:border-brand-green/50"
                      )}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Bio */}
            <div className="space-y-2">
              <label className="text-sm font-semibold flex items-center gap-2">
                <Info size={16} className="text-brand-blue" />
                Bio / About You
              </label>
              <textarea
                rows={4}
                placeholder="Tell us about yourself and why you want to volunteer..."
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue transition-all resize-none"
                value={formData.bio}
                onChange={e => setFormData({ ...formData, bio: e.target.value })}
              />
            </div>

            <button
              disabled={loading}
              type="submit"
              className={cn(
                "w-full py-4 rounded-xl text-white font-bold text-lg transition-all shadow-lg",
                loading ? "bg-slate-300 cursor-not-allowed" : "bg-brand-blue hover:bg-brand-blue/90 hover:-translate-y-0.5 active:translate-y-0"
              )}
            >
              {loading ? (
                <div className="flex items-center justify-center gap-2">
                   <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                   Registering...
                </div>
              ) : "Complete Registration"}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
