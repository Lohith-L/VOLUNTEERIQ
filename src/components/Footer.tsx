import { Link } from "react-router-dom";
import { HandHelping, Github, Twitter, Linkedin } from "lucide-react";

export default function Footer() {
  return (
    <footer id="footer" className="bg-brand-navy text-slate-300 py-12 px-4 border-top border-slate-800">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12">
        <div className="col-span-1 md:col-span-1">
          <Link to="/" className="flex items-center gap-2 mb-6">
            <HandHelping className="text-brand-blue h-8 w-8" />
            <span className="font-display font-bold text-2xl text-white">VolunteerIQ</span>
          </Link>
          <p className="text-sm leading-relaxed mb-6">
            Bridging the gap between passion and purpose through intelligent AI matching.
          </p>
          <div className="flex gap-4">
            <Twitter className="h-5 w-5 hover:text-brand-blue cursor-pointer transition-colors" />
            <Github className="h-5 w-5 hover:text-brand-blue cursor-pointer transition-colors" />
            <Linkedin className="h-5 w-5 hover:text-brand-blue cursor-pointer transition-colors" />
          </div>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-6 uppercase text-xs tracking-widest">Platform</h4>
          <ul className="space-y-4 text-sm">
            <li><Link to="/dashboard" className="hover:text-white transition-colors">Dashboard</Link></li>
            <li><Link to="/org/post-task" className="hover:text-white transition-colors">Post a Task</Link></li>
            <li><Link to="/volunteer/register" className="hover:text-white transition-colors">Volunteer Search</Link></li>
            <li><Link to="/" className="hover:text-white transition-colors">How it Works</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-6 uppercase text-xs tracking-widest">Resources</h4>
          <ul className="space-y-4 text-sm">
            <li><a href="#" className="hover:text-white transition-colors">Success Stories</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Guidelines</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-6 uppercase text-xs tracking-widest">Contact</h4>
          <ul className="space-y-4 text-sm">
            <li>support@volunteeriq.ai</li>
            <li>San Francisco, CA</li>
            <li>+1 (555) 000-0000</li>
          </ul>
        </div>
      </div>
      <div className="max-w-7xl mx-auto mt-12 pt-8 border-top border-slate-800 text-center text-xs">
        © {new Date().getFullYear()} VolunteerIQ. All rights reserved. Built with Gemini AI.
      </div>
    </footer>
  );
}
