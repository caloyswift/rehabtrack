# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Patients and caregivers track rehabilitation activities in their daily routines. Healthcare workers create and assign individualized plans, review activity and condition records, and monitor progress.

## Product Purpose

RehabTrack is a stroke rehabilitation monitoring system. Its goal is intuitive, easy daily tracking of rehabilitation schedules, completed or missed exercises, patient-reported condition, and progress for patients/caregivers and their healthcare workers.

## Positioning

The intended benefit is making routine rehabilitation tracking simple for patients and caregivers while keeping the resulting activity visible to their healthcare workers. This positioning was confirmed by the user; no competitive or clinical outcome claims are established.

## Operating Context

Healthcare workers register patients, share a patient-linking code, create reusable exercises, and assign plans with weekly schedules. Patients or caregivers use the linked account to review their plan, record activity, and submit condition check-ins. Healthcare workers review patient records and progress through their dashboard.

## Capabilities and Constraints

- The web app uses Next.js, Supabase authentication and database services, and Row Level Security for role-scoped access.
- Account roles are Patient / Caregiver and Healthcare Worker. Healthcare-worker registration is currently self-declared and is not verified. There is no administrator account in the app.
- Rehabilitation plans include exercises, instructions, repetitions, duration, schedules, and optional demonstration media.
- Patients or caregivers can record completed or missed exercises, difficulty, and actual activity details; condition check-ins include a feeling, optional note, and optional 0–10 pain/discomfort score.
- Dashboards provide progress monitoring, calendars, reminders, a shared exercise library, and role-authorized JSON data exports.
- The general health information assistant is powered by Groq. It does not access or save patient records or chat history and is for general education, not diagnosis or personal treatment advice.
- Time constraints are a project constraint confirmed by the user.

## Brand Commitments

The product name is RehabTrack. The existing app copy describes it as a rehabilitation monitoring and record-keeping tool and includes a disclaimer that it does not provide medical diagnosis or replace professional medical advice.

## Evidence on Hand

- The functioning application and workflows are in `src/app/` and `src/components/`.
- Supabase schema, role policies, and migrations are in `supabase/migrations/`.
- Setup notes and confirmed feature descriptions are in `README.md`.
- No clinical efficacy evidence or user research findings are documented; do not invent them.

## Product Principles

- Make routine daily tracking straightforward for patients and caregivers.
- Give healthcare workers an understandable view of assigned plans and reported progress.
- Keep rehabilitation information scoped to the people authorized to view it.
- Keep general health information separate from personal records and treatment decisions.
- Respect project time constraints and preserve working functionality when extending the app.
