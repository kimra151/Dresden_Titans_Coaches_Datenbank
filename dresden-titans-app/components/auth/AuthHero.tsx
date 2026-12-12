import { ShieldCheck, PlayCircle, ListVideo } from 'lucide-react';

export default function AuthHero() {
  return (
    <div className="hidden lg:flex flex-col justify-between bg-navy text-white p-12 relative overflow-hidden">
      {/* Dekorativer Glow-Effekt */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary opacity-20 blur-3xl rounded-full translate-x-1/3 -translate-y-1/3" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-cyan opacity-10 blur-3xl rounded-full -translate-x-1/3 translate-y-1/3" />

      {/* Logo / Brand */}
      <div className="relative z-10 flex items-center gap-3">
        <div className="w-10 h-10 bg-white/10 backdrop-blur-md rounded-xl flex items-center justify-center border border-white/20">
          <ShieldCheck size={24} className="text-cyan" />
        </div>
        <span className="text-xl font-bold tracking-tight">Coaches Hub</span>
      </div>

      {/* Marketing Copy */}
      <div className="relative z-10 space-y-8 max-w-md">
        <h1 className="text-4xl font-bold leading-tight">
          Die interne Wissensdatenbank für das Titans Coaching-Team.
        </h1>
        <p className="text-white/70 text-[15px] leading-relaxed">
          Plane Trainings, teile Drills und bündle das komplette Vereinswissen an einem Ort. Von Mini bis NBBL.
        </p>
        
        <div className="space-y-4 pt-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-cyan">
              <PlayCircle size={18} />
            </div>
            <p className="text-[14px] font-medium text-white/90">Über 340 kuratierte Drills & Clinics</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-cyan">
              <ListVideo size={18} />
            </div>
            <p className="text-[14px] font-medium text-white/90">Intelligenter Trainingsplaner</p>
          </div>
        </div>
      </div>

      <div className="relative z-10 text-[12px] text-white/40">
        © {new Date().getFullYear()} Dresden Titans Basketball · Interner Bereich
      </div>
    </div>
  );
}