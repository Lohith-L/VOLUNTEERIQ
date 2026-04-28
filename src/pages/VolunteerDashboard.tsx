import { useState, useEffect } from "react";
import { collection, query, where, getDocs, doc, updateDoc, getDoc, setDoc, orderBy, serverTimestamp, onSnapshot, limit } from "firebase/firestore";
import { db, auth, getUserProfile, UserProfile } from "@/src/lib/firebase";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { motion, AnimatePresence } from "motion/react";
import { isVolunteerAvailable } from "@/src/lib/volunteerUtils";
import { 
  ShieldCheck, Clock, MapPin, Briefcase, 
  CheckCircle2, XCircle, ShieldAlert,
  Calendar, Zap, Sparkles, MessageSquare, ArrowRight,
  TrendingUp, Award, Activity, Bell, BellRing, Check, Info, AlertTriangle, Building2
} from "lucide-react";
import { toast } from "react-hot-toast";
import { cn } from "@/src/lib/utils";
import { handleFirestoreError, OperationType } from "@/src/lib/firestoreUtils";

export default function VolunteerDashboard() {
  const [assignments, setAssignments] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [volunteerDoc, setVolunteerDoc] = useState<any>(null);

  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const userProfile = await getUserProfile(u.uid);
        setProfile(userProfile);
      }
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!user) return;
    
    setLoading(true);

    // 1. Fetch Volunteer Profile
    const volDocRef = doc(db, "volunteers", user.uid);
    const unsubVol = onSnapshot(volDocRef, (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        console.log("Syncing Volunteer Profile (UID:", user.uid, "):", {
          isActive: data.isActive,
          currentStatus: data.currentStatus,
          responderActive: data.responderActive
        });
        setVolunteerDoc(data);
      } else {
        console.warn("No volunteer document found for UID:", user.uid);
      }
    });

    // 2. Real-time Assignments
    const assignmentsQ = query(
      collection(db, "assignments"), 
      where("volunteerId", "==", user.uid),
      orderBy("appointedAt", "desc")
    );
    const unsubAssignments = onSnapshot(assignmentsQ, (snap) => {
      setAssignments(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });

    // 3. Real-time Notifications
    const notificationsQ = query(
      collection(db, "notifications"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc"),
      limit(10)
    );
    const unsubNotifications = onSnapshot(notificationsQ, (snap) => {
      setNotifications(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    return () => {
      unsubVol();
      unsubAssignments();
      unsubNotifications();
    };
  }, [user]);

  const handleUpdateStatus = async (assignment: any, newStatus: string) => {
    try {
      await updateDoc(doc(db, "assignments", assignment.id), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });
      
      // If accepted, update volunteer status
      if (newStatus === "accepted") {
        await updateDoc(doc(db, "volunteers", user!.uid), {
          currentStatus: "On Duty"
        });
        toast.success("Mission Accepted. Protocol Initiated.");
      } else if (newStatus === "rejected") {
        await updateDoc(doc(db, "volunteers", user!.uid), {
          currentStatus: "Available Now"
        });
        toast.success("Mission Terminated.");
      } else if (newStatus === "completed") {
        await updateDoc(doc(db, "volunteers", user!.uid), {
          currentStatus: "Available Now"
        });
        // Also update task status if needed
        await updateDoc(doc(db, "tasks", assignment.taskId), {
          status: "Completed"
        });
        toast.success("Mission Success. Data logged.");
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `assignments/${assignment.id}`);
    }
  };

  const markNotifyRead = async (id: string) => {
    try {
      await updateDoc(doc(db, "notifications", id), { read: true });
    } catch (err) {
      console.error(err);
    }
  };

  const markAllRead = async () => {
    try {
      const unread = notifications.filter(n => !n.read);
      for (const n of unread) {
        await updateDoc(doc(db, "notifications", n.id), { read: true });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleActivate = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const volRef = doc(db, "volunteers", user.uid);
      
      const updateData = {
        status: "Available",
        currentStatus: "Available Now",
        isActive: true,
        responderActive: true,
        availabilityStatus: "available",
        updatedAt: serverTimestamp(),
        uid: user.uid,
        userId: user.uid
      };

      console.log("Activating Responder Profile for:", user.uid);
      
      // Use setDoc with merge instead of updateDoc in case doc doesn't exist
      await setDoc(volRef, updateData, { merge: true });
      
      toast.success("Responder profile activated successfully");
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `volunteers/${user.uid}`);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-brand-green/30 border-t-brand-green rounded-full animate-spin" />
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Syncing Deployment Data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto pb-20">
      {/* Header with Notifications */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex items-center gap-6">
           <div className="w-16 h-16 rounded-2xl bg-brand-green/10 border-2 border-brand-green/20 flex items-center justify-center text-brand-green text-xl font-black relative group shadow-lg">
              {profile?.name?.charAt(0) || "V"}
           </div>
           <div>
              <div className="flex items-center gap-3 mb-1">
                 <span className="px-2 py-0.5 rounded bg-brand-safety text-slate-900 text-[8px] font-black uppercase tracking-widest">
                   {volunteerDoc?.experienceLevel || "Vetted"}
                 </span>
                 <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                    <Activity size={10} /> {volunteerDoc?.currentStatus || "Standby"}
                 </span>
              </div>
              <h1 className="text-3xl font-black font-display tracking-tight uppercase leading-none">{profile?.name}</h1>
              <p className="text-slate-500 font-bold text-[10px] uppercase tracking-widest mt-1">Responder ID: {user?.uid.slice(0, 8)}</p>
           </div>
        </div>

        <div className="flex items-center gap-4 relative">
           <div className="flex gap-3">
              <StatPill label="Impact" value={842} color="green" icon={<TrendingUp size={12} />} />
              <StatPill label="Missions" value={assignments.length} color="blue" icon={<Award size={12} />} />
           </div>

           <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className={cn(
                  "p-3 rounded-xl transition-all relative",
                  unreadCount > 0 ? "bg-brand-red/10 text-brand-red border border-brand-red/20 animate-pulse" : "bg-white/5 text-slate-400 border border-white/10"
                )}
              >
                {unreadCount > 0 ? <BellRing size={20} /> : <Bell size={20} />}
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-brand-red text-white text-[10px] font-black flex items-center justify-center rounded-full border-2 border-slate-950">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {showNotifications && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-4 w-80 bg-slate-900 border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden"
                  >
                    <div className="p-4 bg-slate-950 border-b border-white/5 flex items-center justify-between">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Communication Hub</h4>
                      <button onClick={markAllRead} className="text-[9px] font-black uppercase tracking-widest text-brand-blue hover:underline">Mark all read</button>
                    </div>
                    <div className="max-h-[400px] overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="p-10 text-center text-slate-600 italic text-[10px] uppercase tracking-widest">No unread signals.</div>
                      ) : (
                        notifications.map(n => (
                          <div 
                            key={n.id} 
                            onClick={() => markNotifyRead(n.id)}
                            className={cn(
                              "p-4 border-b border-white/5 hover:bg-white/5 cursor-pointer transition-colors",
                              !n.read && "bg-brand-blue/5 border-l-2 border-l-brand-blue"
                            )}
                          >
                            <p className="text-[10px] font-black text-white mb-1 uppercase tracking-tight">{n.title}</p>
                            <p className="text-[10px] text-slate-400 leading-relaxed font-medium mb-2">{n.message}</p>
                            <span className="text-[8px] text-slate-600 font-bold uppercase tracking-widest">{n.createdAt?.toDate().toLocaleTimeString()}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-8">
        {/* Missions Feed */}
        <div className="col-span-12 lg:col-span-8 space-y-6">
           <div className="flex items-center justify-between px-2">
              <h2 className="text-lg font-black font-display uppercase tracking-widest">Mission Directives</h2>
              <div className="flex items-center gap-4">
                 <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">Sort: Priority</span>
              </div>
           </div>

           <div className="space-y-6">
              {assignments.length === 0 ? (
                <div className="bento-card text-center py-20 bg-slate-900 border-white/5">
                   <Clock size={48} className="text-slate-800 mx-auto mb-4" />
                   <p className="text-slate-500 font-bold uppercase tracking-widest">Awaiting Command directives...</p>
                </div>
              ) : (
                assignments.map((assignment, idx) => (
                  <motion.div 
                    key={assignment.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className={cn(
                      "bento-card border-white/10 group transition-all relative overflow-hidden",
                      assignment.status === "appointed" && "border-brand-blue/30 bg-brand-blue/5"
                    )}
                  >
                    <div className="flex flex-col gap-8">
                       <div className="flex flex-col md:flex-row justify-between gap-6">
                          <div className="flex items-center gap-6">
                             <div className={cn(
                               "w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg",
                               assignment.status === "completed" ? "bg-brand-safety/10 text-brand-safety" : "bg-brand-blue/10 text-brand-blue"
                             )}>
                                {assignment.status === "appointed" ? <BellRing size={24} className="animate-bounce" /> : <Zap size={24} />}
                             </div>
                             <div>
                                <div className="flex items-center gap-3 mb-2">
                                   <StatusBadge status={assignment.status} />
                                   <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                                      <Clock size={10} /> {assignment.appointedAt?.toDate().toLocaleTimeString()}
                                   </span>
                                </div>
                                <h3 className="text-2xl font-black font-display uppercase tracking-tight leading-none group-hover:text-brand-blue transition-colors">{assignment.taskTitle}</h3>
                                <div className="flex items-center gap-2 mt-2">
                                   <Building2 size={12} className="text-slate-500" />
                                   <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{assignment.ngoName}</p>
                                </div>
                             </div>
                          </div>
                          
                          <div className="flex items-center gap-3">
                             {assignment.status === "appointed" && (
                               <div className="flex items-center gap-2">
                                 <button 
                                   onClick={() => handleUpdateStatus(assignment, "accepted")}
                                   className="px-6 py-3 bg-brand-green text-slate-950 rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-all shadow-xl shadow-brand-green/10"
                                 >
                                    Accept Logic
                                 </button>
                                 <button 
                                   onClick={() => handleUpdateStatus(assignment, "rejected")}
                                   className="p-3 bg-white/5 border border-white/10 text-brand-red rounded-xl hover:bg-brand-red/10 transition-all font-black text-[10px]"
                                 >
                                    Decline
                                 </button>
                               </div>
                             )}
                             
                             {assignment.status === "accepted" && (
                               <button 
                                 onClick={() => handleUpdateStatus(assignment, "completed")}
                                 className="px-6 py-3 bg-brand-blue text-slate-950 rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-all shadow-xl shadow-brand-blue/10 flex items-center gap-2"
                               >
                                  Completed <Check size={14} />
                               </button>
                             )}

                             {assignment.status === "completed" && (
                               <div className="flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-safety/10 text-brand-safety border border-brand-safety/20">
                                  <ShieldCheck size={16} />
                                  <span className="text-[10px] font-black uppercase tracking-widest">Debrief Ready</span>
                               </div>
                             )}
                          </div>
                       </div>

                       {/* Insights */}
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="p-6 rounded-2xl bg-brand-blue/5 border border-brand-blue/10 relative">
                             <h4 className="text-[9px] font-black text-brand-blue uppercase tracking-widest mb-4 flex items-center gap-2">
                                <MessageSquare size={12} /> AI Strategy Card
                             </h4>
                             <p className="text-[10px] text-slate-400 leading-relaxed font-medium italic">
                                {assignment.safetyInstructions || "Synchronizing with command terminal for tactical briefing..."}
                             </p>
                          </div>
                          
                          <div className="p-6 rounded-2xl bg-white/5 border border-white/5 flex flex-col justify-between">
                             <div className="flex items-center justify-between mb-4">
                                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Tactical Role</span>
                                <span className="text-[9px] font-black text-brand-blue uppercase tracking-widest">{assignment.suggestedRole}</span>
                             </div>
                             <div className="space-y-4 pt-4 border-t border-white/5">
                                <div className="flex items-center justify-between">
                                   <div className="flex items-center gap-2 text-slate-500">
                                      <MapPin size={12} />
                                      <span className="text-[10px] font-bold uppercase tracking-widest">Sector Active</span>
                                   </div>
                                   <button className="text-[10px] font-black text-brand-blue uppercase hover:underline">View Intel</button>
                                </div>
                             </div>
                          </div>
                       </div>
                    </div>
                  </motion.div>
                ))
              )}
           </div>
        </div>

        {/* Sidebar Tactical */}
        <div className="col-span-12 lg:col-span-4 space-y-8">
           <div className="bento-card bg-slate-900 border-white/5 p-8 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-8 opacity-5">
                 <ShieldCheck size={120} className="text-brand-green" />
              </div>
              <h3 className="text-sm font-black font-display uppercase tracking-[0.2em] mb-8">Capability Status</h3>
              <div className="space-y-6">
                 <CapabilityMeter label="Tactical Awareness" value={92} />
                 <CapabilityMeter label="Field Reliability" value={84} />
                 <CapabilityMeter label="Sync Latency" value={14} invert />
              </div>
              <div className="mt-10 pt-10 border-t border-white/5 space-y-4">
                 {!isVolunteerAvailable(volunteerDoc) ? (
                   <button 
                     onClick={handleActivate}
                     className="w-full py-4 bg-brand-blue text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-brand-blue/20 hover:scale-105 transition-all flex items-center justify-center gap-2"
                   >
                     <Zap size={14} /> Activate Responder Profile
                   </button>
                 ) : (
                   <div className="w-full py-4 bg-brand-green/10 border border-brand-green/20 text-brand-green rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2">
                     <ShieldCheck size={14} /> Responder Active
                   </div>
                 )}
                 <button className="w-full py-4 bg-white/5 border border-white/10 text-slate-400 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all">
                    Sync Certifications
                 </button>
              </div>
           </div>

           <div className="bento-card bento-gradient p-0 overflow-hidden">
               <div className="bg-brand-red p-4 flex items-center gap-3">
                  <AlertTriangle className="text-white h-4 w-4" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-white">Critical Broadast</span>
               </div>
               <div className="p-8">
                  <p className="text-[10px] text-slate-300 font-medium leading-relaxed mb-6">
                    Crisis saturation detected in Sector 3. Local nodes are operating at 120% capacity. Respond only to verified directives.
                  </p>
                  <div className="flex items-center justify-between">
                     <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">3 MINS AGO</span>
                     <span className="text-[8px] font-black text-white px-2 py-0.5 bg-brand-red rounded uppercase tracking-widest shadow-lg">Live Signal</span>
                  </div>
               </div>
           </div>
        </div>
      </div>
    </div>
  );
}

function StatPill({ label, value, color, icon }: any) {
  const colors: any = {
    blue: "text-brand-blue bg-brand-blue/5 border-brand-blue/10",
    green: "text-brand-green bg-brand-green/5 border-brand-green/10",
  };
  return (
    <div className={cn("px-4 py-2 rounded-xl border flex items-center gap-3 shadow-lg", colors[color])}>
      <div className="p-1.5 rounded-lg bg-black/20">{icon}</div>
      <div>
        <div className="text-[8px] font-black uppercase tracking-widest opacity-60 leading-none mb-1">{label}</div>
        <div className="text-sm font-black leading-none">{value}</div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const configs: any = {
    appointed: { label: "Appointed", class: "bg-brand-blue text-slate-950" },
    accepted: { label: "On Duty", class: "bg-brand-green text-slate-950" },
    rejected: { label: "Rejected", class: "bg-brand-red text-white" },
    completed: { label: "Vetted", class: "bg-brand-safety text-slate-950" },
  };
  const config = configs[status] || { label: status, class: "bg-slate-800 text-slate-400" };
  return (
    <span className={cn("px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-[0.2em] shadow-sm", config.class)}>
      {config.label}
    </span>
  );
}

function CapabilityMeter({ label, value, invert }: any) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[9px] font-black uppercase tracking-widest">
        <span className="text-slate-500">{label}</span>
        <span className={cn(invert ? "text-brand-red" : "text-brand-green")}>{value}%</span>
      </div>
      <div className="h-1 w-full bg-slate-950 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          className={cn("h-full shadow-lg", invert ? "bg-brand-red shadow-brand-red/50" : "bg-brand-green shadow-brand-green/50")}
        />
      </div>
    </div>
  );
}
