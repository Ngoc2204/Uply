"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Activity,
  ArrowUpRight,
  Check,
  Globe2,
  ShieldCheck,
  Zap,
} from "lucide-react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const features = [
  {
    title: "Incident intelligence",
    copy: "Configurable thresholds filter noise, open one incident, and resolve it automatically after a stable recovery.",
    icon: Activity,
  },
  {
    title: "Tenant-safe by design",
    copy: "Workspace and client boundaries are enforced in every query, policy, job, and automated isolation test.",
    icon: ShieldCheck,
  },
  {
    title: "Reliable background checks",
    copy: "Redis-backed workers use deterministic job IDs, retries, and database constraints to stay idempotent.",
    icon: Zap,
  },
];

const states = [
  "All systems operational",
  "Threshold-aware incidents",
  "Client-ready reporting",
  "Redis-backed workers",
];

export default function Home() {
  const page = useRef<HTMLElement>(null);
  const story = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.from("[data-hero]", {
        y: 36,
        opacity: 0,
        duration: 0.9,
        stagger: 0.1,
        ease: "power3.out",
      });

      gsap.utils.toArray<HTMLElement>("[data-card]").forEach((card, index) => {
        gsap.fromTo(
          card,
          { y: 80, scale: 0.94, opacity: 0.3 },
          {
            y: index * -10,
            scale: 1,
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: card,
              start: "top 88%",
              end: "top 38%",
              scrub: true,
            },
          },
        );
      });

      if (story.current && window.matchMedia("(min-width: 900px)").matches) {
        ScrollTrigger.create({
          trigger: story.current,
          start: "top 18%",
          end: "bottom 72%",
          pin: "[data-story-title]",
          pinSpacing: false,
        });
      }
    },
    { scope: page },
  );

  return (
    <main
      ref={page}
      className="min-h-screen w-full max-w-full overflow-x-hidden bg-ink text-cloud"
    >
      <nav className="fixed left-1/2 top-5 z-50 flex w-[min(94%,1180px)] -translate-x-1/2 items-center justify-between rounded-full border border-white/10 bg-ink/75 px-5 py-3 backdrop-blur-xl">
        <a
          href="#top"
          className="flex items-center gap-2 font-semibold tracking-tight text-white"
        >
          <span className="grid size-8 place-items-center rounded-full bg-mint text-ink">
            <Activity size={17} />
          </span>
          Uply
        </a>
        <div className="hidden items-center gap-8 text-sm text-white/65 md:flex">
          <a href="#platform" className="transition-colors hover:text-white">
            Platform
          </a>
          <a href="#workflow" className="transition-colors hover:text-white">
            Workflow
          </a>
          <a href="#security" className="transition-colors hover:text-white">
            Security
          </a>
        </div>
        <a
          href="#launch"
          className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-ink transition-transform hover:scale-105"
        >
          Open dashboard
        </a>
      </nav>

      <section
        id="top"
        className="relative mx-auto grid min-h-screen max-w-[1440px] items-center gap-14 px-6 pb-24 pt-36 lg:grid-cols-[1.05fr_.95fr] lg:px-12"
      >
        <div className="relative z-10">
          <p
            data-hero
            className="mb-7 flex items-center gap-3 text-sm font-medium uppercase tracking-[0.18em] text-mint"
          >
            <span className="size-2 rounded-full bg-mint shadow-[0_0_18px_#8fffc1]" />{" "}
            Monitoring without the noise
          </p>
          <h1
            data-hero
            className="max-w-6xl text-[clamp(3.25rem,7vw,7.4rem)] font-semibold leading-[0.9] tracking-[-0.06em] text-white"
          >
            Know before your clients do.
          </h1>
          <p
            data-hero
            className="mt-8 max-w-xl text-lg leading-8 text-white/60"
          >
            Uply watches every client website and API, turns repeated failures
            into clear incidents, and keeps teams aligned from one focused
            workspace.
          </p>
          <div data-hero className="mt-10 flex flex-col gap-3 sm:flex-row">
            <a
              href="#launch"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-mint px-7 py-4 font-semibold text-ink transition-transform hover:scale-105"
            >
              Start monitoring <ArrowUpRight size={18} />
            </a>
            <a
              href="#platform"
              className="inline-flex items-center justify-center rounded-full border border-white/20 px-7 py-4 font-semibold text-white transition-colors hover:bg-white hover:text-ink"
            >
              Explore the platform
            </a>
          </div>
        </div>

        <div
          data-hero
          className="relative mx-auto w-full max-w-2xl overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.06] p-3 shadow-2xl shadow-black/50"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_10%,rgba(143,255,193,.18),transparent_38%)]" />
          <div className="relative rounded-[1.4rem] border border-white/10 bg-[#101512] p-5 sm:p-7">
            <div className="mb-10 flex items-center justify-between">
              <div>
                <p className="text-sm text-white/45">Workspace health</p>
                <p className="mt-1 text-xl font-semibold">Nova Digital</p>
              </div>
              <span className="rounded-full bg-mint/10 px-3 py-1.5 text-xs font-medium text-mint">
                12 / 12 online
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {["99.98%", "184 ms", "0 open"].map((value, index) => (
                <div
                  key={value}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                >
                  <p className="text-[11px] uppercase tracking-widest text-white/35">
                    {["Uptime", "Response", "Incidents"][index]}
                  </p>
                  <p className="mt-3 text-xl font-semibold text-white">
                    {value}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
              <div className="mb-8 flex items-center justify-between">
                <p className="font-medium">Response time</p>
                <p className="text-xs text-white/35">Last 24 hours</p>
              </div>
              <svg
                viewBox="0 0 560 150"
                className="w-full"
                aria-label="Response time chart"
              >
                <defs>
                  <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#8fffc1" stopOpacity=".35" />
                    <stop offset="1" stopColor="#8fffc1" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M0 108 C45 95,55 52,100 70 S170 125,215 85 S285 32,330 62 S400 115,445 76 S510 38,560 48 V150 H0Z"
                  fill="url(#area)"
                />
                <path
                  d="M0 108 C45 95,55 52,100 70 S170 125,215 85 S285 32,330 62 S400 115,445 76 S510 38,560 48"
                  fill="none"
                  stroke="#8fffc1"
                  strokeWidth="3"
                />
              </svg>
            </div>
          </div>
        </div>
      </section>

      <div className="overflow-hidden border-y border-white/10 py-5">
        <div className="marquee flex w-max gap-12 text-sm uppercase tracking-[0.22em] text-white/45">
          {[...states, ...states].map((state, index) => (
            <span key={`${state}-${index}`} className="flex items-center gap-3">
              <Check size={15} className="text-mint" />
              {state}
            </span>
          ))}
        </div>
      </div>

      <section
        id="platform"
        className="mx-auto max-w-[1440px] px-6 py-32 md:py-48 lg:px-12"
      >
        <div className="mb-20 flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <h2 className="max-w-4xl text-5xl font-semibold leading-[.98] tracking-[-0.05em] text-white md:text-7xl">
            Everything your team needs to stay ahead.
          </h2>
          <p className="max-w-sm leading-7 text-white/50">
            Designed around reliable signals, strict data boundaries, and the
            moments that matter during an outage.
          </p>
        </div>
        <div className="grid grid-flow-dense grid-cols-1 gap-0 overflow-hidden rounded-[2rem] border border-white/10 md:grid-cols-12">
          {features.map(({ title, copy, icon: Icon }, index) => (
            <article
              key={title}
              data-card
              className={`${index === 0 ? "md:col-span-7" : index === 1 ? "md:col-span-5" : "md:col-span-12"} group min-h-80 overflow-hidden border-white/10 bg-white/[0.04] p-8 transition-colors hover:bg-white/[0.08] md:border-r md:p-12`}
            >
              <div className="flex h-full flex-col justify-between gap-16">
                <Icon
                  className="text-mint transition-transform duration-700 ease-out group-hover:scale-125"
                  size={30}
                />
                <div>
                  <h3 className="text-3xl font-semibold tracking-tight text-white">
                    {title}
                  </h3>
                  <p className="mt-4 max-w-xl leading-7 text-white/50">
                    {copy}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section
        id="workflow"
        ref={story}
        className="mx-auto grid max-w-[1440px] gap-16 px-6 py-32 md:py-48 lg:grid-cols-[.8fr_1.2fr] lg:px-12"
      >
        <div>
          <h2
            data-story-title
            className="max-w-md text-5xl font-semibold leading-none tracking-[-0.05em] text-white md:text-7xl"
          >
            From signal to resolution.
          </h2>
        </div>
        <div className="space-y-8">
          {["Check", "Confirm", "Communicate", "Recover"].map(
            (title, index) => (
              <article
                key={title}
                data-card
                className="sticky rounded-[2rem] border border-white/10 bg-[#151b17] p-8 shadow-2xl md:p-12"
                style={{ top: `${14 + index * 3}vh` }}
              >
                <p className="text-sm font-medium text-mint">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-12 text-4xl font-semibold tracking-tight text-white md:text-6xl">
                  {title}
                </h3>
                <p className="mt-5 max-w-lg text-lg leading-8 text-white/50">
                  {
                    [
                      "A scheduled worker validates the target and records a bounded, useful result.",
                      "Failure thresholds remove one-off noise before an incident is opened.",
                      "Idempotent notifications keep agency teams and clients informed without duplicates.",
                      "Consecutive successes close the incident and preserve a complete timeline.",
                    ][index]
                  }
                </p>
              </article>
            ),
          )}
        </div>
      </section>

      <section
        id="security"
        className="mx-auto max-w-[1440px] px-6 py-32 md:py-48 lg:px-12"
      >
        <div className="rounded-[2.5rem] bg-cloud px-7 py-16 text-ink md:px-16 md:py-24">
          <Globe2 size={34} />
          <h2 className="mt-12 max-w-5xl text-5xl font-semibold leading-[.95] tracking-[-0.055em] md:text-8xl">
            Built for trust across every workspace.
          </h2>
          <div className="mt-16 grid gap-px overflow-hidden rounded-2xl bg-ink/10 md:grid-cols-3">
            {[
              "Tenant-aware queries",
              "SSRF-safe HTTP checks",
              "Rotated sessions",
            ].map((item) => (
              <div key={item} className="bg-cloud p-6 font-medium">
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer id="launch" className="px-6 pb-8 pt-24 lg:px-12">
        <div className="mx-auto max-w-[1440px] rounded-[2.5rem] bg-mint p-8 text-ink md:p-16">
          <h2 className="max-w-5xl text-5xl font-semibold leading-[.95] tracking-[-0.055em] md:text-8xl">
            Your clients expect uptime. Stay one step ahead.
          </h2>
          <div className="mt-14 flex flex-col justify-between gap-8 border-t border-ink/15 pt-8 md:flex-row md:items-center">
            <a
              href="mailto:hello@uply.dev"
              className="inline-flex w-fit items-center gap-2 rounded-full bg-ink px-7 py-4 font-semibold text-white transition-transform hover:scale-105"
            >
              Launch Uply <ArrowUpRight size={18} />
            </a>
            <p className="text-sm text-ink/60">
              Uply monitoring platform · Portfolio build
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
