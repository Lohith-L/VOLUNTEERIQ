import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { Sparkles, BarChart3, Cloud, CheckCircle2, ArrowRight } from "lucide-react";

export default function LandingPage() {
  const features = [
    {
      title: "AI Matching",
      description: "Our proprietary AI engine analyzes skills and descriptions to find perfect harmony.",
      icon: <Sparkles className="text-brand-blue" />,
    },
    {
      title: "Real-Time Dashboard",
      description: "Monitor tasks, applications, and impact as it happens with live updates.",
      icon: <BarChart3 className="text-brand-green" />,
    },
    {
      title: "Cloud Powered",
      description: "Scalable infrastructure that keeps your data secure and accessible anywhere.",
      icon: <Cloud className="text-brand-blue" />,
    },
  ];

  const steps = [
    "Register as a volunteer or organization in minutes.",
    "Post a detailed task with specific skill requirements.",
    "Our Gemini-powered AI analyzes your needs instantly.",
    "Get a curated list of top-tier matches with reasoning.",
    "Connect and start making a difference immediately.",
  ];

  return (
    <div id="landing-page" className="p-6 space-y-6">
      {/* Hero Section & Stats */}
      <section className="grid grid-cols-12 gap-6 max-w-7xl mx-auto">
        <motion.div
           initial={{ opacity: 0, scale: 0.95 }}
           animate={{ opacity: 1, scale: 1 }}
           className="col-span-12 lg:col-span-8 bento-card bento-gradient min-h-[400px] flex flex-col justify-center"
        >
          <h1 className="text-4xl md:text-6xl font-bold leading-tight mb-6 tracking-tight">
            Match Volunteers to Tasks <br/>
            <span className="text-brand-blue">Instantly with AI.</span>
          </h1>
          <p className="text-slate-500 max-w-xl text-lg leading-relaxed mb-8">
            VolunteerIQ uses Google Gemini AI to analyze skills and urgency, delivering the perfect 1:1 match for every resource request.
          </p>
          <div className="flex gap-4">
             <Link to="/org/post-task" className="px-6 py-3 bg-brand-blue text-white rounded-full font-bold hover:shadow-lg transition-all">
               Post a Task
             </Link>
             <Link to="/volunteer/register" className="px-6 py-3 bg-white text-brand-navy border border-slate-200 rounded-full font-bold hover:bg-slate-50 transition-all">
               Join Now
             </Link>
          </div>
        </motion.div>

        <div className="col-span-12 lg:col-span-4 bento-card bg-brand-navy text-white flex flex-col justify-between shadow-2xl relative overflow-hidden">
          <div className="relative z-10">
            <p className="text-xs font-semibold uppercase tracking-widest opacity-60 mb-1">Live Analytics</p>
            <h3 className="text-4xl font-bold">1,284</h3>
            <p className="text-sm opacity-80 mt-1">Active matches this month</p>
          </div>
          <div className="mt-8 flex gap-1 items-end h-24">
            <motion.div initial={{ height: 0 }} animate={{ height: '40%' }} className="w-full bg-brand-blue rounded-t-sm" />
            <motion.div initial={{ height: 0 }} animate={{ height: '70%' }} className="w-full bg-brand-blue rounded-t-sm" />
            <motion.div initial={{ height: 0 }} animate={{ height: '55%' }} className="w-full bg-brand-blue rounded-t-sm" />
            <motion.div initial={{ height: 0 }} animate={{ height: '90%' }} className="w-full bg-brand-blue rounded-t-sm" />
            <motion.div initial={{ height: 0 }} animate={{ height: '60%' }} className="w-full bg-brand-blue rounded-t-sm" />
            <motion.div initial={{ height: 0 }} animate={{ height: '100%' }} className="w-full bg-brand-green rounded-t-sm" />
          </div>
          <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-white opacity-5 rounded-full" />
        </div>
      </section>

      {/* Feature Bento Grid */}
      <section className="grid grid-cols-12 gap-6 max-w-7xl mx-auto">
        <div className="col-span-12 md:col-span-4 bento-card">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center mb-6">
            <Sparkles className="text-brand-blue h-6 w-6" />
          </div>
          <h3 className="text-xl font-bold mb-4">Precision Matching</h3>
          <p className="text-slate-500 text-sm leading-relaxed">
            AI-driven analysis of bios and skill sets ensures high-quality synergy between volunteers and tasks.
          </p>
        </div>

        <div className="col-span-12 md:col-span-4 bento-card">
          <div className="w-12 h-12 rounded-2xl bg-green-50 flex items-center justify-center mb-6">
            <BarChart3 className="text-brand-green h-6 w-6" />
          </div>
          <h3 className="text-xl font-bold mb-4">Impact Tracking</h3>
          <p className="text-slate-500 text-sm leading-relaxed">
            Measure the success of your community initiatives with built-in analytics and real-time feedback loops.
          </p>
        </div>

        <div className="col-span-12 md:col-span-4 bento-card bg-brand-blue text-white">
          <h3 className="text-xl font-bold mb-6">How It Works</h3>
          <div className="space-y-4">
            {[
              { id: 1, text: "Register your profile." },
              { id: 2, text: "Post a detailed task." },
              { id: 3, text: "AI analyzes matches." },
              { id: 4, text: "Connect & impact." }
            ].map(step => (
              <div key={step.id} className="flex gap-4 items-center">
                <span className="w-6 h-6 flex items-center justify-center rounded-full bg-white/20 font-bold text-[10px]">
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
