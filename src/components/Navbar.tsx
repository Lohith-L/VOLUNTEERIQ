import { Link } from "react-router-dom";
import { HandHelping, Menu, X, LogIn, LogOut, User } from "lucide-react";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/src/lib/utils";
import { auth, signInWithGoogle } from "@/src/lib/firebase";
import { onAuthStateChanged, signOut, User as FirebaseUser } from "firebase/auth";
import { toast } from "react-hot-toast";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState<FirebaseUser | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithGoogle();
      toast.success("Signed in successfully!");
    } catch (error) {
      toast.error("Failed to sign in.");
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast.success("Signed out.");
    } catch (error) {
      toast.error("Failed to sign out.");
    }
  };

  const navLinks = [
    { name: "Dashboard", href: "/dashboard" },
    { name: "Post a Task", href: "/org/post-task" },
  ];

  return (
    <nav id="navbar" className="sticky top-0 z-50 px-4 py-3">
      <div className="max-w-7xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-100 px-6 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-brand-blue rounded-lg flex items-center justify-center">
            <div className="w-4 h-4 bg-white rounded-sm rotate-45"></div>
          </div>
          <span className="text-xl font-bold tracking-tight text-brand-navy">VolunteerIQ</span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-8">
          <div className="flex items-center gap-6 text-sm font-medium text-slate-500">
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
                <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-full border border-slate-100" id="user-profile">
                  <div className="w-6 h-6 rounded-full bg-brand-blue/10 flex items-center justify-center">
                    <User size={14} className="text-brand-blue" />
                  </div>
                  <span className="text-xs font-bold text-brand-navy truncate max-w-[100px]">
                    {user.displayName || "User"}
                  </span>
                </div>
                <button
                  id="btn-logout"
                  onClick={handleLogout}
                  className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                  title="Logout"
                >
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <button
                id="btn-login"
                onClick={handleLogin}
                className="flex items-center gap-2 px-4 py-1.5 text-sm font-bold text-brand-blue border border-brand-blue rounded-full hover:bg-brand-blue/5 transition-all"
              >
                <LogIn size={16} /> Sign In
              </button>
            )}
            
            {!user && (
               <Link
                 to="/volunteer/register"
                 id="btn-register"
                 className="px-4 py-1.5 text-sm font-semibold text-white bg-brand-blue rounded-full hover:shadow-md transition-all"
               >
                 Register
               </Link>
            )}
          </div>
        </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="md:hidden p-2 text-slate-600 hover:text-brand-blue"
          >
            {isOpen ? <X /> : <Menu />}
          </button>
        </div>

      {/* Mobile Nav */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-top border-slate-100 overflow-hidden"
          >
            <div className="px-4 pt-2 pb-6 space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  to={link.href}
                  onClick={() => setIsOpen(false)}
                  className="block px-3 py-4 text-base font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-blue rounded-md"
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
