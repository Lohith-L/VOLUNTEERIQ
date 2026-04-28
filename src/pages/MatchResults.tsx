import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { doc, getDoc, collection, getDocs } from "firebase/firestore";
import { db, auth, signInWithGoogle } from "@/src/lib/firebase";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { getVolunteerMatches, MatchResult } from "@/src/lib/gemini";
import { motion } from "motion/react";
import { Sparkles, ArrowLeft, Share2, CircleCheck, Info, MapPin, Briefcase, LogIn } from "lucide-react";
import { toast } from "react-hot-toast";
import { cn } from "@/src/lib/utils";
import { handleFirestoreError, OperationType } from "@/src/lib/firestoreUtils";

export default function MatchResults() {
  const { taskId } = useParams();
  const [task, setTask] = useState<any>(null);
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<FirebaseUser | null>(auth.currentUser);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, setUser);
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    async function fetchMatches() {
      if (!taskId || !user) return;
      try {
        setLoading(true);
        // 1. Fetch task
        const taskDocRef = doc(db, "tasks", taskId);
        const taskDoc = await getDoc(taskDocRef);
        
        if (!taskDoc.exists()) {
          setError("Task not found");
          setLoading(false);
          return;
        }
        const taskData = taskDoc.data();
        setTask(taskData);

        // 2. Fetch volunteers
        const volSnap = await getDocs(collection(db, "volunteers"));
        
        const volunteersList = volSnap.docs.map(d => ({
          id: d.id,
          ...d.data()
        } as any));

        if (volunteersList.length === 0) {
          setError("No volunteers found to match with.");
          setLoading(false);
          return;
        }

        // 3. Call Gemini
        const taskStr = `Title: ${taskData.title}, Org: ${taskData.orgName}, Description: ${taskData.description}, Skills Required: ${taskData.skillsRequired.join(", ")}, Location: ${taskData.location}`;
        const volStr = JSON.stringify(volunteersList);

        const aiMatches = await getVolunteerMatches(taskStr, volStr);
        setMatches(aiMatches);
      } catch (err) {
        console.error("Match error:", err);
        setError("Failed to generate matches. Our AI might be taking a break.");
        toast.error("AI matching failed.");
      } finally {
        setLoading(false);
      }
    }

    fetchMatches();
  }, [taskId, user]);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success("Link copied to clipboard!");
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "bg-brand-green";
    if (score >= 60) return "bg-yellow-500";
    return "bg-red-500";
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bento-card text-center max-w-sm">
           <div className="w-16 h-16 rounded-2xl bg-brand-blue/10 flex items-center justify-center mx-auto mb-6 text-brand-blue">
              <Sparkles size={32} />
           </div>
           <h2 className="text-2xl font-bold text-brand-navy mb-4 font-display">Authentication Required</h2>
           <p className="text-slate-500 mb-8">Please sign in to view AI-generated matches for this task.</p>
           <button
             id="btn-login-match"
             onClick={() => signInWithGoogle()}
             className="w-full py-4 bg-brand-blue text-white rounded-2xl font-bold flex items-center justify-center gap-3 hover:shadow-lg transition-all"
           >
              <LogIn size={20} /> Sign In with Google
           </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <motion.div
           animate={{ rotate: 360 }}
           transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
           className="w-16 h-16 rounded-3xl bg-brand-blue flex items-center justify-center mb-8 shadow-xl"
        >
           <Sparkles className="text-white h-8 w-8" />
        </motion.div>
        <h2 className="text-2xl font-display font-bold text-brand-navy mb-2">Analyzing Volunteers...</h2>
        <p className="text-slate-500 max-w-sm text-center">Our AI is comparing skills, locations, and bios to find the perfect fit for your task.</p>
        <div className="mt-8 w-64 h-1.5 bg-slate-200 rounded-full overflow-hidden">
           <motion.div
             initial={{ x: "-100%" }}
             animate={{ x: "0%" }}
             transition={{ duration: 10, ease: "easeOut" }}
             className="h-full bg-brand-blue"
           />
        </div>
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="bg-white p-12 rounded-3xl shadow-xl text-center max-w-md border border-slate-100">
          <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-6 text-red-500">
             <Info size={32} />
          </div>
          <h2 className="text-2xl font-display font-bold text-brand-navy mb-4">Oops!</h2>
          <p className="text-slate-600 mb-8">{error || "Something went wrong."}</p>
          <Link to="/dashboard" className="inline-block bg-brand-blue text-white px-8 py-3 rounded-full font-bold shadow-lg shadow-brand-blue/20">
             Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
           <Link to="/dashboard" className="flex items-center gap-2 text-slate-600 hover:text-brand-blue transition-colors font-semibold py-2">
              <ArrowLeft size={18} /> Back
           </Link>
           <button
             onClick={handleShare}
             className="flex items-center gap-2 text-slate-600 bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-100 hover:bg-slate-50 transition-all font-semibold"
           >
              <Share2 size={18} /> Share Results
           </button>
        </div>

        {/* Task Info Summary */}
        <div className="bento-card bg-brand-navy p-8 mb-12 text-white shadow-2xl relative overflow-hidden">
           <div className="absolute -top-12 -right-12 w-64 h-64 bg-brand-blue/10 rounded-full blur-3xl opacity-50" />
           <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
              <div>
                 <div className="flex items-center gap-2 mb-4">
                    <span className="px-3 py-1 bg-white/10 rounded-full text-[10px] font-bold uppercase tracking-wider text-brand-blue border border-brand-blue/20">
                       Source Task
                    </span>
                 </div>
                 <h1 className="text-3xl font-bold tracking-tight mb-2">{task.title}</h1>
                 <p className="text-slate-400 font-medium">{task.orgName}</p>
              </div>
              <div className="flex flex-col gap-3">
                 <div className="flex items-center gap-3 text-sm text-slate-300">
                    <MapPin className="text-brand-blue h-4 w-4" /> {task.location}
                 </div>
                 <div className="flex items-center gap-3 text-sm text-slate-300">
                    <Briefcase className="text-brand-green h-4 w-4" /> {task.skillsRequired.join(", ")}
                 </div>
              </div>
           </div>
        </div>

        <h2 className="text-2xl font-bold text-brand-navy mb-8 flex items-center gap-3 px-2">
           <Sparkles className="text-brand-blue" /> Top AI Matches
        </h2>

        {/* Match Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
           {matches.map((match, idx) => (
             <motion.div
               key={match.volunteer_name}
               initial={{ opacity: 0, y: 30 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ delay: idx * 0.15 }}
               className="bento-card bento-gradient group relative overflow-hidden flex flex-col"
             >
                <div className="flex-grow">
                   <div className="flex items-center justify-between mb-6">
                      <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-brand-blue font-bold border border-slate-100">
                         {match.volunteer_name.charAt(0)}
                      </div>
                      <span className={cn(
                        "text-sm font-bold",
                        match.match_score >= 80 ? "text-brand-green" : "text-brand-blue"
                      )}>
                         {match.match_score}% Match
                      </span>
                   </div>
                   
                   <h3 className="text-lg font-bold text-brand-navy mb-4">{match.volunteer_name}</h3>
                   <p className="text-slate-500 text-xs leading-relaxed mb-6 italic pl-4 border-l-2 border-brand-blue/20">
                      "{match.reason}"
                   </p>
                </div>

                <div className="mt-auto pt-6 border-t border-slate-100 space-y-4">
                   <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${match.match_score}%` }}
                        transition={{ duration: 1.5, delay: idx * 0.2 + 0.5, ease: "easeOut" }}
                        className={cn("h-full", getScoreColor(match.match_score))}
                      />
                   </div>
                   <button className="w-full py-2.5 bg-brand-navy text-white rounded-xl text-xs font-bold hover:bg-brand-blue transition-all">
                      View Profile
                   </button>
                </div>
             </motion.div>
           ))}
        </div>
      </div>
    </div>
  );
}
