import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { doc, updateDoc, serverTimestamp, collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db, auth, signInWithGoogle } from "@/src/lib/firebase";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { motion, AnimatePresence } from "motion/react";
import { Briefcase, Users, Search, MapPin, Clock, LogIn, User, CircleCheck } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { handleFirestoreError, OperationType } from "@/src/lib/firestoreUtils";
import { toast } from "react-hot-toast";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<"tasks" | "volunteers">("tasks");
  const [tasks, setTasks] = useState<any[]>([]);
  const [volunteers, setVolunteers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<FirebaseUser | null>(auth.currentUser);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) {
        setLoading(false);
      }
    });

    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    const qTasks = query(collection(db, "tasks"), orderBy("createdAt", "desc"));
    const unsubTasks = onSnapshot(qTasks, (snapshot) => {
      setTasks(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "tasks");
    });

    const qVolunteers = query(collection(db, "volunteers"), orderBy("createdAt", "desc"));
    const unsubVols = onSnapshot(qVolunteers, (snapshot) => {
      setVolunteers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "volunteers");
    });

    return () => {
      unsubTasks();
      unsubVols();
    };
  }, [user]);

  if (!user) {
    return (
      <div className="min-h-screen bg-bg-main flex items-center justify-center p-4">
        <div className="bento-card text-center max-w-sm">
           <div className="w-16 h-16 rounded-2xl bg-brand-blue/10 flex items-center justify-center mx-auto mb-6 text-brand-blue">
              <Briefcase size={32} />
           </div>
           <h2 className="text-2xl font-bold text-brand-navy mb-4 font-display">Access Denied</h2>
           <p className="text-slate-500 mb-8">Please sign in to view the dashboard and manage community tasks.</p>
           <button
             id="btn-login-dash"
             onClick={async () => {
               try {
                 await signInWithGoogle();
                 toast.success("Welcome back!");
               } catch (e) {
                 toast.error("Sign in failed.");
               }
             }}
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
      <div className="max-w-7xl mx-auto">
        <header className="mb-12 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div>
            <h1 className="text-4xl font-display font-bold text-brand-navy mb-2">Platform Dashboard</h1>
            <p className="text-slate-600">Real-time overview of community activities and needs.</p>
          </div>
          <div className="flex bg-white p-1 rounded-2xl shadow-sm border border-slate-200">
            <button
              onClick={() => setActiveTab("tasks")}
              className={cn(
                "px-6 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2",
                activeTab === "tasks" ? "bg-brand-blue text-white shadow-md shadow-brand-blue/20" : "text-slate-500 hover:text-brand-blue"
              )}
            >
              <Briefcase size={18} />
              Active Tasks
            </button>
            <button
              onClick={() => setActiveTab("volunteers")}
              className={cn(
                "px-6 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2",
                activeTab === "volunteers" ? "bg-brand-blue text-white shadow-md shadow-brand-blue/20" : "text-slate-500 hover:text-brand-blue"
              )}
            >
              <Users size={18} />
              Volunteers
            </button>
          </div>
        </header>

        {loading ? (
          <div className="h-64 flex items-center justify-center">
             <div className="w-12 h-12 border-4 border-slate-200 border-t-brand-blue rounded-full animate-spin" />
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {activeTab === "tasks" && (
              <motion.div
                key="tasks"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="grid grid-cols-1 lg:grid-cols-2 gap-6"
              >
                {tasks.length > 0 ? tasks.map(task => (
                  <div key={task.id} className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100 hover:shadow-md transition-all group relative overflow-hidden bento-gradient">
                    <div className="absolute top-0 right-0 p-6">
                       <span className={cn(
                         "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                         task.urgency === "High" ? "bg-red-50 text-red-600" :
                         task.urgency === "Medium" ? "bg-yellow-50 text-yellow-600" : "bg-blue-50 text-blue-600"
                       )}>
                         {task.urgency} Urgency
                       </span>
                    </div>
                    <div className="mb-6">
                       <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center mb-4 text-brand-blue group-hover:scale-110 transition-transform">
                          <Briefcase size={20} />
                       </div>
                       <h3 className="text-2xl font-bold tracking-tight text-brand-navy group-hover:text-brand-blue transition-colors">{task.title}</h3>
                       <p className="text-brand-blue font-semibold text-sm">{task.orgName}</p>
                    </div>

                    <p className="text-slate-500 text-sm line-clamp-3 mb-8 leading-relaxed">{task.description}</p>

                    <div className="flex flex-wrap gap-6 mb-8">
                       <div className="flex items-center gap-2 text-slate-400 text-xs font-medium">
                          <MapPin size={14} className="text-brand-blue" /> {task.location}
                       </div>
                       <div className="flex items-center gap-2 text-slate-400 text-xs font-medium">
                          <Users size={14} className="text-brand-green" /> {task.volunteersNeeded} needed
                       </div>
                    </div>

                    <div className="flex items-center justify-between pt-6 border-t border-slate-100">
                       <div className="flex flex-wrap gap-2">
                          {task.skillsRequired.slice(0, 2).map((skill: string) => (
                            <span key={skill} className="px-3 py-1 bg-white text-slate-500 text-[10px] font-bold rounded-full border border-slate-100">
                              {skill}
                            </span>
                          ))}
                       </div>
                       <Link
                         to={`/matches/${task.id}`}
                         className="flex items-center gap-2 bg-brand-navy text-white px-5 py-2.5 rounded-full text-xs font-bold hover:bg-brand-blue transition-all shadow-sm"
                       >
                         Find Matches <Search size={14} />
                       </Link>
                    </div>
                  </div>
                )) : (
                  <div className="col-span-full py-12 text-center bg-white rounded-3xl border border-dashed border-slate-300">
                    <Briefcase className="mx-auto text-slate-300 mb-4 h-12 w-12" />
                    <p className="text-slate-500">No active tasks found. Start by posting one!</p>
                  </div>
                )}
              </motion.div>
            )}
            
            {activeTab === "volunteers" && (
              <motion.div
                key="volunteers"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                {volunteers.length > 0 ? volunteers.map(vol => (
                  <div key={vol.id} className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100 group transition-all hover:translate-y-[-4px]">
                    <div className="flex items-center gap-4 mb-8">
                       <div className="w-14 h-14 rounded-2xl bg-brand-blue/5 flex items-center justify-center text-brand-blue">
                          <Users size={28} />
                       </div>
                       <div>
                          <h3 className="text-lg font-bold tracking-tight text-brand-navy">{vol.name}</h3>
                          <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-medium">
                             <MapPin size={12} className="text-brand-blue" /> {vol.location}
                          </div>
                       </div>
                    </div>

                    <div className="mb-8 min-h-[48px]">
                       <p className="text-slate-500 text-xs line-clamp-3 leading-relaxed italic border-l-2 border-brand-green/30 pl-4">
                         "{vol.bio || 'No bio provided.'}"
                       </p>
                    </div>

                    <div className="space-y-6">
                       <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                             <Clock size={14} className="text-brand-green" /> Availability
                          </span>
                          <div className="flex gap-1">
                             {vol.availability.map((day: string) => (
                               <span key={day} className="px-1.5 py-0.5 rounded bg-brand-green/10 text-brand-green">
                                 {day}
                               </span>
                             ))}
                          </div>
                       </div>

                       <div className="pt-6 border-t border-slate-50">
                          <div className="flex flex-wrap gap-2">
                            {vol.skills.map((skill: string) => (
                              <span key={skill} className="px-3 py-1 bg-brand-blue text-white text-[10px] font-bold rounded-full">
                                {skill}
                              </span>
                            ))}
                          </div>
                       </div>
                    </div>
                  </div>
                )) : (
                  <div className="col-span-full py-12 text-center bg-white rounded-3xl border border-dashed border-slate-300">
                    <Users className="mx-auto text-slate-300 mb-4 h-12 w-12" />
                    <p className="text-slate-500">No volunteers registered yet.</p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
