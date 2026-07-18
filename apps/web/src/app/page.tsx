"use client";

import Link from "next/link";
import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Activity,
  ArrowRight,
  BellRing,
  Check,
  Clock3,
  Globe2,
  LockKeyhole,
  Radar,
  ShieldCheck,
} from "lucide-react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const signals = [
  "Fast checks, useful alerts",
  "One incident, not fifty messages",
  "A clean history for every monitor",
  "Workspace-ready access control",
];

const featureCards = [
  {
    title: "Checks that stay readable",
    copy: "See what failed, when it started, and whether the service recovered—without digging through noisy logs.",
    icon: Radar,
    className: "md:col-span-7",
  },
  {
    title: "Alert once",
    copy: "Thresholds confirm an outage before Uply opens an incident.",
    icon: BellRing,
    className: "md:col-span-5",
  },
  {
    title: "Every minute",
    copy: "Scheduled workers keep checks moving without slowing the dashboard.",
    icon: Clock3,
    className: "md:col-span-4",
  },
  {
    title: "Private by workspace",
    copy: "Members only see the monitors and incidents that belong to their team.",
    icon: LockKeyhole,
    className: "md:col-span-4",
  },
  {
    title: "Recovery included",
    copy: "A stable response closes the incident and preserves the full timeline.",
    icon: ShieldCheck,
    className: "md:col-span-4",
  },
];

const workflow = [
  {
    title: "Add a URL",
    copy: "Enter yourwebsite.com or an API endpoint and choose how often it should be checked.",
  },
  {
    title: "Let Uply confirm",
    copy: "Repeated failures become one incident. One-off network noise stays out of your way.",
  },
  {
    title: "Share the result",
    copy: "Your team gets a simple status, response history, and a clear recovery time.",
  },
];

