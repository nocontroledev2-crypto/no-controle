import test from "node:test";
import assert from "node:assert/strict";

import {
  rankInsightCandidates,
} from "../../app/features/financial-insights/insightRanking";

import type {
  InsightCandidate,
  InsightCandidateType,
} from "../../app/features/financial-insights/insightCandidate";

function candidate(
  id: string,
  type: InsightCandidateType,
  score: number,
  subject: string,
  primaryValue: number | null
): InsightCandidate {
  return {
    id,
    type,
    subject,
    primaryValue,
    secondaryValue: null,
    percentageValue: null,
    currentAmount: null,
    previousAmount: null,
    confidence: "calculated",
    visual: "number",
    score,
    evidence: [],
    metadata: {},
  };
}

test("ordena as quatro descobertas principais", () => {
  const result =
    rankInsightCandidates([
      candidate(
        "unchanged:Cursos",
        "unchanged_value",
        45,
        "Cursos",
        25.9
      ),
      candidate(
        "increase:Energia",
        "largest_increase",
        85,
        "Energia",
        20.4
      ),
      candidate(
        "scheduled:December",
        "scheduled_concentration",
        95,
        "dezembro de 2026",
        727.94
      ),
      candidate(
        "decrease:Academia",
        "largest_decrease",
        90,
        "Academia",
        -91.7
      ),
      candidate(
        "dominance:Transporte",
        "scheduled_category_dominance",
        80,
        "Transporte",
        598.25
      ),
    ]);

  assert.deepEqual(
    result.map(
      (item) => item.id
    ),
    [
      "scheduled:December",
      "decrease:Academia",
      "increase:Energia",
      "dominance:Transporte",
    ]
  );
});

test("remove ids duplicados e preserva o melhor score", () => {
  const result =
    rankInsightCandidates([
      candidate(
        "increase:Energia",
        "largest_increase",
        50,
        "Energia",
        20.4
      ),
      candidate(
        "increase:Energia",
        "largest_increase",
        85,
        "Energia",
        20.4
      ),
    ]);

  assert.equal(
    result.length,
    1
  );

  assert.equal(
    result[0].score,
    85
  );
});

test("limita candidatos do mesmo tipo", () => {
  const result =
    rankInsightCandidates(
      [
        candidate(
          "missing:Agua",
          "missing_comparison_base",
          60,
          "Água",
          104.2
        ),
        candidate(
          "missing:Moradia",
          "missing_comparison_base",
          55,
          "Moradia",
          800
        ),
        candidate(
          "missing:Saude",
          "missing_comparison_base",
          50,
          "Saúde",
          90
        ),
      ],
      {
        limit: 4,
        maximumPerType: 2,
        maximumMissingComparisonBase: 1,
      }
    );

  assert.equal(
    result.length,
    1
  );

  assert.equal(
    result[0].subject,
    "Água"
  );
});

test("ausencia de base nao ocupa primeiro lugar diante de descoberta forte", () => {
  const result =
    rankInsightCandidates([
      candidate(
        "missing:Agua",
        "missing_comparison_base",
        99,
        "Água",
        104.2
      ),
      candidate(
        "increase:Energia",
        "largest_increase",
        85,
        "Energia",
        20.4
      ),
    ]);

  assert.equal(
    result[0].type,
    "largest_increase"
  );

  assert.equal(
    result[1].type,
    "missing_comparison_base"
  );
});

test("desempate usa maior impacto absoluto", () => {
  const result =
    rankInsightCandidates([
      candidate(
        "increase:ContaA",
        "largest_increase",
        80,
        "Conta A",
        15
      ),
      candidate(
        "increase:ContaB",
        "largest_increase",
        80,
        "Conta B",
        40
      ),
    ]);

  assert.equal(
    result[0].subject,
    "Conta B"
  );
});

test("limite zero devolve lista vazia e opcoes invalidas sao rejeitadas", () => {
  assert.deepEqual(
    rankInsightCandidates(
      [
        candidate(
          "increase:Energia",
          "largest_increase",
          85,
          "Energia",
          20.4
        ),
      ],
      {
        limit: 0,
      }
    ),
    []
  );

  assert.throws(
    () =>
      rankInsightCandidates(
        [],
        {
          limit: -1,
        }
      ),
    /inteiro não negativo/
  );
});
