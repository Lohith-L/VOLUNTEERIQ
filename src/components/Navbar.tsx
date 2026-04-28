import { Link, useNavigate } from "react-router-dom";
import { HandHelping, Menu, X, LogIn, LogOut, User, Bell, LayoutDashboard } from "lucide-react";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/src/lib/utils";
import { auth, getUserProfile, UserProfile } from "@/src/lib/firebase";
import { onAuthStateChanged, signOut, User as FirebaseUser } from "firebase/auth";
import { toast } from "react-hot-toast";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const userProfile = await getUserProfile(u.uid);
        setProfile(userProfile);
      } else {
        setProfile(null);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast.success("Signed out.");
      navigate("/login");
    } catch (error) {
      toast.error("Failed to sign out.");
    }
  };

  const getNavLinks = () => {
    if (!profile) return [{ name: "Home", href: "/" }];
    
    if (profile.role === "ngo") {
      return [
        { name: "Command Dashboard", href: "/ngo/dashboard" },
        { name: "Post Mission", href: "/ngo/post-task" },
      ];
    }
    
    return [
      { name: "Tactical Dashboard", href: "/volunteer/dashboard" },
      { name: "Responder Profile", href: "/volunteer/register" },
    ];
  };

  const navLinks = getNavLinks();

  return (
    <nav id="navbar" className="sticky top-0 z-50 px-4 py-3">
      <div className="max-w-7xl mx-auto bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-white/10 px-6 h-16 flex items-center justify-between shadow-2xl">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 bg-brand-blue rounded-xl flex items-center justify-center shadow-lg shadow-brand-blue/20 group-hover:scale-110 transition-transform">
             <div className="w-5 h-5 bg-slate-100 rounded-lg flex items-center justify-center">
                <div className="w-2.5 h-2.5 bg-brand-blue rounded-full animate-pulse" />
             </div>
          </div>
          <span className="text-xl font-black tracking-tighter text-white uppercase font-display italic">Volunteer<span className="text-brand-blue">IQ</span></span>
        </Link>

        <div className="hidden md:flex items-center gap-8">
          <div className="flex items-center gap-8 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.href}
                className="hover:text-brand-blue transition-colors"
              >
                {link.name}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <div className="flex items-center gap-3 px-4 py-2 bg-white/5 rounded-xl border border-white/10" id="user-profile">
                  <div className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center",
                    profile?.role === "ngo" ? "bg-brand-blue/20 text-brand-blue" : "bg-brand-green/20 text-brand-green"
                  )}>
                    {profile?.role === "ngo" ? <LayoutDashboard size={14} /> : <User size={14} />}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black text-white uppercase tracking-widest truncate max-w-[120px]">
                      {profile?.name || "Responder"}
                    </span>
                    <span className="text-[7px] font-bold text-slate-500 uppercase tracking-widest">
                      {profile?.role || "Vetted"}
                    </span>
                  </div>
                </div>
                <button
                  id="btn-logout"
                  onClick={handleLogout}
                  className="p-2 text-slate-600 hover:text-brand-red transition-colors"
                  title="Logout"
                >
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <Link
                id="btn-login"
                to="/login"
                className="flex items-center gap-2 px-6 py-2 text-[10px] font-black uppercase tracking-widest text-brand-blue border border-brand-blue/30 rounded-xl hover:bg-brand-blue/5 transition-all"
              >
                <LogIn size={16} /> Access Portal
              </Link>
            )}
          </div>
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="md:hidden p-2 text-slate-400 hover:text-brand-blue"
        >
          {isOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile Nav */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="md:hidden mt-2 p-4 bg-slate-900 border border-white/10 rounded-2xl shadow-2xl flex flex-col gap-2"
          >
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.href}
                onClick={() => setIsOpen(false)}
                className="px-4 py-4 text-[10px] font-black text-slate-400 hover:text-brand-blue uppercase tracking-widest bg-white/5 rounded-xl transition-all"
              >
                {link.name}
              </Link>
            ))}
            {!user && (
              <Link
                to="/login"
                onClick={() => setIsOpen(false)}
                className="px-4 py-4 text-[10px] font-black text-brand-blue rounded-xl bg-brand-blue/10 uppercase tracking-widest text-center"
              >
                Sign In
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