export default function Home() {
  const page = useRef<HTMLElement>(null);
  const workflowSection = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.from("[data-hero]", {
        y: 24,
        opacity: 0,
        duration: 0.75,
        stagger: 0.08,
        ease: "power3.out",
      });

      gsap.fromTo(
        "[data-visual]",
        { scale: 0.9, opacity: 0.65 },
        {
          scale: 1,
          opacity: 1,
          ease: "none",
          scrollTrigger: {
            trigger: "[data-visual]",
            start: "top 82%",
            end: "bottom 35%",
            scrub: true,
          },
        },
      );

      if (
        workflowSection.current &&
        window.matchMedia("(min-width: 900px)").matches
      ) {
        ScrollTrigger.create({
          trigger: workflowSection.current,
          start: "top 18%",
          end: "bottom 76%",
          pin: "[data-workflow-title]",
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
      <nav className="fixed left-1/2 top-4 z-50 flex w-[min(94%,1120px)] -translate-x-1/2 items-center justify-between rounded-full border border-white/10 bg-ink/80 px-4 py-2.5 shadow-xl shadow-black/15 backdrop-blur-xl">
        <Link
          href="/"
          className="flex items-center gap-2 font-bold tracking-[-0.03em] text-white"
        >
          <span className="grid size-8 place-items-center rounded-full bg-mint text-ink">
            <Activity size={16} strokeWidth={2.4} />
          </span>
          Uply
        </Link>
        <div className="hidden items-center gap-6 text-sm text-white/60 md:flex">
          <a href="#platform" className="transition-colors hover:text-white">
            Product
          </a>
          <a href="#workflow" className="transition-colors hover:text-white">
            How it works
          </a>
        </div>
        <div className="flex items-center gap-1.5">
          <Link
            href="/login"
            className="rounded-full px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10"
          >
            Log in
          </Link>
          <Link
            href="/register"
            className="rounded-full bg-white px-4 py-2 text-sm font-bold text-ink transition-transform hover:scale-[1.03]"
          >
            Create account
          </Link>
        </div>
      </nav>

      <section className="relative mx-auto grid max-w-[1320px] items-center gap-10 px-5 pb-16 pt-32 lg:grid-cols-[1.08fr_.92fr] lg:px-10 lg:pb-20 lg:pt-36">
        <div className="relative z-10">
          <p
            data-hero
            className="mb-5 flex items-center gap-2 text-sm font-medium text-mint"
          >
            <span className="size-1.5 rounded-full bg-mint shadow-[0_0_14px_#9fffc8]" />
            Website monitoring for small teams
          </p>
          <h1
            data-hero
            className="max-w-5xl text-[clamp(3.4rem,6.7vw,6.7rem)] font-bold leading-[0.91] tracking-[-0.065em] text-white"
          >
            Catch downtime
            <span
              aria-hidden="true"
              className="mx-3 inline-block h-[.54em] w-[1.25em] rounded-full bg-[url('/signal-strip.svg')] bg-cover bg-center align-[.08em] ring-1 ring-white/15"
            />
            before your users do.
          </h1>
          <p
            data-hero
            className="mt-6 max-w-xl text-base leading-7 text-white/58 md:text-lg"
          >
            Uply checks your websites and APIs, confirms real incidents, and
            keeps the result understandable from first failure to recovery.
          </p>
          <div data-hero className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-full bg-mint px-6 py-3.5 font-bold text-ink transition-transform hover:scale-[1.03]"
            >
              Start free <ArrowRight size={17} />
            </Link>
            <a
              href="#platform"
              className="rounded-full border border-white/16 px-6 py-3.5 font-semibold text-white transition-colors hover:bg-white hover:text-ink"
            >
              See the product
            </a>
          </div>
        </div>

        <div
          data-hero
          data-visual
          className="relative mx-auto w-full max-w-xl overflow-hidden rounded-[1.6rem] border border-white/10 bg-[#111713] p-3 shadow-2xl shadow-black/35"
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_0%,rgba(159,255,200,.15),transparent_42%)]" />
          <div className="relative rounded-[1.15rem] border border-white/8 bg-[#0d120f] p-5">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-white/38">Live monitors</p>
                <p className="mt-1 font-semibold text-white">Your workspace</p>
              </div>
              <span className="flex items-center gap-2 text-xs font-medium text-mint">
                <span className="size-1.5 rounded-full bg-mint" />
                Checking now
              </span>
            </div>
            <div className="space-y-2">
              {[
                ["yourwebsite.com", "Online", "182 ms"],
                ["api.yourwebsite.com", "Online", "241 ms"],
                ["status.yourwebsite.com", "Online", "96 ms"],
              ].map(([target, status, timing]) => (
                <div
                  key={target}
                  className="group flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.035] p-3.5 transition-colors hover:bg-white/[0.07]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/5 text-white/55">
                      <Globe2 size={15} />
                    </span>
                    <span className="truncate text-sm font-medium text-white">
                      {target}
                    </span>
                  </div>
                  <div className="ml-3 flex items-center gap-3 text-xs">
                    <span className="text-white/35">{timing}</span>
                    <span className="rounded-full bg-mint/10 px-2.5 py-1 font-medium text-mint">
                      {status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-white/12 px-4 py-3 text-xs text-white/35">
              <Check size={14} className="text-mint" />
              Next check runs automatically
            </div>
          </div>
        </div>
      </section>

      <div className="overflow-hidden border-y border-white/8 py-3.5">
        <div className="marquee flex w-max gap-10 text-xs font-medium uppercase tracking-[0.15em] text-white/38">
          {[...signals, ...signals].map((signal, index) => (
            <span
              key={`${signal}-${index}`}
              className="flex items-center gap-2.5"
            >
              <span className="size-1 rounded-full bg-mint" />
              {signal}
            </span>
          ))}
        </div>
      </div>

      <section
        id="platform"
        className="mx-auto max-w-[1320px] px-5 py-[clamp(5rem,9vw,8rem)] lg:px-10"
      >
        <div className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <h2 className="max-w-3xl text-[clamp(2.6rem,5vw,4.8rem)] font-bold leading-[.96] tracking-[-0.055em] text-white">
            Less noise. More certainty.
          </h2>
          <p className="max-w-sm text-sm leading-6 text-white/48 md:text-base">
            Built around the few details a team actually needs when something
            stops responding.
          </p>
        </div>
        <div className="grid grid-flow-dense grid-cols-1 overflow-hidden rounded-[1.5rem] border border-white/10 md:grid-cols-12">
          {featureCards.map(({ title, copy, icon: Icon, className }) => (
            <article
              key={title}
              className={`${className} group min-h-56 border-b border-white/10 bg-white/[0.035] p-6 transition-colors last:border-b-0 hover:bg-white/[0.075] md:border-r md:p-7`}
            >
              <div className="flex h-full flex-col justify-between gap-10">
                <Icon
                  size={23}
                  className="text-mint transition-transform duration-700 ease-out group-hover:scale-110"
                />
                <div>
                  <h3 className="text-xl font-bold tracking-[-0.025em] text-white md:text-2xl">
                    {title}
                  </h3>
                  <p className="mt-2.5 max-w-xl text-sm leading-6 text-white/45">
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
        ref={workflowSection}
        className="mx-auto grid max-w-[1320px] gap-9 px-5 pb-[clamp(5rem,9vw,8rem)] lg:grid-cols-[.7fr_1.3fr] lg:px-10"
      >
        <div>
          <h2
            data-workflow-title
            className="max-w-md text-[clamp(2.6rem,5vw,4.8rem)] font-bold leading-[.96] tracking-[-0.055em] text-white"
          >
            A clear path from check to recovery.
          </h2>
        </div>
        <div className="flex flex-col overflow-hidden rounded-[1.5rem] border border-white/10 md:min-h-96 md:flex-row">
          {workflow.map((item, index) => (
            <article
              key={item.title}
              className="group flex flex-1 flex-col justify-between border-b border-white/10 bg-[#121814] p-6 transition-[flex,background-color] duration-500 hover:flex-[1.55] hover:bg-[#19221c] md:border-b-0 md:border-r md:p-7 md:last:border-r-0"
            >
              <span className="text-sm font-semibold text-mint">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="mt-16">
                <h3 className="text-2xl font-bold tracking-[-0.03em] text-white">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-white/45 opacity-80 transition-opacity duration-500 group-hover:opacity-100">
                  {item.copy}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <footer className="px-5 pb-5 lg:px-10">
        <div className="mx-auto max-w-[1320px] overflow-hidden rounded-[1.8rem] bg-mint p-7 text-ink md:p-10">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <h2 className="max-w-3xl text-[clamp(2.7rem,5.5vw,5.5rem)] font-bold leading-[.92] tracking-[-0.06em]">
              Your next incident should not be a surprise.
            </h2>
            <Link
              href="/register"
              className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full bg-ink px-6 py-3.5 font-bold text-white transition-transform hover:scale-[1.03]"
            >
              Create your account <ArrowRight size={17} />
            </Link>
          </div>
          <div className="mt-10 flex flex-col justify-between gap-3 border-t border-ink/15 pt-5 text-sm text-ink/55 sm:flex-row">
            <p>Uply · Website and API monitoring</p>
            <p>Built for teams that prefer clear answers.</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
