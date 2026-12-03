import type {
  InsightCandidate,
  InsightConfidence,
  InsightVisual,
} from "./insightCandidate";

export type InsightPresentationTone =
  | "discovery"
  | "attention"
  | "stability"
  | "confirmation"
  | "planning";

export type InsightPresentation = {
  id: string;
  type: InsightCandidate["type"];
  title: string;
  headline: string;
  explanation: string;
  nextStep: string | null;
  disclaimer: string | null;
  subject: string;
  primaryValue: number | null;
  secondaryValue: number | null;
  percentageValue: number | null;
  confidence: InsightConfidence;
  visual: InsightVisual;
  tone: InsightPresentationTone;
  score: number;
};

function formatCurrency(
  value: number
): string {
  return Math.abs(value)
    .toLocaleString(
      "pt-BR",
      {
        style: "currency",
        currency: "BRL",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }
    );
}

function formatSignedCurrency(
  value: number
): string {
  if (value > 0) {
    return `+ ${formatCurrency(value)}`;
  }

  if (value < 0) {
    return `− ${formatCurrency(value)}`;
  }

  return formatCurrency(0);
}

function formatPercentage(
  value: number
): string {
  return Math.abs(value)
    .toLocaleString(
      "pt-BR",
      {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }
    );
}

function recordsLabel(
  value: number | null
): string {
  const records =
    value ?? 0;

  return records === 1
    ? "1 registro"
    : `${records} registros`;
}

function basePresentation(
  candidate: InsightCandidate,
  values:
    Omit<
      InsightPresentation,
      | "id"
      | "type"
      | "subject"
      | "primaryValue"
      | "secondaryValue"
      | "percentageValue"
      | "confidence"
      | "visual"
      | "score"
    >
): InsightPresentation {
  return {
    id: candidate.id,
    type: candidate.type,
    subject: candidate.subject,
    primaryValue:
      candidate.primaryValue,
    secondaryValue:
      candidate.secondaryValue,
    percentageValue:
      candidate.percentageValue,
    confidence:
      candidate.confidence,
    visual: candidate.visual,
    score: candidate.score,
    ...values,
  };
}

export function presentInsightCandidate(
  candidate: InsightCandidate
): InsightPresentation {
  if (
    candidate.type ===
    "largest_increase"
  ) {
    const percentage =
      candidate.percentageValue;

    return basePresentation(
      candidate,
      {
        title:
          `${candidate.subject} teve valor maior`,
        headline:
          formatSignedCurrency(
            candidate.primaryValue ?? 0
          ),
        explanation:
          percentage === null
            ? "O valor aumentou em relação ao período anterior."
            : `${formatPercentage(
                percentage
              )}% acima do período anterior.`,
        nextStep:
          candidate.subject ===
          "Energia"
            ? "Compare os kWh e os dias cobrados nas duas contas."
            : "Abra os registros para entender o que explica o aumento.",
        disclaimer:
          candidate.subject ===
          "Energia"
            ? "O valor da conta não confirma sozinho se houve maior consumo ou mudança de tarifa."
            : null,
        tone: "attention",
      }
    );
  }

  if (
    candidate.type ===
    "largest_decrease"
  ) {
    const percentage =
      candidate.percentageValue;

    return basePresentation(
      candidate,
      {
        title:
          `${candidate.subject} teve valor menor`,
        headline:
          formatSignedCurrency(
            candidate.primaryValue ?? 0
          ),
        explanation:
          percentage === null
            ? "O valor diminuiu em relação ao período anterior."
            : `${formatPercentage(
                percentage
              )}% abaixo do período anterior.`,
        nextStep:
          "Abra os registros para identificar qual valor deixou de aparecer ou ficou menor.",
        disclaimer:
          "Valor menor não confirma economia sem conhecer o motivo da mudança.",
        tone: "discovery",
      }
    );
  }

  if (
    candidate.type ===
    "unchanged_value"
  ) {
    return basePresentation(
      candidate,
      {
        title:
          `${candidate.subject} manteve o mesmo valor`,
        headline:
          formatCurrency(
            candidate.primaryValue ?? 0
          ),
        explanation:
          "O mesmo valor apareceu nos dois períodos comparados.",
        nextStep: null,
        disclaimer: null,
        tone: "stability",
      }
    );
  }

  if (
    candidate.type ===
    "missing_comparison_base"
  ) {
    const presence =
      String(
        candidate.metadata.presence ??
        ""
      );

    const explanation =
      presence === "current_only"
        ? `Encontramos ${candidate.subject} no período atual, mas não no período anterior.`
        : `Encontramos ${candidate.subject} no período anterior, mas não no período atual.`;

    return basePresentation(
      candidate,
      {
        title:
          "Ainda não há uma comparação segura",
        headline:
          candidate.subject,
        explanation,
        nextStep:
          "Confira os registros dos dois períodos antes de tirar uma conclusão.",
        disclaimer:
          "Ausência de registro não é valor zero.",
        tone: "confirmation",
      }
    );
  }

  if (
    candidate.type ===
    "scheduled_concentration"
  ) {
    return basePresentation(
      candidate,
      {
        title:
          `${formatCurrency(
            candidate.primaryValue ?? 0
          )} estão programados para uma única data`,
        headline:
          recordsLabel(
            candidate.secondaryValue
          ),
        explanation:
          "Os valores ainda são programados e não representam gastos já realizados.",
        nextStep:
          "Confira se a data representa vencimento, pagamento de fatura ou compromisso planejado.",
        disclaimer:
          "Se forem compras de cartão, a data pode representar o pagamento da fatura, e não quando cada compra aconteceu.",
        tone: "planning",
      }
    );
  }

  return basePresentation(
    candidate,
    {
      title:
        `${candidate.subject} concentra os valores programados`,
      headline:
        formatCurrency(
          candidate.primaryValue ?? 0
        ),
      explanation:
        candidate.percentageValue === null
          ? "Essa categoria tem o maior valor programado."
          : `${formatPercentage(
              candidate.percentageValue
            )}% dos valores programados estão nessa categoria.`,
      nextStep:
        "Abra a categoria para conferir os compromissos programados.",
      disclaimer:
        "Valores programados ainda não são gastos realizados.",
      tone: "planning",
    }
  );
}

export function presentInsightCandidates(
  candidates: InsightCandidate[]
): InsightPresentation[] {
  return candidates.map(
    presentInsightCandidate
  );
}
