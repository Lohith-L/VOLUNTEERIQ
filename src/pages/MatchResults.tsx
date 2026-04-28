import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { doc, getDoc, collection, getDocs, addDoc, updateDoc, serverTimestamp, query, where } from "firebase/firestore";
import { db, auth, getUserProfile, UserProfile, signInWithGoogle } from "@/src/lib/firebase";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { getVolunteerMatches, MatchResult, generateSafetyInstructions } from "@/src/lib/gemini";
import { isVolunteerAvailable } from "@/src/lib/volunteerUtils";
import { motion } from "motion/react";
import { Sparkles, ArrowLeft, Share2, ShieldCheck, Info, MapPin, Briefcase, LogIn, ShieldAlert, Zap, Globe, HeartPulse, UserCheck, Search } from "lucide-react";
import { toast } from "react-hot-toast";
import { cn } from "@/src/lib/utils";
import { handleFirestoreError, OperationType } from "@/src/lib/firestoreUtils";

export default function MatchResults() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState<any>(null);
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<FirebaseUser | null>(auth.currentUser);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const profile = await getUserProfile(u.uid);
        setUserProfile(profile);
      }
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    async function fetchMatches() {
      if (!taskId || !user) return;
      try {
        setLoading(true);
        const taskDocRef = doc(db, "tasks", taskId);
        const taskDoc = await getDoc(taskDocRef);
        
        if (!taskDoc.exists()) {
          setError("Crisis Task not found in active deployment.");
          setLoading(false);
          return;
        }
        const taskData = { id: taskDoc.id, ...taskDoc.data() } as any;
        setTask(taskData);

        console.log("Current NGO User UID:", user.uid);
        console.log("Analyzing Task:", taskData.title);

        // Fetch ALL volunteers and filter using robustness logic
        const volSnap = await getDocs(collection(db, "volunteers"));
        
        console.log("Total volunteers in database:", volSnap.size);

        const volunteersList = volSnap.docs
          .map(d => ({ id: d.id, ...d.data() } as any))
          .filter(v => {
            const available = isVolunteerAvailable(v);
            if (available) {
              console.log(`Active Responder Found: ${v.name} (UID: ${v.id})`, {
                isActive: v.isActive,
                responderActive: v.responderActive,
                status: v.status,
                currentStatus: v.currentStatus
              });
            }
            return available;
          });

        console.log("Number of active responders passed to Gemini:", volunteersList.length);

        if (volunteersList.length === 0) {
          setMatches([]); // Explicitly clear matches
          setLoading(false);
          return;
        }

        const taskStr = JSON.stringify({
          title: taskData.title,
          description: taskData.description,
          skillsRequired: taskData.skillsRequired,
          crisisType: taskData.crisisType,
          urgency: taskData.urgency,
          location: taskData.location
        });
        const volStr = JSON.stringify(volunteersList);

        console.log("Sending tactical data to AI for matching...");
        const aiMatches = await getVolunteerMatches(taskStr, volStr);
        setMatches(aiMatches);
      } catch (err) {
        console.error("Match error:", err);
        setError("AI Protocol Failure. Resource matching interrupted.");
      } finally {
        setLoading(false);
      }
    }

    fetchMatches();
  }, [taskId, user]);

  const handleAssign = async (match: MatchResult) => {
    if (!taskId || !task || !user || !userProfile) return;
    setAssigningId(match.volunteer_id);

    try {
      const existingQ = query(
        collection(db, "assignments"), 
        where("taskId", "==", taskId), 
        where("volunteerId", "==", match.volunteer_id)
      );
      const existingSnap = await getDocs(existingQ);
      if (!existingSnap.empty) {
        toast.error("Responder already appointed for this mission.");
        return;
      }

      const safety = await generateSafetyInstructions(`Task: ${task.title}, Crisis: ${task.crisisType}`);

      const assignmentRef = await addDoc(collection(db, "assignments"), {
        taskId,
        taskTitle: task.title || "Crisis Mission",
        ngoId: user.uid,
        ngoName: userProfile.name || "NGO Commander",
        volunteerId: match.volunteer_id,
        volunteerName: match.volunteer_name,
        status: "appointed",
        appointedAt: serverTimestamp(),
        notificationRead: false,
        safetyInstructions: safety || "Follow tactical protocols.",
        suggestedRole: match.suggested_role || "Support Responder",
      });

      await addDoc(collection(db, "notifications"), {
        userId: match.volunteer_id,
        title: "New Volunteer Appointment",
        message: `You have been appointed for ${task.title} by ${userProfile.name}`,
        type: "appointment",
        taskId: taskId,
        assignmentId: assignmentRef.id,
        read: false,
        createdAt: serverTimestamp(),
      });

      await updateDoc(doc(db, "tasks", taskId), {
        status: "Assigned"
      });

      await updateDoc(doc(db, "volunteers", match.volunteer_id), {
        currentStatus: "Assigned"
      });

      await addDoc(collection(db, "emailQueue"), {
        to: match.volunteer_email || "",
        subject: "New Volunteer Appointment - VolunteerIQ",
        body: `Hello ${match.volunteer_name},\n\nYou have been appointed for the task: ${task.title} by ${userProfile.name}.\n\nPlease check your dashboard for details and safety instructions.\n\nStay safe!`,
        status: "pending",
        createdAt: serverTimestamp()
      });

      toast.success(`${match.volunteer_name} appointed successfully!`);
      navigate("/ngo/dashboard");
    } catch (err) {
      console.error("Assignment failure:", err);
      handleFirestoreError(err, OperationType.CREATE, "assignments");
    } finally {
      setAssigningId(null);
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success("Link copied to clipboard!");
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return "bg-brand-safety";
    if (score >= 70) return "bg-brand-blue";
    if (score >= 50) return "bg-brand-red";
    return "bg-slate-700";
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bento-card text-center max-w-sm">
           <div className="w-16 h-16 rounded-2xl bg-brand-blue flex items-center justify-center mx-auto mb-6 text-white shadow-xl shadow-brand-blue/20">
              <ShieldAlert size={32} />
           </div>
           <h2 className="text-2xl font-bold mb-4 font-display">Command Access Restricted</h2>
           <p className="text-slate-400 mb-8">Please authenticate to view mission-critical matching data.</p>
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

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <motion.div
           animate={{ rotate: 360 }}
           transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
           className="w-20 h-20 rounded-3xl bg-brand-blue/20 flex items-center justify-center mb-10 shadow-2xl relative"
        >
           <Sparkles className="text-brand-blue h-10 w-10 animate-pulse" />
           <div className="absolute inset-0 rounded-3xl border-2 border-brand-blue/30 scale-125 animate-ping opacity-20" />
        </motion.div>
        <h2 className="text-4xl font-display font-black mb-3 tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-brand-blue to-brand-green">AI RESPONDER ANALYSIS</h2>
        <p className="text-slate-500 max-w-sm text-center text-sm uppercase tracking-widest font-bold">Matching skills, location, and experience for optimal survival impact.</p>
        <div className="mt-12 w-80 h-1 bg-slate-800 rounded-full overflow-hidden">
           <motion.div
             initial={{ x: "-100%" }}
             animate={{ x: "0%" }}
             transition={{ duration: 15, ease: "easeOut" }}
             className="h-full bg-brand-blue shadow-[0_0_15px_rgba(59,130,246,0.5)]"
           />
        </div>
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <div className="bento-card text-center max-w-md">
          <div className="w-16 h-16 rounded-full bg-brand-red/10 flex items-center justify-center mx-auto mb-6 text-brand-red">
             <ShieldAlert size={32} />
          </div>
          <h2 className="text-2xl font-display font-bold mb-4 tracking-tight uppercase">Critical System Error</h2>
          <p className="text-slate-400 mb-8">{error || "Connection timed out."}</p>
          <Link to="/command-center" className="inline-block bg-white/5 border border-white/10 px-8 py-3 rounded-2xl font-bold hover:bg-white/10 transition-all">
             Return to Command Center
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-10">
         <Link to="/command-center" className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-bold uppercase tracking-widest text-xs py-2">
            <ArrowLeft size={16} /> Back to Command center
         </Link>
         <button
           onClick={handleShare}
           className="flex items-center gap-2 text-slate-300 bg-white/5 px-4 py-2 rounded-xl border border-white/10 hover:bg-white/10 transition-all text-xs font-bold uppercase tracking-widest"
         >
            <Share2 size={16} /> Export Intelligence
         </button>
      </div>

      <div className="grid grid-cols-12 gap-8 mb-12">
        <div className="col-span-12 lg:col-span-8 bento-card bento-gradient p-10 relative overflow-hidden">
           <div className="absolute top-0 right-0 p-10 opacity-5">
              <Zap size={150} />
           </div>
           <div className="flex items-center gap-3 mb-6">
              <span className="px-3 py-1 bg-brand-red/20 text-brand-red rounded-lg text-[10px] font-black uppercase tracking-widest border border-brand-red/30">
                 ACTIVE DEPLOYMENT: {task.urgency}
              </span>
           </div>
           <h1 className="text-5xl font-black font-display mb-4 tracking-tight leading-tight uppercase">{task.title}</h1>
           <div className="flex flex-wrap gap-6 mt-8">
              <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-white/5 border border-white/5">
                 <MapPin className="text-brand-blue h-4 w-4" />
                 <span className="text-sm font-bold text-slate-300">{task.location}</span>
              </div>
              <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-white/5 border border-white/5">
                 <ShieldAlert className="text-brand-red h-4 w-4" />
                 <span className="text-sm font-bold text-slate-300">{task.crisisType}</span>
              </div>
           </div>
        </div>

        <div className="col-span-12 lg:col-span-4 bento-card bg-slate-900 flex flex-col justify-between p-10">
           <h3 className="text-lg font-black font-display uppercase tracking-widest mb-6">Required Capabilities</h3>
           <div className="flex flex-wrap gap-2">
              {task.skillsRequired.map((skill: string) => (
                <span key={skill} className="px-3 py-1.5 rounded-lg bg-brand-blue/10 border border-brand-blue/20 text-brand-blue text-[10px] font-black uppercase">
                  {skill}
                </span>
              ))}
           </div>
           <div className="mt-10 pt-10 border-t border-white/5">
              <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mb-2">Operation Status</p>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-brand-safety animate-pulse" />
                <span className="text-sm font-bold text-brand-safety uppercase">System Online</span>
              </div>
           </div>
        </div>
      </div>

      <div className="flex items-center gap-4 mb-10 px-2">
         <Sparkles className="text-brand-blue h-8 w-8" />
         <div>
            <h2 className="text-3xl font-black font-display tracking-tight uppercase">Responder Intelligence</h2>
            <p className="text-sm text-slate-500 font-bold uppercase tracking-widest">Top AI-vetted matches based on mission parameters</p>
         </div>
      </div>

      {/* Match Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
         {matches.length === 0 ? (
           <div className="col-span-12 py-20 text-center bento-card bg-slate-900 border-white/5">
              <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-6 text-slate-600">
                 <UserCheck size={32} />
              </div>
              <h3 className="text-xl font-black font-display uppercase tracking-tight mb-2">No active responders found</h3>
              <p className="text-slate-500 text-sm font-bold uppercase tracking-widest max-w-xs mx-auto">
                 Deployment failure. Ask volunteers to activate their responder profile in the Tactical Dashboard.
              </p>
           </div>
         ) : (
           matches.map((match, idx) => (
            <motion.div
              key={match.volunteer_id + idx}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.1 }}
              className="bento-card bento-gradient p-8 flex flex-col group relative overflow-hidden"
            >
               <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-all">
                 <ShieldCheck size={100} />
               </div>

               <div className="flex-grow">
                  <div className="flex items-center justify-between mb-8">
                     <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-brand-blue font-black text-2xl shadow-xl">
                        {match.volunteer_name.charAt(0)}
                     </div>
                     <div className="text-right">
                        <span className={cn(
                          "text-xl font-black tracking-tight",
                          match.match_score >= 85 ? "text-brand-safety" : "text-brand-blue"
                        )}>
                           {match.match_score}%
                        </span>
                        <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Match Tier</p>
                     </div>
                  </div>
                  
                  <h3 className="text-2xl font-black font-display text-white mb-2 tracking-tight uppercase leading-none">{match.volunteer_name}</h3>
                  <p className="text-brand-blue text-[10px] font-black uppercase tracking-widest mb-6">{match.suggested_role}</p>

                  <div className="space-y-4 mb-8">
                     <div className="p-4 rounded-xl bg-white/5 border border-white/5 relative">
                        <span className="absolute -top-2 left-3 px-2 bg-slate-900 text-[8px] font-bold text-slate-500 uppercase tracking-widest">AI REASONING</span>
                        <p className="text-xs text-slate-300 leading-relaxed italic">
                           "{match.reason}"
                        </p>
                     </div>
                     <div className="flex flex-wrap gap-2">
                        {match.matched_skills.slice(0, 3).map(s => (
                          <span key={s} className="text-[9px] font-bold text-slate-400 flex items-center gap-1">
                            <ShieldPlus size={10} className="text-brand-safety" /> {s}
                          </span>
                        ))}
                     </div>
                  </div>
               </div>

               <div className="mt-auto pt-6 border-t border-white/5 space-y-4">
                  <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                     <motion.div
                       initial={{ width: 0 }}
                       animate={{ width: `${match.match_score}%` }}
                       transition={{ duration: 1, delay: idx * 0.1 + 0.3 }}
                       className={cn("h-full", getScoreColor(match.match_score))}
                     />
                  </div>
                  <button
                     disabled={assigningId === match.volunteer_id}
                     onClick={() => handleAssign(match)}
                     className={cn(
                       "w-full py-4 rounded-xl text-[10px] font-black tracking-[0.2em] uppercase transition-all flex items-center justify-center gap-2",
                       assigningId === match.volunteer_id 
                         ? "bg-slate-700 text-slate-400"
                         : "bg-brand-blue hover:bg-blue-400 text-slate-900"
                     )}
                  >
                     {assigningId === match.volunteer_id ? (
                       <div className="w-4 h-4 border-2 border-slate-500 border-t-slate-300 rounded-full animate-spin" />
                     ) : <UserCheck size={14} />}
                     {assigningId === match.volunteer_id ? "DEPLOYING..." : "DEPLOY RESPONDER"}
                  </button>
               </div>
            </motion.div>
          )))}
      </div>
    </div>
  );
}

function ShieldPlus({ size, className }: { size: number, className: string }) {
  return <Briefcase size={size} className={className} />;
}
