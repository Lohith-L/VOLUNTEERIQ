import { useState } from "react";
import { auth, db, googleProvider, UserProfile } from "@/src/lib/firebase";
import { signInWithPopup } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { motion, AnimatePresence } from "motion/react";
import { LogIn, Building2, UserCircle, ShieldCheck, Heart, Sparkles, AlertCircle } from "lucide-react";
import { cn } from "@/src/lib/utils";

export default function LoginPage() {
  const [role, setRole] = useState<"ngo" | "volunteer">("volunteer");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      // Check if user exists in Firestore
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        const profile = userSnap.data() as UserProfile;
        toast.success(`Welcome back, ${profile.name}!`);
        if (profile.role === "ngo") navigate("/ngo/dashboard");
        else navigate("/volunteer/dashboard");
      } else {
        // New user - Save as selected role
        const profile: UserProfile = {
          uid: user.uid,
          name: user.displayName || "Anonymous Responder",
          email: user.email || "",
          role: role,
          createdAt: serverTimestamp(),
        };
        await setDoc(userRef, profile);
        toast.success(`Account created as ${role.toUpperCase()}!`);
        if (role === "ngo") navigate("/ngo/dashboard");
        else navigate("/volunteer/dashboard");
      }
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Authentication failed. Check your connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] flex flex-col items-center justify-center p-6 relative overflow-hidden bg-slate-950">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-blue rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-brand-green rounded-full blur-[120px] animate-pulse delay-1000" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-[480px] z-10"
      >
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-white/5 text-[10px] font-black uppercase tracking-widest text-slate-400 mb-6">
            <Sparkles size={12} className="text-brand-blue" /> Adaptive Crisis Intelligence
          </div>
          <h1 className="text-5xl font-black font-display tracking-tight uppercase leading-none mb-3">Volunteer<span className="text-brand-blue">IQ</span></h1>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Join the global emergency response net</p>
        </div>

        <div className="bento-card bg-slate-900/50 backdrop-blur-xl border-white/10 p-8 shadow-2xl">
          <h3 className="text-xl font-black font-display uppercase tracking-widest text-center mb-8">Access Portal</h3>
          
          {/* Role Tabs */}
          <div className="flex p-1 bg-slate-950 rounded-2xl border border-white/5 mb-8">
            <button
              onClick={() => setRole("volunteer")}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl transition-all font-black text-[10px] uppercase tracking-widest",
                role === "volunteer" ? "bg-brand-green text-slate-950 shadow-lg" : "text-slate-500 hover:text-slate-300"
              )}
            >
              <UserCircle size={14} /> Volunteer
            </button>
            <button
              onClick={() => setRole("ngo")}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl transition-all font-black text-[10px] uppercase tracking-widest",
                role === "ngo" ? "bg-brand-blue text-slate-950 shadow-lg" : "text-slate-500 hover:text-slate-300"
              )}
            >
              <Building2 size={14} /> NGO / Org
            </button>
          </div>

          <div className="space-y-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={role}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="p-4 rounded-xl bg-slate-950/50 border border-white/5"
              >
                {role === "volunteer" ? (
                  <div className="flex items-start gap-4">
                    <div className="p-2 rounded-lg bg-brand-green/10 text-brand-green">
                      <Heart size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-200 uppercase tracking-widest mb-1">Responder Account</p>
                      <p className="text-[10px] text-slate-500 leading-relaxed font-medium">Accept missions, deploy to crisis zones, and track your humanitarian impact score.</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-4">
                    <div className="p-2 rounded-lg bg-brand-blue/10 text-brand-blue">
                      <ShieldCheck size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-200 uppercase tracking-widest mb-1">Command Account</p>
                      <p className="text-[10px] text-slate-500 leading-relaxed font-medium">Define mission parameters, deploy responders using AI matching, and manage crisis operations.</p>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            <button
              onClick={handleGoogleLogin}
              disabled={loading}
              className={cn(
                "w-full py-4 rounded-2xl flex items-center justify-center gap-4 transition-all hover:scale-[1.02] shadow-xl group",
                role === "volunteer" 
                  ? "bg-brand-green text-slate-950 shadow-brand-green/20" 
                  : "bg-brand-blue text-slate-950 shadow-brand-blue/20"
              )}
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-slate-900/30 border-t-slate-900 rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn size={20} />
                  <span className="font-black text-xs uppercase tracking-widest">Sign in with Google</span>
                </>
              )}
            </button>
          </div>
          
          <div className="mt-8 pt-8 border-t border-white/5 flex items-center gap-3 justify-center">
            <AlertCircle size={14} className="text-slate-700" />
            <p className="text-[9px] font-bold text-slate-700 uppercase tracking-[0.2em]">End-to-End Tactical Encryption Active</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
