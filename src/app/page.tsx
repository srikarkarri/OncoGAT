import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Target, Microscope, BrainCircuit, FileText, ShieldCheck } from 'lucide-react';
import Image from 'next/image';

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 max-w-screen-2xl items-center">
          <Link href="/" className="flex items-center space-x-2 font-headline text-xl font-semibold">
            <Target className="h-7 w-7 text-primary" />
            <span>OncoPrecisionAI</span>
          </Link>
          <nav className="flex flex-1 items-center justify-end space-x-4">
            <Button variant="ghost" asChild>
              <Link href="/login">Login</Link>
            </Button>
            <Button asChild>
              <Link href="/register">Register</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="w-full py-12 md:py-24 lg:py-32 xl:py-48 bg-gradient-to-br from-primary/10 via-background to-accent/10">
          <div className="container px-4 md:px-6">
            <div className="grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-12 xl:grid-cols-[1fr_600px]">
              <div className="flex flex-col justify-center space-y-4">
                <div className="space-y-2">
                  <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl xl:text-6xl/none font-headline text-primary">
                    Unlock Precision Oncology with AI
                  </h1>
                  <p className="max-w-[600px] text-foreground/80 md:text-xl">
                    OncoPrecisionAI leverages cutting-edge artificial intelligence to analyze complex omics and clinical data, providing actionable insights for breast cancer subtype classification, survival prognosis, and treatment response prediction.
                  </p>
                </div>
                <div className="flex flex-col gap-2 min-[400px]:flex-row">
                  <Button size="lg" asChild>
                    <Link href="/register">Get Started</Link>
                  </Button>
                  <Button variant="outline" size="lg" asChild>
                    <Link href="/#features">Learn More</Link>
                  </Button>
                </div>
              </div>
              <Image
                src="https://images.unsplash.com/photo-1532187863486-abf9dbad1b69"
                alt="AI in Oncology"
                data-ai-hint="abstract medical technology"
                width={600}
                height={400}
                className="mx-auto aspect-video overflow-hidden rounded-xl object-cover sm:w-full lg:order-last lg:aspect-square shadow-xl"
              />
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="w-full py-12 md:py-24 lg:py-32">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <div className="inline-block rounded-lg bg-secondary px-3 py-1 text-sm font-medium text-secondary-foreground">
                  Key Features
                </div>
                <h2 className="text-3xl font-bold tracking-tighter sm:text-5xl font-headline">
                  Empowering Cancer Research
                </h2>
                <p className="max-w-[900px] text-foreground/80 md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                  Our platform offers a suite of tools designed to accelerate your oncology research and discovery.
                </p>
              </div>
            </div>
            <div className="mx-auto grid max-w-5xl items-start gap-8 sm:grid-cols-2 md:gap-12 lg:grid-cols-3 lg:max-w-none mt-12">
              <Card className="hover:shadow-lg transition-shadow duration-300">
                <CardHeader className="pb-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-primary/10 rounded-md">
                       <Microscope className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle className="font-headline text-xl">Advanced Model Inference</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription>
                    Utilize sophisticated models for breast cancer subtype (PAM50), survival prognosis, and treatment response predictions.
                  </CardDescription>
                </CardContent>
              </Card>
              <Card className="hover:shadow-lg transition-shadow duration-300">
                <CardHeader className="pb-4">
                  <div className="flex items-center space-x-3">
                     <div className="p-2 bg-primary/10 rounded-md">
                        <BrainCircuit className="h-6 w-6 text-primary" />
                     </div>
                    <CardTitle className="font-headline text-xl">AI-Powered Assistant</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription>
                    Interact with our AI assistant to understand predictions, ask clinical questions, and get literature summaries.
                  </CardDescription>
                </CardContent>
              </Card>
              <Card className="hover:shadow-lg transition-shadow duration-300">
                <CardHeader className="pb-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-primary/10 rounded-md">
                      <FileText className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle className="font-headline text-xl">Comprehensive Reporting</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription>
                    Generate and download detailed reports of model results for easy sharing and record-keeping.
                  </CardDescription>
                </CardContent>
              </Card>
               <Card className="hover:shadow-lg transition-shadow duration-300">
                <CardHeader className="pb-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-primary/10 rounded-md">
                      <ShieldCheck className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle className="font-headline text-xl">Secure Data Handling</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription>
                    Upload your omics and clinical data with confidence, knowing it's protected by robust security measures.
                  </CardDescription>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <footer className="flex flex-col gap-2 sm:flex-row py-6 w-full shrink-0 items-center px-4 md:px-6 border-t">
        <p className="text-xs text-foreground/70">
          &copy; {new Date().getFullYear()} OncoPrecisionAI. All rights reserved.
        </p>
        <nav className="sm:ml-auto flex gap-4 sm:gap-6">
          <Link href="#" className="text-xs hover:underline underline-offset-4 text-foreground/70">
            Terms of Service
          </Link>
          <Link href="#" className="text-xs hover:underline underline-offset-4 text-foreground/70">
            Privacy Policy
          </Link>
        </nav>
      </footer>
    </div>
  );
}
