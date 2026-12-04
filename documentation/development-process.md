# Development process and CI requirements

This document records the intended process. It does not configure branches,
protection, or CI.

## Branching

- Use `dev` as the default integration branch and `release` for releases.
- Create each feature branch from `dev` and merge it back into `dev` through a
  pull request.
- Promote changes from `dev` to `release` through a pull request.
- Protect `dev` and `release` so changes require pull requests and direct pushes
  cannot bypass the rules. Avoid granting bypass permissions.

## Continuous integration

Configure a Node.js workflow for pushes to and pull requests targeting both
`dev` and `release`. It must install dependencies from the committed lockfile,
run a build or equivalent compilation check covering all application code,
and run the tests. The build and tests must fail the check on errors.

Require the successful CI check in branch protection for both branches.
The future base project must provide the corresponding build and test scripts;
do not make either step optional or use a success-only placeholder. Configure
the initial branches and workflow before requiring a status check that does not
yet exist. Verify the available protection features for the repository's plan.
