'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { ModeToggle } from '@/components/mode-toggle';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';

export default function AuthPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedJudge, setSelectedJudge] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleSelectJudge = (judgeEmail: string) => {
    setSelectedJudge(judgeEmail);
    setEmail(judgeEmail);
    setPassword('judgepassword123'); // Demo password
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${location.origin}/auth/callback`,
      },
    });

    if (error) {
      setError(error.message);
    } else {
      setMessage('Check your email for the confirmation link.');
    }
    setLoading(false);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
    } else {
      router.push('/dashboard');
      router.refresh();
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex bg-background overflow-hidden font-sans">
      {/* Left Side: Branding & Image */}
      <div 
        className="hidden lg:flex lg:w-1/2 relative p-12 flex-col justify-between overflow-hidden bg-primary"
      >
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-40 mix-blend-overlay" 
          style={{ backgroundImage: 'url(/auth-bg.png)' }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-primary/80 via-primary/40 to-transparent" />
        
        <div className="relative z-10 flex items-center gap-2 group">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-primary font-black text-xl shadow-lg group-hover:rotate-6 transition-transform">
            I
          </div>
          <span className="text-2xl font-bold tracking-tight text-white">Inquest</span>
        </div>

        <div className="relative z-10 space-y-6 max-w-xl">
          <h1 className="text-5xl font-black text-white leading-[1.1] tracking-tight">
            Every failure has a <span className="text-white/70 italic underline decoration-white/20 underline-offset-8">story</span> to tell.
          </h1>
          <p className="text-lg text-white/80 leading-relaxed font-medium">
            Stop guessing why your projects failed. Our advanced forensic agent extracts root causes, correlates codebase patterns, and builds comprehensive post-mortems in minutes.
          </p>
          <div className="flex items-center gap-4 pt-4">
            <div className="flex -space-x-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="w-10 h-10 rounded-full border-2 border-primary bg-white/20 backdrop-blur-md flex items-center justify-center text-[10px] font-bold text-white">
                  {String.fromCharCode(64 + i)}
                </div>
              ))}
            </div>
            <p className="text-sm text-white/60 font-medium">Trusted by 100+ dev teams</p>
          </div>
        </div>

        <div className="relative z-10 text-white/40 text-xs font-bold tracking-widest uppercase">
          © 2026 Inquest Labs • Forensic Project Analysis
        </div>
      </div>

      {/* Right Side: Auth Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 md:p-12 bg-background relative">
        {/* Subtle background pattern for right side */}
        <div className="absolute inset-0 opacity-[0.02] pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, black 1px, transparent 0)', backgroundSize: '24px 24px' }} />
        
        {/* Theme Toggle */}
        <div className="absolute top-6 right-6 z-50">
          <ModeToggle />
        </div>

        <div className="w-full max-w-[400px] space-y-8 relative z-10">
          <div className="text-center lg:text-left space-y-2">
            <div className="lg:hidden flex items-center justify-center gap-2 mb-6">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white font-black text-sm">
                I
              </div>
              <span className="text-xl font-bold tracking-tight text-foreground">Inquest</span>
            </div>
            <h2 className="text-3xl font-black tracking-tight text-foreground">Welcome Back</h2>
            <p className="text-muted-foreground font-medium">
              Start your next investigation below.
            </p>
          </div>

          <div className="bg-primary/5 border-2 border-primary/20 rounded-2xl p-5 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
              <ShieldCheck className="h-12 w-12 text-primary" />
            </div>
            <div className="flex items-start gap-4 relative z-10">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0 shadow-lg shadow-primary/20">
                <AlertCircle className="h-5 w-5 text-white" />
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">Judge's Notice</p>
                <p className="text-[12px] font-bold text-foreground leading-snug">
                  Don't swipe away! Use the <span className="text-primary underline underline-offset-2">Quick Access</span> accounts below to explore without credentials.
                </p>
              </div>
            </div>
          </div>

          {error && (
            <Alert variant="destructive" className="rounded-xl border-2">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle className="font-bold">Error</AlertTitle>
              <AlertDescription className="text-xs">{error}</AlertDescription>
            </Alert>
          )}

          {message && (
            <Alert className="rounded-xl border-primary/20 bg-primary/5 text-primary border-2">
              <CheckCircle2 className="h-4 w-4" />
              <AlertTitle className="font-bold">Success</AlertTitle>
              <AlertDescription className="text-xs">{message}</AlertDescription>
            </Alert>
          )}

          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-8 bg-muted/50 p-1 rounded-xl h-12">
              <TabsTrigger value="login" className="rounded-lg font-bold transition-all data-[state=active]:bg-background data-[state=active]:shadow-sm">Login</TabsTrigger>
              <TabsTrigger value="signup" className="rounded-lg font-bold transition-all data-[state=active]:bg-background data-[state=active]:shadow-sm">Register</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <form onSubmit={handleSignIn} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-muted-foreground/70" htmlFor="email">
                    Email Address
                  </label>
                  <div className="relative">
                    <Input
                      id="email"
                      type="email"
                      placeholder="detective@agency.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={selectedJudge !== null}
                      required
                      className="h-12 bg-muted/30 border-muted rounded-xl px-4 focus:ring-primary/20 transition-all font-medium"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-black uppercase tracking-widest text-muted-foreground/70" htmlFor="password">
                      Password
                    </label>
                    <button type="button" className="text-xs font-bold text-primary hover:underline">Forgot?</button>
                  </div>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={selectedJudge !== null}
                    required
                    className="h-12 bg-muted/30 border-muted rounded-xl px-4 focus:ring-primary/20 transition-all font-medium"
                  />
                </div>
                <Button type="submit" className="w-full h-12 rounded-xl text-sm font-black uppercase tracking-widest shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all" disabled={loading}>
                  {loading ? 'Processing...' : (selectedJudge ? `Identify as ${selectedJudge === 'judge1@inquest.demo' ? 'Judge 1' : 'Judge 2'}` : 'Start Investigation')}
                </Button>
              </form>

              <div className="relative my-10">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-muted" />
                </div>
                <div className="relative flex justify-center text-[10px] uppercase font-black tracking-[0.2em]">
                  <span className="bg-background px-4 text-muted-foreground/50">Quick Access</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Button 
                  variant="outline" 
                  size="lg" 
                  onClick={() => handleSelectJudge('judge1@inquest.demo')}
                  className={`h-14 rounded-xl border-2 transition-all font-bold ${selectedJudge === 'judge1@inquest.demo' ? 'border-primary bg-primary/5 text-primary' : 'hover:border-primary/50'}`}
                >
                  Judge 1
                </Button>
                <Button 
                  variant="outline" 
                  size="lg" 
                  onClick={() => handleSelectJudge('judge2@inquest.demo')}
                  className={`h-14 rounded-xl border-2 transition-all font-bold ${selectedJudge === 'judge2@inquest.demo' ? 'border-primary bg-primary/5 text-primary' : 'hover:border-primary/50'}`}
                >
                  Judge 2
                </Button>
              </div>
              
              {selectedJudge && (
                <Button 
                  variant="link" 
                  size="sm" 
                  onClick={() => { setSelectedJudge(null); setEmail(''); setPassword(''); }}
                  className="w-full mt-4 text-xs font-bold text-muted-foreground hover:text-primary transition-colors"
                >
                  Switch to custom login
                </Button>
              )}
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-muted-foreground/70" htmlFor="signup-email">
                    Email Address
                  </label>
                  <Input
                    id="signup-email"
                    type="email"
                    placeholder="detective@agency.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="h-12 bg-muted/30 border-muted rounded-xl px-4 focus:ring-primary/20 transition-all font-medium"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-muted-foreground/70" htmlFor="signup-password">
                    Password
                  </label>
                  <Input
                    id="signup-password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-12 bg-muted/30 border-muted rounded-xl px-4 focus:ring-primary/20 transition-all font-medium"
                  />
                </div>
                <Button type="submit" className="w-full h-12 rounded-xl text-sm font-black uppercase tracking-widest shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all" disabled={loading}>
                  {loading ? 'Processing...' : 'Create Account'}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <p className="text-center text-[10px] text-muted-foreground/50 font-bold uppercase tracking-[0.2em] pt-8">
            Secured by Supabase Infrastructure
          </p>
        </div>
      </div>
    </div>
  );
}
