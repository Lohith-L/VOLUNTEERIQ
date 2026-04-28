import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db, auth, signInWithGoogle } from "@/src/lib/firebase";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { toast } from "react-hot-toast";
import { motion } from "motion/react";
import { FilePlus, MapPin, ListPlus, Send, Users, AlertTriangle, LogIn } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { handleFirestoreError, OperationType } from "@/src/lib/firestoreUtils";

const SKILLS_OPTIONS = [
  "First Aid", "Teaching", "Logistics", "Tech Support",
  "Cooking", "Driving", "Medical", "Construction", "Counseling"
];

const URGENCY_LEVELS = ["Low", "Medium", "High"];

export default function PostTask() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [formData, setFormData] = useState({
    orgName: "",
    title: "",
    description: "",
    location: "",
    urgency: "Medium",
    volunteersNeeded: 1,
  });
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please sign in first.");
      return;
    }
    if (!formData.orgName || !formData.title || selectedSkills.length === 0) {
      toast.error("Please fill in org name, task title, and select at least one skill.");
      return;
    }

    setLoading(true);
    const path = "tasks";
    try {
      const docRef = await addDoc(collection(db, path), {
        ...formData,
        skillsRequired: selectedSkills,
        status: "Open",
        ownerId: user.uid,
        createdAt: serverTimestamp(),
      });
      toast.success("Task posted successfully!");
      navigate(`/matches/${docRef.id}`);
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
           <div className="w-16 h-16 rounded-2xl bg-brand-navy flex items-center justify-center mx-auto mb-6 text-white">
              <FilePlus size={32} />
           </div>
           <h2 className="text-2xl font-bold text-brand-navy mb-4 font-display">Identity Required</h2>
           <p className="text-slate-500 mb-8">Please sign in to post tasks and find volunteer matches.</p>
           <button
             id="btn-login-post"
             onClick={handleLogin}
             className="w-full py-4 bg-brand-navy text-white rounded-2xl font-bold flex items-center justify-center gap-3 hover:shadow-lg transition-all"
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
          <div className="bg-brand-navy p-8 text-white relative">
            <div className="absolute top-0 right-0 p-8 opacity-20">
               <FilePlus size={64} />
            </div>
            <h1 className="text-3xl font-display font-bold mb-2">Post a New Task</h1>
            <p className="text-slate-300">Detailed requirements help our AI find the best matches.</p>
          </div>

          <form onSubmit={handleSubmit} className="p-8 space-y-8">
            {/* Org and Title */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold flex items-center gap-2">
                  <span className="w-1 h-1 rounded-full bg-brand-blue" />
                  Organization Name
                </label>
                <input
                  type="text"
                  placeholder="Red Cross Local"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue transition-all"
                  value={formData.orgName}
                  onChange={e => setFormData({ ...formData, orgName: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold flex items-center gap-2">
                  <span className="w-1 h-1 rounded-full bg-brand-blue" />
                  Task Title
                </label>
                <input
                  type="text"
                  placeholder="First Aid Support for Event"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue transition-all"
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <label className="text-sm font-semibold flex items-center gap-2">
                <span className="w-1 h-1 rounded-full bg-brand-blue" />
                Description
              </label>
              <textarea
                rows={4}
                placeholder="Describe the task and what you expect from volunteers..."
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue transition-all resize-none"
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                required
              />
            </div>

            {/* Skills Required */}
            <div className="space-y-4">
              <label className="text-sm font-semibold flex items-center gap-2">
                <ListPlus size={16} className="text-brand-blue" />
                Skills Required (Multi-select)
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
                        ? "bg-brand-navy border-brand-navy text-white shadow-md shadow-brand-navy/20"
                        : "bg-white border-slate-200 text-slate-600 hover:border-brand-navy/50"
                    )}
                  >
                    {skill}
                  </button>
                ))}
              </div>
            </div>

            {/* Location & Urgency & Count */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold flex items-center gap-2">
                  <MapPin size={16} className="text-brand-blue" />
                  Location
                </label>
                <input
                  type="text"
                  placeholder="City or Address"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue transition-all"
                  value={formData.location}
                  onChange={e => setFormData({ ...formData, location: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold flex items-center gap-2">
                  <AlertTriangle size={16} className="text-brand-blue" />
                  Urgency
                </label>
                <select
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue transition-all bg-white"
                  value={formData.urgency}
                  onChange={e => setFormData({ ...formData, urgency: e.target.value })}
                >
                  {URGENCY_LEVELS.map(level => (
                    <option key={level} value={level}>{level}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold flex items-center gap-2">
                  <Users size={16} className="text-brand-blue" />
                  Volunteers Needed
                </label>
                <input
                  type="number"
                  min={1}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue transition-all"
                  value={formData.volunteersNeeded}
                  onChange={e => setFormData({ ...formData, volunteersNeeded: parseInt(e.target.value) })}
                  required
                />
              </div>
            </div>

            <button
              disabled={loading}
              type="submit"
              className={cn(
                "w-full py-4 rounded-xl text-white font-bold text-lg transition-all shadow-lg flex items-center justify-center gap-2",
                loading ? "bg-slate-300 cursor-not-allowed" : "bg-brand-blue hover:bg-brand-blue/90 hover:-translate-y-0.5 active:translate-y-0"
              )}
            >
              {loading ? (
                 <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : <Send size={20} />}
              {loading ? "Posting..." : "Post Task & Find Matches"}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
