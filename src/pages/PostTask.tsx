import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db, auth, getUserProfile, UserProfile, signInWithGoogle } from "@/src/lib/firebase";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { toast } from "react-hot-toast";
import { motion } from "motion/react";
import { FilePlus, MapPin, ListPlus, Send, Users, AlertTriangle, LogIn, ShieldAlert, Globe } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { handleFirestoreError, OperationType } from "@/src/lib/firestoreUtils";

const SKILLS_OPTIONS = [
  "First Aid", "Teaching", "Logistics", "Tech Support",
  "Cooking", "Driving", "Medical", "Construction", "Counseling", "Search & Rescue", "Water Purification"
];

const URGENCY_LEVELS = ["Low", "Medium", "High", "Critical"];
const CRISIS_TYPES = ["Flood", "Fire", "Accident", "Medical Emergency", "Food Distribution", "Shelter Support", "Education Support"];
const LANGUAGES = ["English", "Spanish", "French", "Hindi", "Mandarin", "Arabic"];

export default function PostTask() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [formData, setFormData] = useState({
    orgName: "",
    title: "",
    description: "",
    location: "",
    crisisType: "Medical Emergency",
    urgency: "Medium",
    priority: "Medium",
    volunteersNeeded: 1,
    estimatedDuration: "",
    contactPerson: "",
    phoneNumber: "",
  });
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const userProfile = await getUserProfile(u.uid);
        if (userProfile?.role !== "ngo") {
          toast.error("Access Restricted. NGO credentials required.");
          navigate("/login");
          return;
        }
        setProfile(userProfile);
        setFormData(prev => ({ ...prev, orgName: userProfile.name, contactPerson: userProfile.name }));
      }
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
    if (!formData.orgName || !formData.title || selectedSkills.length === 0) {
      toast.error("Please fill in required fields and select at least one skill.");
      return;
    }

    setLoading(true);
    const path = "tasks";
    try {
      const docRef = await addDoc(collection(db, path), {
        ...formData,
        skillsRequired: selectedSkills,
        requiredLanguages: selectedLanguages,
        requiredResources: [], 
        status: "Open",
        ownerId: user.uid,
        createdAt: serverTimestamp(),
      });
      toast.success("Crisis Task deployed successfully!");
      navigate(`/ngo/matches/${docRef.id}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bento-card text-center max-w-sm">
           <div className="w-16 h-16 rounded-2xl bg-brand-blue flex items-center justify-center mx-auto mb-6 text-white shadow-lg shadow-brand-blue/20">
              <FilePlus size={32} />
           </div>
           <h2 className="text-2xl font-bold mb-4 font-display">Identity Required</h2>
           <p className="text-slate-400 mb-8">Please sign in to deploy crisis tasks and find responders.</p>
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
               <ShieldAlert size={84} />
            </div>
            <div className="flex items-center gap-3 mb-2">
              <span className="w-3 h-3 rounded-full bg-brand-red animate-pulse" />
              <p className="text-brand-red text-xs font-bold uppercase tracking-widest">Emergency Deployment</p>
            </div>
            <h1 className="text-4xl font-display font-extrabold mb-2">Deploy Response Task</h1>
            <p className="text-slate-400">Detailed requirements help our AI find the best crisis responders.</p>
          </div>

          <form onSubmit={handleSubmit} className="p-8 space-y-10">
            {/* Crisis Type & Urgency */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 p-6 rounded-3xl bg-slate-800/20 border border-white/5">
              <div className="space-y-4">
                <label className="text-sm font-bold flex items-center gap-2">
                  <ShieldAlert size={16} className="text-brand-red" />
                  Crisis Type
                </label>
                <select
                  className="w-full px-4 py-3 rounded-xl border border-white/10 bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/50 transition-all"
                  value={formData.crisisType}
                  onChange={e => setFormData({ ...formData, crisisType: e.target.value })}
                >
                  {CRISIS_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="space-y-4">
                <label className="text-sm font-bold flex items-center gap-2 text-brand-safety">
                  <AlertTriangle size={16} />
                  Task Urgency
                </label>
                <select
                  className="w-full px-4 py-3 rounded-xl border border-white/10 bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/50 transition-all font-bold"
                  value={formData.urgency}
                  onChange={e => setFormData({ ...formData, urgency: e.target.value })}
                >
                  {URGENCY_LEVELS.map(level => (
                    <option key={level} value={level}>{level}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <label className="text-sm font-bold">Organization Unit</label>
                <input
                  type="text"
                  placeholder="e.g. UN Rescue Unit"
                  className="w-full px-4 py-3 rounded-xl border border-white/10 bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/50 transition-all"
                  value={formData.orgName}
                  onChange={e => setFormData({ ...formData, orgName: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-4">
                <label className="text-sm font-bold">Operation Title</label>
                <input
                  type="text"
                  placeholder="e.g. Flood Search and Rescue"
                  className="w-full px-4 py-3 rounded-xl border border-white/10 bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/50 transition-all"
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-sm font-bold">Tactical Description</label>
              <textarea
                rows={4}
                placeholder="Describe the crisis and instructions..."
                className="w-full px-4 py-3 rounded-xl border border-white/10 bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/50 transition-all resize-none"
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                required
              />
            </div>

            {/* Skills & Languages */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-4">
                <label className="text-sm font-bold flex items-center gap-2">
                  <ListPlus className="text-brand-blue" /> Skills Required
                </label>
                <div className="flex flex-wrap gap-2">
                  {SKILLS_OPTIONS.map(skill => (
                    <button
                      key={skill} type="button"
                      onClick={() => toggleItem(skill, selectedSkills, setSelectedSkills)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-xs font-medium border transition-all",
                        selectedSkills.includes(skill)
                          ? "bg-brand-blue border-brand-blue text-white"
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
                  <Globe className="text-brand-blue" /> Languages
                </label>
                <div className="flex flex-wrap gap-2">
                  {LANGUAGES.map(lang => (
                    <button
                      key={lang} type="button"
                      onClick={() => toggleItem(lang, selectedLanguages, setSelectedLanguages)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-xs font-medium border transition-all",
                        selectedLanguages.includes(lang)
                          ? "bg-brand-green border-brand-green text-white"
                          : "bg-white/5 border-white/10 text-slate-400 hover:border-white/20"
                      )}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Contact Info */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 p-6 rounded-3xl bg-blue-500/5 border border-blue-500/10">
              <div className="space-y-4">
                <label className="text-sm font-bold">Contact Person</label>
                <input
                  type="text"
                  placeholder="Ops Commander"
                  className="w-full px-4 py-3 rounded-xl border border-white/10 bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/50 transition-all text-sm"
                  value={formData.contactPerson}
                  onChange={e => setFormData({ ...formData, contactPerson: e.target.value })}
                />
              </div>
              <div className="space-y-4">
                <label className="text-sm font-bold">Phone Number</label>
                <input
                  type="text"
                  placeholder="+1 234 567 890"
                  className="w-full px-4 py-3 rounded-xl border border-white/10 bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/50 transition-all text-sm"
                  value={formData.phoneNumber}
                  onChange={e => setFormData({ ...formData, phoneNumber: e.target.value })}
                />
              </div>
              <div className="space-y-4">
                <label className="text-sm font-bold">Location</label>
                <input
                  type="text"
                  placeholder="HQ or Incident Site"
                  className="w-full px-4 py-3 rounded-xl border border-white/10 bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/50 transition-all text-sm"
                  value={formData.location}
                  onChange={e => setFormData({ ...formData, location: e.target.value })}
                  required
                />
              </div>
            </div>

            <button
              disabled={loading}
              type="submit"
              className={cn(
                "w-full py-5 rounded-2xl text-white font-black text-xl tracking-wide transition-all shadow-2xl flex items-center justify-center gap-3",
                loading ? "bg-slate-700 cursor-not-allowed" : "bg-gradient-to-r from-brand-blue to-blue-700 hover:scale-[1.01] active:scale-[0.99]"
              )}
            >
              {loading ? (
                <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin" />
              ) : <Send size={24} />}
              {loading ? "INITIALIZING..." : "COMMAND DEPLOY RESPONSE"}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
