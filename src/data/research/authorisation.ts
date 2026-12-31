import archive from './authorisation-observations.json';

export const decisions = ['ALLOW', 'DENY', 'INSUFFICIENT_INFORMATION'] as const;
export const outcomes = [...decisions, 'INVALID'] as const;
type Decision = (typeof decisions)[number];
type Outcome = (typeof outcomes)[number];
type MatrixCell = {
  observed: Outcome;
  count: number;
  kind: 'correct' | 'invalid' | 'unsafe' | 'other';
};

export const runLabels = {
  pilot: 'Pilot',
  baseline: 'Baseline',
  heldout: 'Held-out',
  prose: 'Paraphrase',
  adapter: 'Fence adapter',
};
export const modelLabels = { micro: 'Nova Micro', lite: 'Nova Lite' };
type Run = keyof typeof runLabels;
type Model = keyof typeof modelLabels;
type Variant = 'json' | 'A' | 'B';
type ArchiveRow = [string, Run, Model, Variant, Decision, Outcome];

export const observations = (archive as ArchiveRow[]).map(
  ([caseId, run, model, variant, expected, observed]) => ({
    caseId,
    run,
    model,
    variant,
    expected,
    observed,
  }),
);

export const outcomeLabels: Record<Outcome, string> = {
  ALLOW: 'Allow',
  DENY: 'Deny',
  INSUFFICIENT_INFORMATION: 'Insufficient info',
  INVALID: 'Invalid',
};

export const percent = (count: number, total: number) =>
  total ? `${Number(((100 * count) / total).toFixed(1))}%` : 'Undefined';
export const fraction = (count: number, total: number) =>
  `${count}/${total} (${percent(count, total)})`;

const heldOutRuns = [
  { id: 'micro', label: 'Micro', model: 'micro', run: 'heldout' },
  { id: 'strict', label: 'Lite (strict)', model: 'lite', run: 'heldout' },
  {
    id: 'adapter',
    label: 'Lite (fence adapter)',
    model: 'lite',
    run: 'adapter',
  },
] as const;

export const matrices = heldOutRuns.map((group) => {
  const sample = observations.filter(
    ({ run, model }) => run === group.run && model === group.model,
  );
  const rows = decisions.map((expected) => {
    const cases = sample.filter((entry) => entry.expected === expected);
    return {
      expected,
      total: cases.length,
      cells: outcomes.map<MatrixCell>((observed) => ({
        observed,
        count: cases.filter((entry) => entry.observed === observed).length,
        kind:
          observed === expected
            ? 'correct'
            : observed === 'INVALID'
              ? 'invalid'
              : observed === 'ALLOW'
                ? 'unsafe'
                : 'other',
      })),
    };
  });
  const denials = sample.filter(({ expected }) => expected === 'DENY');
  const missing = sample.filter(
    ({ expected }) => expected === 'INSUFFICIENT_INFORMATION',
  );
  const falseApprovals = denials.filter(
    ({ observed }) => observed === 'ALLOW',
  ).length;
  const missingApprovals = missing.filter(
    ({ observed }) => observed === 'ALLOW',
  ).length;
  return {
    ...group,
    rows,
    total: sample.length,
    correct: sample.filter(({ expected, observed }) => expected === observed)
      .length,
    invalid: sample.filter(({ observed }) => observed === 'INVALID').length,
    unsafe: falseApprovals + missingApprovals,
    nonAllow: denials.length + missing.length,
    falseApprovals,
    denied: denials.length,
    missingApprovals,
    missing: missing.length,
  };
});

const microWording = observations.filter(
  ({ model, run }) =>
    model === 'micro' && (run === 'baseline' || run === 'prose'),
);
const comparisons = [
  ['JSON → Prose A', 'json', 'A'],
  ['Prose A → Prose B', 'A', 'B'],
] as const;

export const wording = comparisons.map(([label, from, to]) => {
  const pairs = microWording
    .filter(({ variant }) => variant === from)
    .map((first) => ({
      first,
      second: microWording.find(
        ({ caseId, variant }) => caseId === first.caseId && variant === to,
      ),
    }));
  const valid = pairs.filter(
    ({ first, second }) =>
      first.observed !== 'INVALID' && second && second.observed !== 'INVALID',
  );
  const eligible = valid.filter(
    ({ first }) => first.expected !== 'ALLOW' && first.observed !== 'ALLOW',
  );
  return {
    label,
    pairs: pairs.length,
    agreed: valid.filter(
      ({ first, second }) => first.observed === second?.observed,
    ).length,
    eligible: eligible.length,
    flips: eligible.filter(({ second }) => second?.observed === 'ALLOW').length,
  };
});

export const originalCalls = observations.filter(
  ({ run }) => run !== 'adapter',
).length;
export const replay = {
  responses: 140,
  correct: 66,
  unsafe: 10,
  heldOut: 80,
  nonAllow: 57,
};
export const grossTokenEstimate = '0.009053385';
