import { useState, useEffect } from "react";
import { collection, query, orderBy, limit, getDocs, where, Timestamp, onSnapshot } from "firebase/firestore";
import { db, auth, getUserProfile, UserProfile } from "@/src/lib/firebase";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { motion } from "motion/react";
import { isVolunteerAvailable } from "@/src/lib/volunteerUtils";
import { 
  ShieldAlert, Users, CheckCircle2, AlertTriangle, 
  Search, Filter, Activity, Clock, Map as MapIcon, 
  Send, Zap, Sparkles, TrendingUp, Database, Building2
} from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/src/lib/utils";
import { setDoc, doc, serverTimestamp, addDoc } from "firebase/firestore";
import { toast } from "react-hot-toast";

export default function CommandCenter() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [stats, setStats] = useState({
    active: 0,
    volunteers: 0,
    critical: 0,
    assigned: 0
  });
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);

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

    // 1. Listen to NGO's tasks
    const tasksQ = query(
      collection(db, "tasks"), 
      where("ownerId", "==", user.uid),
      orderBy("createdAt", "desc")
    );
    
    const unsubTasks = onSnapshot(tasksQ, (snap) => {
      const taskList = snap.docs.map(d => ({ id: d.id, ...d.data() } as any));
      setTasks(taskList);
      
      // Calculate Stats
      setStats(prev => ({
        ...prev,
        active: taskList.filter(t => t.status === "Open").length,
        critical: taskList.filter(t => t.urgency === "Critical" || t.priority === "Critical").length,
        assigned: taskList.filter(t => t.status === "Assigned" || t.status === "Completed").length
      }));
      setLoading(false);
    });

    // 2. Fetch Volunteers Count (Active)
    getDocs(collection(db, "volunteers")).then(volSnap => {
      const activeCount = volSnap.docs.filter(d => isVolunteerAvailable(d.data())).length;
      setStats(prev => ({ ...prev, volunteers: activeCount }));
    });

    return () => {
      unsubTasks();
    };
  }, [user]);

  const loadDemoData = async () => {
    if (!user || !profile) return;
    setDemoLoading(true);
    try {
      // Sample Volunteers
      const vols = [
        { id: "demo-vol-1", name: "Dr. Sarah Chen", email: "sarah@med.org", skills: ["Medical", "First Aid"], location: "Sector 4", currentStatus: "Available Now", experienceLevel: "Experienced", languages: ["English", "Mandarin"] },
        { id: "demo-vol-2", name: "Marcus Thorne", email: "marcus@logistics.net", skills: ["Logistics", "Driving"], location: "West Bay", currentStatus: "Available Now", experienceLevel: "Experienced", transportAvailable: true, languages: ["English"] },
        { id: "demo-vol-3", name: "Elena Rodriguez", email: "elena@rescue.io", skills: ["Search & Rescue", "First Aid"], location: "Highlands", currentStatus: "Available Now", experienceLevel: "Intermediate", languages: ["Spanish", "English"] },
      ];

      for (const vol of vols) {
        await setDoc(doc(db, "volunteers", vol.id), { ...vol, createdAt: serverTimestamp() });
      }

      // Sample Tasks for this NGO
      const demoTasks = [
        { 
          title: "Flood Evacuation Support", 
          orgName: profile.name || "UN Relief", 
          crisisType: "Flood", 
          urgency: "Critical", 
          priority: "High",
          location: "Sector 4 Coastal", 
          skillsRequired: ["Search & Rescue", "Logistics"], 
          description: "Urgent evacuation needed for 50+ residents in low-lying areas.", 
          volunteersNeeded: 12,
          requiredLanguages: ["English"],
          requiredResources: ["Boats", "Life Vests"],
          estimatedDuration: "48 hours",
          contactPerson: profile.name,
          phoneNumber: "555-0199",
          ownerId: user.uid 
        },
        { 
          title: "Mobile Medical Clinic", 
          orgName: profile.name, 
          crisisType: "Medical Emergency", 
          urgency: "High", 
          priority: "Medium",
          location: "West Bay Terminal", 
          skillsRequired: ["Medical", "First Aid"], 
          description: "Setting up a temporary triage point for local injuries.", 
          volunteersNeeded: 5,
          requiredLanguages: ["English", "Spanish"],
          requiredResources: ["Medical Kits", "Tents"],
          estimatedDuration: "72 hours",
          contactPerson: profile.name,
          phoneNumber: "555-0142",
          ownerId: user.uid 
        }
      ];

      for (const t of demoTasks) {
        await addDoc(collection(db, "tasks"), { ...t, status: "Open", createdAt: serverTimestamp() });
      }

      toast.success("Tactical environment initialized with recovery assets.");
    } catch (err) {
      console.error(err);
      toast.error("Failed to load demo intelligence.");
    } finally {
      setDemoLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-brand-blue/30 border-t-brand-blue rounded-full animate-spin" />
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Initializing Command Terminal...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8 max-w-[1600px] mx-auto pb-20">
      {/* Top Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black font-display tracking-tight uppercase leading-none mb-2">Crisis Command Center</h1>
          <p className="text-slate-500 font-bold text-xs uppercase tracking-[0.2em] flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-brand-safety animate-pulse" /> Global Response Network Online
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={loadDemoData}
            disabled={demoLoading}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all text-xs font-bold uppercase tracking-widest disabled:opacity-50"
          >
            {demoLoading ? <div className="w-3 h-3 border-2 border-slate-500 border-t-slate-300 rounded-full animate-spin" /> : <Database size={14} />}
            {demoLoading ? "Initializing..." : "Load Demo Assets"}
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all text-xs font-bold uppercase tracking-widest">
            <Filter size={14} /> Systems Filter
          </button>
          <Link to="/org/post-task" className="flex items-center gap-2 px-6 py-3 bg-brand-blue text-slate-900 rounded-xl font-black text-xs uppercase tracking-widest shadow-xl shadow-brand-blue/20 hover:scale-105 transition-all">
            <Send size={16} fill="currentColor" /> Deploy New Mission
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          label="Active Crisis Tasks" 
          value={stats.active} 
          icon={<Zap className="text-brand-blue" />} 
          trend="+12% from last 24h"
          color="blue"
        />
        <StatCard 
          label="Ready Responders" 
          value={stats.volunteers} 
          icon={<Users className="text-brand-green" />} 
          trend="84/100 Node capacity"
          color="green"
        />
        <StatCard 
          label="Critical Failures" 
          value={stats.critical} 
          icon={<ShieldAlert className="text-brand-red" />} 
          trend="Immediate Action Required"
          color="red"
        />
        <StatCard 
          label="Total Assigned" 
          value={stats.assigned} 
          icon={<CheckCircle2 className="text-brand-safety" />} 
          trend="92% Resource efficiency"
          color="safety"
        />
      </div>

      <div className="grid grid-cols-12 gap-8">
        {/* Main Task Feed */}
        <div className="col-span-12 lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-xl font-black font-display uppercase tracking-widest">Active Mission Stream</h2>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mr-2">Sort by:</span>
              <button className="text-[10px] font-black text-brand-blue uppercase border-b-2 border-brand-blue pb-0.5">Priority</button>
              <button className="text-[10px] font-black text-slate-500 uppercase hover:text-slate-300 transition-colors">Recency</button>
            </div>
          </div>
          
          <div className="space-y-4">
            {tasks.length === 0 ? (
              <div className="bento-card text-center py-20 flex flex-col items-center">
                 <Search size={48} className="text-slate-700 mb-4" />
                 <p className="text-slate-500 font-bold uppercase tracking-widest">No active deployments found.</p>
              </div>
            ) : (
              tasks.map((task, idx) => (
                <motion.div 
                  key={task.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="bento-card group hover:border-brand-blue/30 transition-all cursor-pointer relative overflow-hidden"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-6">
                      <div className={cn(
                        "w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg",
                        task.urgency === "Critical" ? "bg-brand-red/20 text-brand-red" : "bg-brand-blue/10 text-brand-blue"
                      )}>
                        {task.crisisType === "Flood" ? <Activity size={24} /> : <Zap size={24} />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={cn(
                            "px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest",
                            task.urgency === "Critical" ? "bg-brand-red text-white" : "bg-slate-800 text-slate-400"
                          )}>
                            {task.urgency || "STANDARD"}
                          </span>
                          <span className="text-xs font-bold text-slate-500 flex items-center gap-1 uppercase tracking-tighter">
                            <Clock size={10} /> {task.createdAt?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <h3 className="text-lg font-black font-display uppercase tracking-tight leading-none group-hover:text-brand-blue transition-colors">
                          {task.title}
                        </h3>
                        <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">
                          Managed by: <span className="text-slate-300">{task.orgName}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                       <div className="hidden lg:flex flex-col items-end">
                          <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Impact Level</p>
                          <div className="flex gap-1">
                             {[1,2,3,4,5].map(i => (
                               <div key={i} className={cn("w-3 h-1 rounded-full", i <= 3 ? "bg-brand-blue" : "bg-slate-800")} />
                             ))}
                          </div>
                       </div>
                       <Link 
                        to={task.status === "Assigned" ? `/volunteer/dashboard` : `/matches/${task.id}`}
                        className={cn(
                          "px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                          task.status === "Assigned" 
                            ? "bg-brand-safety text-slate-900"
                            : "bg-white/5 border border-white/10 hover:bg-brand-blue hover:text-slate-900 hover:border-brand-blue"
                        )}
                       >
                         {task.status === "Assigned" ? "DEPLOYED" : "RUN AI MATCHING"}
                       </Link>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="col-span-12 lg:col-span-4 space-y-8">
           {/* AI Insight Panel */}
           <div className="bento-card bg-brand-blue/5 border-brand-blue/20 overflow-hidden relative">
              <div className="absolute -right-4 -top-4 opacity-5">
                 <Sparkles size={120} className="text-brand-blue" />
              </div>
              <h3 className="text-sm font-black font-display uppercase tracking-[0.2em] text-brand-blue flex items-center gap-2 mb-6">
                <Sparkles size={16} /> AI Tactical Brief
              </h3>
              <div className="space-y-4">
                 <div className="p-4 rounded-xl bg-slate-900/50 border border-brand-blue/10 relative">
                    <p className="text-xs text-slate-300 leading-relaxed italic">
                      "Crisis saturation is increasing in {tasks[0]?.location || 'coastal zones'}. Suggest prioritized deployment of volunteers with Logistics and Medical certifications to the {tasks[0]?.title || 'active sectors'}."
                    </p>
                 </div>
                 <div className="flex items-center justify-between px-2">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Confidence Rating</span>
                    <span className="text-[10px] font-black text-brand-safety uppercase tracking-widest underline decoration-brand-safety/50">94.8% Vetted</span>
                 </div>
              </div>
           </div>

           {/* Resource Health */}
           <div className="bento-card bg-slate-900 border-white/5">
              <h3 className="text-sm font-black font-display uppercase tracking-[0.2em] flex items-center gap-2 mb-8">
                <TrendingUp size={16} className="text-brand-green" /> Resource Efficiency
              </h3>
              <div className="space-y-6">
                 <ResourceBar label="Medical Units" value={78} color="red" />
                 <ResourceBar label="Logistics Nodes" value={42} color="blue" />
                 <ResourceBar label="Shelter Capacity" value={91} color="green" />
              </div>
              <div className="mt-10 pt-10 border-t border-white/5">
                 <button className="w-full py-3 bg-white/5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all">
                    System Health Diagnostics
                 </button>
              </div>
           </div>

           {/* Active Alert */}
           <div className="bento-card bento-gradient p-0 overflow-hidden">
              <div className="bg-brand-red p-4 flex items-center gap-3">
                 <ShieldAlert className="text-white h-5 w-5 animate-bounce" />
                 <h4 className="text-white font-black text-xs uppercase tracking-widest">Critical Alert Broadcast</h4>
              </div>
              <div className="p-6">
                 <p className="text-[11px] text-slate-300 font-medium leading-relaxed mb-4">
                   Weather conditions deteriorating in Sector 7G. All unassigned responders should await secondary tactical briefing.
                 </p>
                 <div className="flex items-center gap-2 text-[9px] font-black text-brand-red uppercase tracking-widest">
                    <Clock size={10} /> 4 MINS AGO
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, trend, color }: any) {
  const colors: any = {
    blue: "text-brand-blue",
    green: "text-brand-green",
    red: "text-brand-red",
    safety: "text-brand-safety"
  };
  
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bento-card flex flex-col justify-between h-[180px]"
    >
      <div className="flex items-center justify-between mb-4">
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{label}</span>
        <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
          {icon}
        </div>
      </div>
      <div>
        <h2 className={cn("text-4xl font-black font-display leading-none mb-2", colors[color])}>{value}</h2>
        <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{trend}</p>
      </div>
    </motion.div>
  );
}

function ResourceBar({ label, value, color }: any) {
  const colors: any = {
    blue: "bg-brand-blue",
    green: "bg-brand-green",
    red: "bg-brand-red"
  };
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest">
        <span>{label}</span>
        <span className={cn(value > 80 ? "text-brand-safety" : value > 40 ? "text-brand-blue" : "text-brand-red")}>{value}%</span>
      </div>
      <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          className={cn("h-full", colors[color])}
        />
      </div>
    </div>
  );
}
