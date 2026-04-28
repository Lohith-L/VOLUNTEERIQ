import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { Sparkles, BarChart3, Cloud, CheckCircle2, ArrowRight, ShieldAlert, Zap, Globe, HeartPulse } from "lucide-react";

export default function LandingPage() {
  const useCases = [
    { title: "Flood Relief", icon: <Cloud className="text-blue-400" /> },
    { title: "Medical Support", icon: <HeartPulse className="text-red-400" /> },
    { title: "Food Distribution", icon: <Zap className="text-brand-safety" /> },
    { title: "Fire Evacuation", icon: <ShieldAlert className="text-orange-500" /> },
    { title: "Shelter Coordination", icon: <Globe className="text-green-400" /> },
  ];

  return (
    <div id="landing-page" className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Hero Section */}
      <section className="grid grid-cols-12 gap-6 pt-12">
        <motion.div
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           className="col-span-12 lg:col-span-8 bento-card bento-gradient min-h-[500px] flex flex-col justify-center relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 p-8">
            <div className="flex gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-[10px] uppercase tracking-widest font-bold text-red-500">Live Crisis Network</span>
            </div>
          </div>

          <h1 className="text-5xl md:text-7xl font-display font-extrabold leading-tight mb-6 tracking-tight">
            AI-Powered <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-blue to-brand-green">Crisis Response.</span>
          </h1>
          <p className="text-slate-400 max-w-xl text-lg leading-relaxed mb-10">
            VolunteerIQ helps NGOs instantly match the right volunteers and resources to urgent tasks using Gemini AI. Every second counts in disaster relief.
          </p>
          <div className="flex flex-wrap gap-4">
             <Link to="/org/post-task" className="px-8 py-4 bg-brand-blue text-white rounded-2xl font-bold hover:scale-105 transition-all flex items-center gap-2">
               Deploy Crisis Task <ArrowRight size={18} />
             </Link>
             <Link to="/volunteer/register" className="px-8 py-4 bg-white/5 border border-white/10 text-white rounded-2xl font-bold hover:bg-white/10 transition-all">
               Join as Responder
             </Link>
          </div>
        </motion.div>

        <div className="col-span-12 lg:col-span-4 space-y-6">
          <div className="bento-card bg-slate-900 border-brand-red/20 shadow-brand-red/5 flex flex-col justify-between h-1/2 relative group">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-brand-red mb-2">Critical Priority</p>
              <h3 className="text-3xl font-bold font-display">Fast Deployment</h3>
              <p className="text-sm text-slate-400 mt-2">AI reduces matching time from hours to seconds.</p>
            </div>
            <div className="mt-8 flex items-center justify-between">
              <div className="flex -space-x-4">
                {[1,2,3,4].map(i => (
                  <div key={i} className="w-10 h-10 rounded-full border-2 border-slate-900 bg-slate-800 flex items-center justify-center text-[10px] font-bold">
                    {i}
                  </div>
                ))}
              </div>
              <span className="text-xs text-brand-green font-bold">+128 Active</span>
            </div>
          </div>

          <div className="bento-card bento-gradient flex flex-col justify-between h-1/2">
            <h3 className="text-xl font-bold font-display">Crisis Scenarios</h3>
            <div className="grid grid-cols-1 gap-3 mt-4">
              {useCases.map((useCase, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5 hover:border-white/10 transition-all">
                  {useCase.icon}
                  <span className="text-xs font-medium">{useCase.title}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Feature Section */}
      <section className="grid grid-cols-12 gap-6">
        <div className="col-span-12 md:col-span-4 bento-card">
          <div className="w-12 h-12 rounded-2xl bg-brand-blue/10 flex items-center justify-center mb-6">
            <Sparkles className="text-brand-blue h-6 w-6" />
          </div>
          <h3 className="text-xl font-bold font-display mb-4">Gemini Insight</h3>
          <p className="text-slate-400 text-sm leading-relaxed">
            Proprietary AI engine ranks responders based on skill, availability, and location proximity for maximum impact.
          </p>
        </div>

        <div className="col-span-12 md:col-span-4 bento-card">
          <div className="w-12 h-12 rounded-2xl bg-brand-green/10 flex items-center justify-center mb-6">
            <BarChart3 className="text-brand-green h-6 w-6" />
          </div>
          <h3 className="text-xl font-bold font-display mb-4">Command Center</h3>
          <p className="text-slate-400 text-sm leading-relaxed">
            Global oversight of every crisis task, assignment, and volunteer status in a unified real-time control room.
          </p>
        </div>

        <div className="col-span-12 md:col-span-4 bento-card bg-brand-blue/10 border-brand-blue/30">
          <h3 className="text-xl font-bold font-display mb-6">Response Lifecycle</h3>
          <div className="space-y-4">
            {[
              { id: 1, text: "Incident detected and posted." },
              { id: 2, text: "AI matching identifies responders." },
              { id: 3, text: "Resources deployed immediately." },
              { id: 4, text: "Impact recorded and verified." }
            ].map(step => (
              <div key={step.id} className="flex gap-4 items-center">
                <span className="w-6 h-6 flex items-center justify-center rounded-full bg-brand-blue text-white font-bold text-[10px]">
                  {step.id}
                </span>
                <p className="text-xs">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
