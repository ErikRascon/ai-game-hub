# Workflow: diagnose and fix a defect

1. Reproduce the issue or identify the precise evidence available.
2. Capture expected vs actual behavior, environment, and steps.
3. Trace the failure across UI, API, persistence, and external services.
4. Check recent changes, logs, network responses, and relevant tests.
5. Identify root cause; avoid speculative patches.
6. Add a regression test that fails before the fix when practical.
7. Implement the smallest safe fix.
8. Run regression and relevant quality checks.
9. Report root cause, fix, evidence, and any remaining uncertainty.

Do not hide errors, suppress useful logs, or weaken validation just to make the symptom disappear.
