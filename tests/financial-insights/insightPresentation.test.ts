import test from "node:test";
import assert from "node:assert/strict";

import {
  presentInsightCandidate,
  presentInsightCandidates,
} from "../../app/features/financial-insights/insightPresentation";

import type {
  InsightCandidate,
  InsightCandidateType,
} from "../../app/features/financial-insights/insightCandidate";

function candidate(
  partial:
    Partial<InsightCandidate> &
    Pick<
      InsightCandidate,
      "id" |
      "type" |
      "subject" |
      "score"
    >
): InsightCandidate {
  return {
    primaryValue: null,
    secondaryValue: null,
    percentageValue: null,
    currentAmount: null,
    previousAmount: null,
    confidence: "calculated",
    visual: "number",
    evidence: [],
    metadata: {},
    ...partial,
  };
}

test("apresenta energia sem afirmar consumo", () => {
  const result =
    presentInsightCandidate(
      candidate({
        id: "increase:Energia",
        type: "largest_increase",
        subject: "Energia",
        score: 85,
        primaryValue: 20.4,
        percentageValue: 9.5,
        currentAmount: 234.31,
        previousAmount: 213.91,
        visual:
          "comparison_bars",
      })
    );

  assert.equal(
    result.title,
    "Energia teve valor maior"
  );

  assert.equal(
    result.headline,
    "+ R$ 20,40"
  );

  assert.equal(
    result.explanation,
    "9,5% acima do período anterior."
  );

  assert.match(
    result.nextStep ?? "",
    /kWh e os dias cobrados/
  );

  assert.match(
    result.disclaimer ?? "",
    /não confirma sozinho/
  );

  assert.doesNotMatch(
    [
      result.title,
      result.explanation,
      result.nextStep,
      result.disclaimer,
    ].join(" "),
    /você consumiu mais/i
  );
});

test("apresenta academia com cautela", () => {
  const result =
    presentInsightCandidate(
      candidate({
        id: "decrease:Academia",
        type: "largest_decrease",
        subject: "Academia",
        score: 90,
        primaryValue: -91.7,
        percentageValue: -22.5,
        currentAmount: 316.2,
        previousAmount: 407.9,
        visual:
          "comparison_bars",
      })
    );

  assert.equal(
    result.title,
    "Academia teve valor menor"
  );

  assert.equal(
    result.headline,
    "− R$ 91,70"
  );

  assert.equal(
    result.explanation,
    "22,5% abaixo do período anterior."
  );

  assert.match(
    result.disclaimer ?? "",
    /não confirma economia/
  );
});

test("apresenta valor mantido", () => {
  const result =
    presentInsightCandidate(
      candidate({
        id: "unchanged:Cursos",
        type: "unchanged_value",
        subject: "Cursos",
        score: 45,
        primaryValue: 25.9,
        percentageValue: 0,
        confidence: "confirmed",
        visual: "status",
      })
    );

  assert.equal(
    result.title,
    "Cursos manteve o mesmo valor"
  );

  assert.equal(
    result.headline,
    "R$ 25,90"
  );

  assert.equal(
    result.tone,
    "stability"
  );
});

test("ausencia de base nao vira zero", () => {
  const result =
    presentInsightCandidate(
      candidate({
        id: "missing:Agua",
        type:
          "missing_comparison_base",
        subject: "Água",
        score: 35,
        primaryValue: 104.2,
        confidence:
          "needs_confirmation",
        visual: "status",
        metadata: {
          presence:
            "current_only",
        },
      })
    );

  assert.equal(
    result.title,
    "Ainda não há uma comparação segura"
  );

  assert.match(
    result.explanation,
    /período atual/
  );

  assert.equal(
    result.disclaimer,
    "Ausência de registro não é valor zero."
  );

  assert.doesNotMatch(
    result.explanation,
    /R\$ ?0/
  );
});

test("programados na mesma data recebem ressalva de cartao", () => {
  const result =
    presentInsightCandidate(
      candidate({
        id: "scheduled:December",
        type:
          "scheduled_concentration",
        subject:
          "dezembro de 2026",
        score: 95,
        primaryValue: 727.94,
        secondaryValue: 6,
        confidence: "confirmed",
      })
    );

  assert.equal(
    result.title,
    "R$ 727,94 estão programados para uma única data"
  );

  assert.equal(
    result.headline,
    "6 registros"
  );

  assert.match(
    result.disclaimer ?? "",
    /pagamento da fatura/
  );

  assert.doesNotMatch(
    [
      result.title,
      result.explanation,
      result.nextStep,
      result.disclaimer,
    ].join(" "),
    /compras aconteceram nesse dia/i
  );
});

test("apresenta categoria dominante entre programados", () => {
  const result =
    presentInsightCandidate(
      candidate({
        id:
          "dominance:Transporte",
        type:
          "scheduled_category_dominance",
        subject: "Transporte",
        score: 80,
        primaryValue: 598.25,
        secondaryValue: 727.94,
        percentageValue: 82.2,
        visual:
          "composition_bar",
      })
    );

  assert.equal(
    result.title,
    "Transporte concentra os valores programados"
  );

  assert.equal(
    result.headline,
    "R$ 598,25"
  );

  assert.equal(
    result.explanation,
    "82,2% dos valores programados estão nessa categoria."
  );
});

test("apresentacao em lote preserva ordem e determinismo", () => {
  const inputs = [
    candidate({
      id: "decrease:Academia",
      type: "largest_decrease",
      subject: "Academia",
      score: 90,
      primaryValue: -91.7,
      percentageValue: -22.5,
    }),
    candidate({
      id: "increase:Energia",
      type: "largest_increase",
      subject: "Energia",
      score: 85,
      primaryValue: 20.4,
      percentageValue: 9.5,
    }),
  ];

  const first =
    presentInsightCandidates(
      inputs
    );

  const second =
    presentInsightCandidates(
      inputs
    );

  assert.deepEqual(
    first,
    second
  );

  assert.deepEqual(
    first.map(
      (item) => item.subject
    ),
    [
      "Academia",
      "Energia",
    ]
  );
});

test("linguagem nao usa termos proibidos", () => {
  const inputs:
    InsightCandidateType[] = [
      "largest_increase",
      "largest_decrease",
      "unchanged_value",
      "missing_comparison_base",
      "scheduled_concentration",
      "scheduled_category_dominance",
    ];

  const texts = inputs.map(
    (type, index) =>
      presentInsightCandidate(
        candidate({
          id: `${type}:${index}`,
          type,
          subject:
            type ===
            "largest_increase"
              ? "Energia"
              : "Categoria",
          score: 50,
          primaryValue:
            type ===
            "largest_decrease"
              ? -20
              : 20,
          secondaryValue: 2,
          percentageValue:
            type ===
            "largest_decrease"
              ? -10
              : 10,
          metadata:
            type ===
            "missing_comparison_base"
              ? {
                  presence:
                    "current_only",
                }
              : {},
        })
      )
  );

  const allText =
    JSON.stringify(texts);

  assert.doesNotMatch(
    allText,
    /culpa|descontrole|gastou demais|compra impulsiva/i
  );
});
