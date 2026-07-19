"use client";

import { useLayoutEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Check, MoveRight } from "lucide-react";

import { Icon } from "@/components/icon";
import { SectionHeading } from "@/components/sections/section-heading";
import { HeroShapes } from "@/components/three/hero-shapes";
import type { Service } from "@/lib/types";

gsap.registerPlugin(ScrollTrigger);

/**
 * Pinned horizontal services showcase. On desktop the section pins while
 * vertical scroll drives the panels sideways; each panel scales and brightens
 * as it enters (scrubbed against the horizontal container animation), and a
 * progress bar tracks the journey. Vertical grid on mobile / reduced motion.
 */
export function ServicesShowcase({ services }: { services: Service[] }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const sec = section.current;
    const trk = track.current;
    if (!sec || !trk) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px)", () => {
      const amount = () => trk.scrollWidth - sec.clientWidth + 120;
      const tween = gsap.to(trk, {
        x: () => -amount(),
        ease: "none",
        scrollTrigger: {
          trigger: sec,
          start: "top top",
          end: () => `+=${amount()}`,
          scrub: 0.5,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (progress.current) {
              progress.current.style.transform = `scaleX(${self.progress})`;
            }
          },
        },
      });

      // Panels scale/brighten as they ride in, scrubbed against the track
      const cards = gsap.utils.toArray<HTMLElement>(
        "[data-showcase-card]",
        trk
      );
      const cardTweens = cards.map((card) =>
        gsap.fromTo(
          card,
          { scale: 0.9, opacity: 0.45, rotateY: 6 },
          {
            scale: 1,
            opacity: 1,
            rotateY: 0,
            ease: "none",
            scrollTrigger: {
              trigger: card,
              containerAnimation: tween,
              start: "left 92%",
              end: "left 52%",
              scrub: true,
            },
          }
        )
      );

      return () => {
        cardTweens.forEach((tw) => {
          tw.scrollTrigger?.kill();
          tw.kill();
        });
        tween.scrollTrigger?.kill();
        tween.kill();
      };
    });
    return () => mm.revert();
  }, []);

  return (
    <section
      ref={section}
      className="dark band-dark relative overflow-hidden py-20 text-white lg:flex lg:h-screen lg:min-h-[720px] lg:flex-col lg:justify-center lg:py-0"
    >
      <div className="grid-overlay absolute inset-0" aria-hidden="true" />
      <HeroShapes className="opacity-50" />
      <div className="relative mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading
            index="02"
            eyebrow="What We Do"
            title="Four practices, one accountable partner"
            variant="left"
            className="mb-8"
          />
          <p className="mb-8 hidden items-center gap-2 text-sm text-white/50 lg:flex">
            Keep scrolling
            <MoveRight className="size-4 animate-pulse" />
          </p>
        </div>
      </div>

      <div className="relative [perspective:1400px]">
        <div
          ref={track}
          className="grid gap-6 px-4 sm:grid-cols-2 sm:px-6 lg:flex lg:w-max lg:flex-nowrap lg:gap-8 lg:pl-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))]"
        >
          {services.map((service, i) => (
            <Link
              key={service.slug}
              href={`/services/${service.slug}`}
              className="group block lg:w-[40vw] lg:max-w-xl lg:shrink-0"
            >
              <article
                data-showcase-card
                className="flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-7 backdrop-blur-[2px] transition-colors duration-300 will-change-transform group-hover:border-electric/50 group-hover:bg-white/[0.07]"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex size-12 items-center justify-center rounded-xl bg-electric/15 text-electric">
                    <Icon name={service.icon} className="size-6" />
                  </span>
                  <span className="font-display text-5xl font-bold text-white/10">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-2xl font-bold tracking-tight">
                  {service.name}
                </h3>
                <p className="mt-1 text-sm font-medium text-electric">
                  {service.tagline}
                </p>
                <p className="mt-3 text-sm leading-6 text-white/65">
                  {service.excerpt}
                </p>
                <ul className="mt-4 flex-1 space-y-2">
                  {service.offerings?.slice(0, 3).map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-sm text-white/70"
                    >
                      <Check className="mt-1 size-3.5 shrink-0 text-electric" />
                      {item}
                    </li>
                  ))}
                </ul>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-electric">
                  Explore {service.name}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </span>
              </article>
            </Link>
          ))}
        </div>
      </div>

      <div className="relative mx-auto mt-10 hidden w-full max-w-6xl px-4 sm:px-6 lg:block">
        <div className="h-px w-full bg-white/10">
          <div
            ref={progress}
            className="h-px origin-left scale-x-0 bg-linear-to-r from-electric to-violet-brand"
          />
        </div>
      </div>
    </section>
  );
}
